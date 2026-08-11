import { randomBytes } from "crypto";
import QRCode from "qrcode";
import { createServiceClient } from "@/lib/supabase/server";
import { eventData } from "@/content/event";

/** Resumo do pagamento exibido no painel — a tentativa mais recente. */
export type LeadPayment = {
  billing_type: "PIX" | "CREDIT_CARD";
  installment_count: number;
  value: number;
  status: string;
  paid_at: string | null;
  created_at: string;
  coupon_code: string | null;
  discount_value: number;
};

export type LeadTicket = {
  id: string;
  name: string;
  email: string;
  phone: string;
  cpf: string;
  status: string;
  source: string;
  created_at: string;
  ticket_code: string | null;
  ticket_issued_at: string | null;
  checked_in_at: string | null;
  birthdate: string | null;
  instagram: string | null;
  /** Podem não existir no banco enquanto a migration de look não rodar. */
  look_intent?: string | null;
  color_intent?: string | null;
  /** Ausente para inscrições anteriores ao checkout. */
  payment?: LeadPayment | null;
};

/** Campos que o painel admin pode corrigir manualmente. */
export type LeadEditableFields = {
  name: string;
  email: string;
  phone: string;
  cpf: string;
  birthdate: string | null;
  instagram: string | null;
  look_intent: string | null;
  color_intent: string | null;
};

export function generateTicketCode() {
  const raw = randomBytes(4).toString("hex").toUpperCase();
  return `BF-${raw.slice(0, 4)}-${raw.slice(4)}`;
}

/** Payload estável do QR — o leitor admin usa o código. */
export function ticketQrPayload(code: string) {
  return `BODYFIT:${code}`;
}

export function parseTicketQrPayload(raw: string) {
  const value = raw.trim();
  if (value.startsWith("BODYFIT:")) return value.slice("BODYFIT:".length).trim();
  // aceita código puro caso o operador digite
  if (/^BF-[A-F0-9]{4}-[A-F0-9]{4}$/i.test(value)) return value.toUpperCase();
  return null;
}

export async function buildTicketQrDataUrl(code: string) {
  return QRCode.toDataURL(ticketQrPayload(code), {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 420,
    color: {
      dark: "#382f2b",
      light: "#fffaf4",
    },
  });
}

export async function listLeadsForAdmin(): Promise<LeadTicket[]> {
  const supabase = createServiceClient();
  // select("*") tolera colunas novas (look_intent/color_intent) antes da migration.
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  const leads = (data ?? []) as LeadTicket[];

  // Pagamentos vêm em consulta separada e são unidos em memória: mantém a
  // listagem funcionando mesmo antes de a migration do checkout rodar.
  const { data: orders, error: ordersError } = await supabase
    .from("orders")
    .select(
      "lead_id, billing_type, installment_count, value, status, paid_at, created_at, coupon_code, discount_value",
    )
    .order("created_at", { ascending: false });

  if (ordersError) {
    console.warn("[tickets] pagamentos indisponíveis", ordersError.message);
    return leads;
  }

  // A query vem em ordem decrescente, então a primeira ocorrência de cada
  // lead é a tentativa mais recente.
  const latest = new Map<string, LeadPayment>();
  for (const order of orders ?? []) {
    const row = order as LeadPayment & { lead_id: string | null };
    if (!row.lead_id || latest.has(row.lead_id)) continue;
    latest.set(row.lead_id, {
      billing_type: row.billing_type,
      installment_count: row.installment_count,
      value: Number(row.value),
      status: row.status,
      paid_at: row.paid_at,
      created_at: row.created_at,
      coupon_code: row.coupon_code ?? null,
      discount_value: Number(row.discount_value ?? 0),
    });
  }

  return leads.map((lead) => ({
    ...lead,
    payment: latest.get(lead.id) ?? null,
  }));
}

