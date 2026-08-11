import { NextResponse } from "next/server";
import {
  AsaasError,
  createCardPayment,
  findOrCreateCustomer,
  isAsaasConfigured,
} from "@/lib/asaas";
import {
  attachAsaasCustomer,
  confirmOrderPaid,
  createOrder,
  isPaidStatus,
  resolveLeadForCheckout,
  tooManyAttempts,
} from "@/lib/orders";
import {
  clientIp,
  validateCard,
  validateIdentity,
} from "@/lib/checkout-validation";
import { resolveCharge } from "@/lib/pricing";
import { COUPON_MESSAGES, findValidCoupon } from "@/lib/coupons";
import { checkoutCopy } from "@/content/checkout";
import { getRegistrationOpen } from "@/lib/admin-stats";

/**
 * COBRANÇA NO CARTÃO DE CRÉDITO
 * ------------------------------------------------------------------
 * A autorização acontece na chamada ao Asaas: ou aprova, ou recusa.
 *
 * PRIVACIDADE: os dados do cartão existem apenas dentro desta função.
 * Não vão para o banco, não vão para log, não voltam na resposta.
 */

export async function POST(request: Request) {
  if (!isAsaasConfigured()) {
    return NextResponse.json(
      {
        message:
          "O pagamento pelo site ainda não está ativo. Fale com a nossa equipe.",
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Não foi possível ler os dados enviados." },
      { status: 400 },
    );
  }

  const identity = validateIdentity(body);
  if (!identity.ok) {
    return NextResponse.json(
      { message: `Confira os campos: ${identity.errors.join(", ")}.` },
      { status: 422 },
    );
  }

  const cardData = validateCard(body);
  if (!cardData.ok) {
    return NextResponse.json(
      { message: `Confira os campos: ${cardData.errors.join(", ")}.` },
      { status: 422 },
    );
  }

  if (!(await getRegistrationOpen())) {
    return NextResponse.json(
      {
        message:
          "As inscrições estão temporariamente encerradas. Acompanhe nossos canais oficiais.",
      },
      { status: 403 },
    );
  }

  const ip = clientIp(request);

  if (await tooManyAttempts(identity.value.cpf, ip)) {
    return NextResponse.json(
      {
        message:
          "Muitas tentativas de pagamento em pouco tempo. Aguarde alguns minutos e tente novamente.",
      },
      { status: 429 },
    );
  }

  // O valor vem daqui, nunca do navegador. O cupom é revalidado do zero:
  // o cliente manda só o código, e o desconto sai do banco.
  let charge;
  try {
    const rawCoupon =
      typeof (body as { couponCode?: unknown })?.couponCode === "string"
        ? ((body as { couponCode: string }).couponCode ?? "").trim()
        : "";

    let discount = null;
    if (rawCoupon) {
      const lookup = await findValidCoupon(rawCoupon);
      if (!lookup.ok) {
        return NextResponse.json(
          { message: COUPON_MESSAGES[lookup.reason], couponRejected: true },
          { status: 422 },
        );
      }
      discount = {
        code: lookup.coupon.code,
        percent: lookup.coupon.discountPercent,
      };
    }

    charge = resolveCharge(
      "CREDIT_CARD",
      cardData.value.installmentCount,
      discount,
    );
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Parcelamento inválido." },
      { status: 422 },
    );
  }

  let lead;
  try {
    lead = await resolveLeadForCheckout(identity.value);
  } catch (error) {
    console.error("[checkout/card] falha ao registrar inscrição", error);
    return NextResponse.json(
      {
        message:
          "Não conseguimos registrar sua inscrição agora. Tente novamente em instantes.",
      },
      { status: 502 },
    );
  }

  if (!lead.ok) {
    return NextResponse.json(
      {
        message:
          "Este CPF já tem ingresso confirmado. Acesse seu convite pelo resgate.",
        redirectTo: "/#resgate",
      },
      { status: 409 },
    );
  }

  const cpfDigits = identity.value.cpf.replace(/\D/g, "");
  const phoneDigits = identity.value.phone.replace(/\D/g, "");
  const externalReference = `bodyfit-${lead.leadId}-${Date.now()}`;

  let customerId: string;
  try {
    customerId = await findOrCreateCustomer({
      name: identity.value.name,
      cpfCnpj: cpfDigits,
      email: identity.value.email,
      mobilePhone: phoneDigits,
      externalReference: lead.leadId,
    });
    await attachAsaasCustomer(lead.leadId, customerId);
  } catch (error) {
    console.error("[checkout/card] falha ao criar cliente", error);
    return NextResponse.json(
      {
        message:
          error instanceof AsaasError
            ? error.userMessage
            : "Não conseguimos processar o pagamento agora.",
      },
      { status: 502 },
    );
  }

  let payment;
  try {
    payment = await createCardPayment({
      customerId,
      value: charge.value,
      installmentCount: charge.installmentCount,
      description: checkoutCopy.chargeDescription,
      externalReference,
      card: cardData.value.card,
      holder: {
        name: cardData.value.card.holderName,
        email: identity.value.email,
        cpfCnpj: cpfDigits,
        postalCode: cardData.value.postalCode,
        addressNumber: cardData.value.addressNumber,
        addressComplement: cardData.value.addressComplement,
        phone: phoneDigits,
      },
      remoteIp: ip,
    });
  } catch (error) {
    // Recusa: o Asaas responde 400 e NÃO salva a cobrança. Nada a limpar.
    if (error instanceof AsaasError && error.status === 400) {
      return NextResponse.json(
        {
          message: error.userMessage,
          retryable: true,
        },
        { status: 402 },
      );
    }

    console.error("[checkout/card] asaas", error);
    return NextResponse.json(
      {
        message:
          error instanceof AsaasError
            ? error.userMessage
            : "Não conseguimos processar o pagamento agora. Tente novamente em instantes.",
      },
      { status: 502 },
    );
  }

  const emAnalise = payment.status === "AWAITING_RISK_ANALYSIS";

  let order;
  try {
    order = await createOrder({
      leadId: lead.leadId,
      billingType: "CREDIT_CARD",
      installmentCount: charge.installmentCount,
      value: charge.value,
      asaasCustomerId: customerId,
      asaasPaymentId: payment.id,
      status: emAnalise ? "AWAITING_RISK_ANALYSIS" : "PENDING",
      clientIp: ip,
      couponCode: charge.couponCode,
      discountValue: charge.discountValue,
    });
  } catch (error) {
    // Cobrança autorizada que não conseguimos registrar. Não cancelamos
    // automaticamente: o dinheiro já saiu do cartão e o webhook ainda pode
    // resolver. Fica gritando no log para a equipe conferir.
    console.error(
      "[checkout/card] PAGAMENTO AUTORIZADO SEM PEDIDO GRAVADO",
      payment.id,
      error,
    );
    return NextResponse.json(
      {
        message:
          "Seu pagamento foi autorizado, mas houve um erro ao registrar. Fale com a nossa equipe informando seu CPF — não pague novamente.",
      },
      { status: 500 },
    );
  }

  if (emAnalise) {
    return NextResponse.json({
      status: "IN_ANALYSIS",
      orderId: order.id,
    });
  }

  // Aprovado: só aqui o ingresso nasce.
  if (isPaidStatus(payment.status)) {
    try {
      const confirmed = await confirmOrderPaid(payment.id);
      if (confirmed) {
        return NextResponse.json({
          status: "APPROVED",
          orderId: order.id,
          ticketCode: confirmed.ticketCode,
        });
      }
    } catch (error) {
      console.error("[checkout/card] falha ao emitir ingresso", payment.id, error);
    }
  }

  // Autorizado mas ainda não liquidado, ou emissão falhou: o webhook resolve.
  return NextResponse.json({
    status: "IN_ANALYSIS",
    orderId: order.id,
  });
}
