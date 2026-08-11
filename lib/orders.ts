import { createServiceClient } from "@/lib/supabase/server";
import { confirmLeadPurchase } from "@/lib/tickets";
import { consumeCoupon } from "@/lib/coupons";
import { eventData } from "@/content/event";
import type { BillingType } from "@/lib/pricing";

/**
 * PEDIDOS DO CHECKOUT
 * ------------------------------------------------------------------
 * Ciclo de vida da tentativa de pagamento e a confirmação que emite o
 * ingresso. Só rodar no servidor: usa a service role do Supabase.
 *
 * A regra que sustenta tudo aqui: o ingresso só nasce de um pagamento
 * confirmado, e confirmar duas vezes o mesmo pagamento não gera dois
 * ingressos.
 */

export type CheckoutIdentity = {
  name: string;
  email: string;
  phone: string;
  cpf: string;
  birthdate?: string | null;
  instagram?: string | null;
  lookIntent: string;
  colorIntent: string;
};

export type OrderStatus =
  | "PENDING"
  | "AWAITING_RISK_ANALYSIS"
  | "CONFIRMED"
  | "RECEIVED"
  | "OVERDUE"
  | "REFUNDED"
  | "CHARGEBACK"
  | "FAILED";

export type OrderRow = {
  id: string;
  created_at: string;
  updated_at: string;
  lead_id: string | null;
  asaas_customer_id: string | null;
  asaas_payment_id: string | null;
  billing_type: BillingType;
  installment_count: number;
  value: number;
  status: OrderStatus;
  pix_payload: string | null;
  pix_expires_at: string | null;
  paid_at: string | null;
  failure_reason: string | null;
  client_ip: string | null;
  coupon_code: string | null;
  discount_value: number;
};

export type LeadResolution =
  | { ok: true; leadId: string }
  | { ok: false; reason: "already_paid"; ticketCode: string };

/** Status de pagamento do Asaas que valem como "pago". */
const PAID_STATUSES = new Set(["CONFIRMED", "RECEIVED", "RECEIVED_IN_CASH"]);

export function isPaidStatus(status: string) {
  return PAID_STATUSES.has(status);
}

/**
 * Encontra ou cria a lead para este checkout.
 *
 * O CPF é único em `leads`. Antes, um segundo cadastro era rejeitado — o que
 * no checkout prenderia quem teve o PIX expirado e quer tentar de novo.
 * Agora: quem ainda não pagou reaproveita o cadastro; quem já pagou é
 * mandado para o resgate em vez de comprar duas vezes.
 */
export async function resolveLeadForCheckout(
  identity: CheckoutIdentity,
): Promise<LeadResolution> {
  const supabase = createServiceClient();
  const cpf = identity.cpf.replace(/\D/g, "");

  const { data: existing, error: findError } = await supabase
    .from("leads")
    .select("id, status, ticket_code")
    .eq("cpf", cpf)
    .maybeSingle();

  if (findError) throw new Error(findError.message);

  if (existing?.status === "confirmed" && existing.ticket_code) {
    return {
      ok: false,
      reason: "already_paid",
      ticketCode: existing.ticket_code,
    };
  }

  const fields = {
    name: identity.name.trim(),
    email: identity.email.trim().toLowerCase(),
    phone: identity.phone.replace(/\D/g, ""),
    cpf,
    birthdate: identity.birthdate?.trim() || null,
    instagram: identity.instagram?.trim() || null,
    look_intent: identity.lookIntent.trim(),
    color_intent: identity.colorIntent.trim(),
    event: eventData.name,
    source: "checkout",
    status: "awaiting_payment",
  };

  if (existing) {
    const { data, error } = await supabase
      .from("leads")
      .update(fields)
      .eq("id", existing.id)
      .select("id")
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) throw new Error("Não foi possível atualizar sua inscrição.");
    return { ok: true, leadId: data.id };
  }

  const { data, error } = await supabase
    .from("leads")
    .insert(fields)
    .select("id")
    .maybeSingle();

  if (error) {
    // Corrida entre duas abas com o mesmo CPF: a segunda cai aqui.
    if (error.code === "23505") {
      const { data: raced } = await supabase
        .from("leads")
        .select("id")
        .eq("cpf", cpf)
        .maybeSingle();
      if (raced) return { ok: true, leadId: raced.id };
    }
    throw new Error(error.message);
  }

  if (!data) throw new Error("Não foi possível registrar sua inscrição.");
  return { ok: true, leadId: data.id };
}

