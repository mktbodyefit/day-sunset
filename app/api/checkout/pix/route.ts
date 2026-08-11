import { NextResponse } from "next/server";
import {
  AsaasError,
  cancelPayment,
  createPixPayment,
  findOrCreateCustomer,
  getPixQrCode,
  hasPixKey,
  isAsaasConfigured,
} from "@/lib/asaas";
import {
  attachAsaasCustomer,
  createOrder,
  resolveLeadForCheckout,
  tooManyAttempts,
} from "@/lib/orders";
import { clientIp, validateIdentity } from "@/lib/checkout-validation";
import { resolveCharge } from "@/lib/pricing";
import { COUPON_MESSAGES, findValidCoupon } from "@/lib/coupons";
import { checkoutCopy } from "@/content/checkout";
import { getRegistrationOpen } from "@/lib/admin-stats";

/**
 * COBRANÇA PIX
 * ------------------------------------------------------------------
 * Cria a lead, a cobrança e devolve o QR Code.
 * O ingresso NÃO é emitido aqui — só quando o pagamento é confirmado.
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

  if (!(await getRegistrationOpen())) {
    return NextResponse.json(
      {
        message:
          "As inscrições estão temporariamente encerradas. Acompanhe nossos canais oficiais.",
      },
      { status: 403 },
    );
  }

  // Validação de UI não é validação: quem chegar aqui sem chave PIX na
  // conta receberia um QR Code vazio.
  if (!(await hasPixKey())) {
    return NextResponse.json(
      { message: checkoutCopy.pixUnavailable },
      { status: 503 },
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

  // O cupom é revalidado aqui, do zero. O que o navegador enviou é só o
  // código — o desconto e o valor final saem do banco, nunca do cliente.
  let charge;
  try {
    const rawCoupon = typeof (body as { couponCode?: unknown })?.couponCode === "string"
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

    charge = resolveCharge("PIX", 1, discount);
  } catch (error) {
    return NextResponse.json(
      {
        message:
          error instanceof Error ? error.message : "Não foi possível calcular o valor.",
      },
      { status: 422 },
    );
  }

  let lead;
  try {
    lead = await resolveLeadForCheckout(identity.value);
  } catch (error) {
    console.error("[checkout/pix] falha ao registrar inscrição", error);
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

  const externalReference = `bodyfit-${lead.leadId}-${Date.now()}`;

  let payment;
  let customerId: string;
  try {
    customerId = await findOrCreateCustomer({
      name: identity.value.name,
      cpfCnpj: identity.value.cpf.replace(/\D/g, ""),
      email: identity.value.email,
      mobilePhone: identity.value.phone.replace(/\D/g, ""),
      externalReference: lead.leadId,
    });

    await attachAsaasCustomer(lead.leadId, customerId);

    payment = await createPixPayment({
      customerId,
      value: charge.value,
      description: checkoutCopy.chargeDescription,
      externalReference,
    });
  } catch (error) {
    const message =
      error instanceof AsaasError
        ? error.userMessage
        : "Não conseguimos gerar o PIX agora. Tente novamente em instantes.";
    console.error("[checkout/pix] asaas", error);
    return NextResponse.json({ message }, { status: 502 });
  }

  let qrCode;
  try {
    qrCode = await getPixQrCode(payment.id);
  } catch (error) {
    // Cobrança sem QR não serve para ninguém: cancela para não deixar
    // pendência aberta na conta e no extrato da compradora.
    await cancelPayment(payment.id).catch((cancelError) =>
      console.error("[checkout/pix] falha ao cancelar cobrança órfã", cancelError),
    );
    const message =
      error instanceof AsaasError ? error.userMessage : checkoutCopy.pixUnavailable;
    console.error("[checkout/pix] qrcode", error);
    return NextResponse.json({ message }, { status: 502 });
  }

  try {
    const order = await createOrder({
      leadId: lead.leadId,
      billingType: "PIX",
      installmentCount: 1,
      value: charge.value,
      asaasCustomerId: customerId,
      asaasPaymentId: payment.id,
      status: "PENDING",
      pixPayload: qrCode.payload,
      pixExpiresAt: qrCode.expirationDate || null,
      clientIp: ip,
      couponCode: charge.couponCode,
      discountValue: charge.discountValue,
    });

    return NextResponse.json({
      orderId: order.id,
      value: charge.value,
      qrCode: {
        encodedImage: qrCode.encodedImage,
        payload: qrCode.payload,
        expirationDate: qrCode.expirationDate,
      },
    });
  } catch (error) {
    // Cobrança criada mas não registrada: cancelamos para não cobrar
    // alguém que o sistema não sabe que existe.
    console.error("[checkout/pix] falha ao gravar pedido", error, payment.id);
    await cancelPayment(payment.id).catch((cancelError) =>
      console.error("[checkout/pix] falha ao cancelar cobrança órfã", cancelError),
    );

    return NextResponse.json(
      {
        message:
          "Não conseguimos concluir o pedido agora. Nenhuma cobrança foi mantida — tente novamente.",
      },
      { status: 502 },
    );
  }
}