export async function confirmLeadPurchase(id: string) {
  const supabase = createServiceClient();

  const { data: current, error: fetchError } = await supabase
    .from("leads")
    .select("id, status, ticket_code, cpf")
    .eq("id", id)
    .maybeSingle();

  if (fetchError) throw new Error(fetchError.message);
  if (!current) throw new Error("Lead não encontrada.");
  if (!current.cpf) throw new Error("Lead sem CPF — não é possível emitir ingresso.");

  if (current.status === "confirmed" && current.ticket_code) {
    return current as { id: string; ticket_code: string; status: string };
  }

  let code = generateTicketCode();
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error } = await supabase
      .from("leads")
      .update({
        status: "confirmed",
        ticket_code: code,
        ticket_issued_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id, ticket_code, status")
      .maybeSingle();

    if (!error && data?.ticket_code) {
      return data as { id: string; ticket_code: string; status: string };
    }

    // colisão rara de código
    if (error?.code === "23505") {
      code = generateTicketCode();
      continue;
    }
    throw new Error(error?.message ?? "Falha ao confirmar compra.");
  }

  throw new Error("Não foi possível gerar um código de ingresso único.");
}

/**
 * Corrige os dados de uma inscrição pelo painel.
 * Só toca nos campos enviados — status, ingresso e check-in seguem
 * sendo controlados pelas ações de confirmar/revogar.
 */
export async function updateLead(
  id: string,
  fields: Partial<LeadEditableFields>,
) {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("leads")
    .update(fields)
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    // 23505 = unique_violation (CPF já usado por outra inscrição)
    if (error.code === "23505") {
      throw new Error("Já existe outra inscrição com este CPF.");
    }
    throw new Error(error.message);
  }
  if (!data) throw new Error("Inscrição não encontrada.");
  return data as LeadTicket;
}

/** Remove a inscrição em definitivo — inclusive o ingresso já emitido. */
export async function deleteLead(id: string) {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("leads")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) throw new Error("Inscrição não encontrada.");
}

export async function revokeLeadTicket(id: string) {
  const supabase = createServiceClient();
  const { error } = await supabase
    .from("leads")
    .update({
      status: "contacted",
      ticket_code: null,
      ticket_issued_at: null,
      checked_in_at: null,
    })
    .eq("id", id);

  if (error) throw new Error(error.message);
}

export async function checkInByCode(code: string) {
  const supabase = createServiceClient();
  const normalized = code.trim().toUpperCase();

  const { data: lead, error } = await supabase
    .from("leads")
    .select(
      "id, name, cpf, status, ticket_code, checked_in_at, ticket_issued_at",
    )
    .eq("ticket_code", normalized)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!lead) return { ok: false as const, reason: "not_found" as const };
  if (lead.status !== "confirmed") {
    return { ok: false as const, reason: "not_confirmed" as const, lead };
  }
  if (lead.checked_in_at) {
    return { ok: false as const, reason: "already_in" as const, lead };
  }

  const { data: updated, error: updateError } = await supabase
    .from("leads")
    .update({ checked_in_at: new Date().toISOString() })
    .eq("id", lead.id)
    .select("id, name, cpf, ticket_code, checked_in_at")
    .maybeSingle();

  if (updateError) throw new Error(updateError.message);
  return { ok: true as const, lead: updated };
}

export async function getTicketByCpf(cpfDigits: string) {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("leads")
    .select(
      "id, name, cpf, status, ticket_code, ticket_issued_at, checked_in_at, event",
    )
    .eq("cpf", cpfDigits)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return { ok: false as const, reason: "not_found" as const };
  if (data.status !== "confirmed" || !data.ticket_code) {
    return { ok: false as const, reason: "no_ticket" as const };
  }

  const qrDataUrl = await buildTicketQrDataUrl(data.ticket_code);

  return {
    ok: true as const,
    ticket: {
      name: data.name,
      ticketCode: data.ticket_code,
      qrDataUrl,
      event: data.event || eventData.name,
      date: eventData.date,
      time: eventData.time,
      city: eventData.city,
      venue: eventData.venueName || eventData.venueShort,
      checkedIn: Boolean(data.checked_in_at),
    },
  };
}