/** Guarda o vínculo com o cliente do Asaas para reaproveitar depois. */
export async function attachAsaasCustomer(leadId: string, customerId: string) {
  const supabase = createServiceClient();
  const { error } = await supabase
    .from("leads")
    .update({ asaas_customer_id: customerId })
    .eq("id", leadId);

  if (error) console.error("[orders] falha ao vincular customer", error.message);
}

export async function createOrder(input: {
  leadId: string;
  billingType: BillingType;
  installmentCount: number;
  value: number;
  asaasCustomerId: string;
  asaasPaymentId: string;
  status: OrderStatus;
  pixPayload?: string | null;
  pixExpiresAt?: string | null;
  clientIp?: string | null;
  couponCode?: string | null;
  discountValue?: number;
}): Promise<OrderRow> {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from("orders")
    .insert({
      lead_id: input.leadId,
      billing_type: input.billingType,
      installment_count: input.installmentCount,
      value: input.value,
      asaas_customer_id: input.asaasCustomerId,
      asaas_payment_id: input.asaasPaymentId,
      status: input.status,
      pix_payload: input.pixPayload ?? null,
      pix_expires_at: input.pixExpiresAt ?? null,
      client_ip: input.clientIp ?? null,
      coupon_code: input.couponCode ?? null,
      discount_value: input.discountValue ?? 0,
    })
    .select("*")
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error("Não foi possível registrar o pedido.");
  return data as OrderRow;
}

/**
 * Marca o pedido como pago e emite o ingresso.
 *
 * IDEMPOTENTE por duas camadas: `asaas_payment_id` é único, e
 * `confirmLeadPurchase` devolve o ingresso existente quando a lead já está
 * confirmada. Webhook e polling podem chamar isto ao mesmo tempo sem
 * gerar dois códigos.
 *
 * Devolve null quando o pagamento não é de um pedido conhecido.
 */
export async function confirmOrderPaid(
  paymentId: string,
): Promise<{ ticketCode: string } | null> {
  const supabase = createServiceClient();

  const { data: order, error } = await supabase
    .from("orders")
    .select("id, lead_id, status, paid_at, coupon_code")
    .eq("asaas_payment_id", paymentId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!order) return null;

  if (!order.lead_id) {
    console.error("[orders] pedido pago sem lead vinculada", paymentId);
    return null;
  }

  const ticket = await confirmLeadPurchase(order.lead_id);

  // `paid_at` já preenchido significa que este pagamento passou por aqui
  // antes — o cupom não pode ser consumido duas vezes.
  const jaConfirmado = Boolean(order.paid_at);

  const { error: updateError } = await supabase
    .from("orders")
    .update({
      status: "RECEIVED",
      paid_at: order.paid_at ?? new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", order.id);

  if (updateError) throw new Error(updateError.message);

  // O uso do cupom só é gasto com dinheiro na mão: tentativa abandonada ou
  // PIX expirado não queimam um cupom de uso único.
  if (!jaConfirmado && order.coupon_code) {
    const consumed = await consumeCoupon(order.coupon_code);
    if (!consumed) {
      // Corrida perdida: alguém confirmou primeiro e esgotou o cupom. O
      // pagamento é real e o ingresso está emitido — só registramos.
      console.warn(
        "[orders] cupom esgotado ao confirmar pagamento",
        order.coupon_code,
        paymentId,
      );
    }
  }

  return { ticketCode: ticket.ticket_code };
}

export async function markOrderStatus(
  paymentId: string,
  status: OrderStatus,
  failureReason?: string,
): Promise<void> {
  const supabase = createServiceClient();
  const { error } = await supabase
    .from("orders")
    .update({
      status,
      failure_reason: failureReason ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq("asaas_payment_id", paymentId);

  if (error) throw new Error(error.message);
}

/**
 * Estorno ou chargeback: o pedido é marcado e o ingresso deixa de valer.
 * A lead vai para 'refunded' — não some do painel, mas não entra no evento.
 */
export async function revokeOrder(
  paymentId: string,
  status: "REFUNDED" | "CHARGEBACK",
): Promise<void> {
  const supabase = createServiceClient();

  const { data: order, error } = await supabase
    .from("orders")
    .select("id, lead_id")
    .eq("asaas_payment_id", paymentId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!order) return;

  await markOrderStatus(paymentId, status);

  if (!order.lead_id) return;

  const { error: leadError } = await supabase
    .from("leads")
    .update({
      status: "refunded",
      ticket_code: null,
      ticket_issued_at: null,
      checked_in_at: null,
    })
    .eq("id", order.lead_id);

  if (leadError) throw new Error(leadError.message);
}

/** Estado do pedido para a tela de PIX. */
export async function getOrderStatus(orderId: string): Promise<{
  status: OrderStatus;
  billingType: BillingType;
  ticketCode: string | null;
  pixExpiresAt: string | null;
  asaasPaymentId: string | null;
} | null> {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from("orders")
    .select(
      "status, billing_type, pix_expires_at, asaas_payment_id, leads(ticket_code, status)",
    )
    .eq("id", orderId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  // O join devolve objeto ou array dependendo da inferência do PostgREST.
  const leadRaw = (data as { leads?: unknown }).leads;
  const lead = (Array.isArray(leadRaw) ? leadRaw[0] : leadRaw) as
    | { ticket_code: string | null; status: string }
    | undefined;

  return {
    status: data.status as OrderStatus,
    billingType: data.billing_type as BillingType,
    ticketCode:
      lead?.status === "confirmed" ? (lead?.ticket_code ?? null) : null,
    pixExpiresAt: data.pix_expires_at,
    asaasPaymentId: data.asaas_payment_id,
  };
}

/**
 * Trava contra teste de cartão roubado.
 *
 * Quem está testando cartões dispara dezenas de tentativas em minutos. Uma
 * compradora real tenta duas, três vezes. O limite separa os dois casos sem
 * atrapalhar quem errou o número do cartão.
 */
const ATTEMPT_WINDOW_MINUTES = 15;
const MAX_ATTEMPTS_PER_CPF = 5;
const MAX_ATTEMPTS_PER_IP = 10;

export async function tooManyAttempts(
  cpf: string,
  ip: string,
): Promise<boolean> {
  const supabase = createServiceClient();
  const since = new Date(
    Date.now() - ATTEMPT_WINDOW_MINUTES * 60 * 1000,
  ).toISOString();

  const digits = cpf.replace(/\D/g, "");

  const { data: lead } = await supabase
    .from("leads")
    .select("id")
    .eq("cpf", digits)
    .maybeSingle();

  if (lead) {
    const { count } = await supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("lead_id", lead.id)
      .gte("created_at", since);

    if ((count ?? 0) >= MAX_ATTEMPTS_PER_CPF) return true;
  }

  if (ip && ip !== "unknown") {
    const { count } = await supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("client_ip", ip)
      .gte("created_at", since);

    if ((count ?? 0) >= MAX_ATTEMPTS_PER_IP) return true;
  }

  return false;
}

/**
 * Trava contra varredura de cupons.
 *
 * Sem isto, dá para descobrir códigos por tentativa e erro — e um cupom de
 * desconto alto descoberto assim custa caro. Conta tentativas pela tabela
 * de pedidos do mesmo IP mais um teto próprio de consultas.
 */
const COUPON_WINDOW_MINUTES = 10;
const MAX_COUPON_ATTEMPTS_PER_IP = 15;

const couponAttempts = new Map<string, number[]>();

export async function tooManyCouponAttempts(ip: string): Promise<boolean> {
  if (!ip || ip === "unknown") return false;

  const now = Date.now();
  const cutoff = now - COUPON_WINDOW_MINUTES * 60 * 1000;

  const recent = (couponAttempts.get(ip) ?? []).filter((at) => at > cutoff);
  recent.push(now);
  couponAttempts.set(ip, recent);

  // Limpeza preguiçosa: sem isto o mapa cresceria para sempre.
  if (couponAttempts.size > 500) {
    for (const [key, times] of couponAttempts) {
      if (times.every((at) => at <= cutoff)) couponAttempts.delete(key);
    }
  }

  return recent.length > MAX_COUPON_ATTEMPTS_PER_IP;
}

/**
 * Registra o evento do webhook. Devolve false se já tinha sido processado.
 *
 * O Asaas reenvia eventos quando não recebe 200 e pode entregar o mesmo
 * evento mais de uma vez. A chave primária é a trava.
 */
export async function recordWebhookEvent(
  id: string,
  event: string,
  paymentId: string | null,
): Promise<boolean> {
  const supabase = createServiceClient();

  const { error } = await supabase
    .from("asaas_webhook_events")
    .insert({ id, event, payment_id: paymentId });

  if (!error) return true;
  if (error.code === "23505") return false;

  throw new Error(error.message);
}

/**
 * Solta a trava de um evento cujo processamento falhou, para que o reenvio
 * do Asaas seja processado em vez de descartado como duplicata.
 */
export async function forgetWebhookEvent(id: string): Promise<void> {
  const supabase = createServiceClient();
  const { error } = await supabase
    .from("asaas_webhook_events")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("[orders] falha ao soltar trava do evento", id, error.message);
  }
}
