import { NextResponse } from "next/server";
import { COUPON_MESSAGES, findValidCoupon } from "@/lib/coupons";
import { resolveCharge, priceFor } from "@/lib/pricing";
import { clientIp, validateBillingType } from "@/lib/checkout-validation";
import { tooManyCouponAttempts } from "@/lib/orders";

/**
 * VALIDAÇÃO DE CUPOM
 * ------------------------------------------------------------------
 * Só informa quanto ficaria o valor. Não reserva o cupom nem cria pedido —
 * o uso só é consumido quando o pagamento é confirmado.
 *
 * O valor devolvido aqui é apenas para exibição. Na hora de cobrar, as
 * rotas de pagamento validam o cupom de novo e recalculam do zero.
 */

export async function POST(request: Request) {
  let body: { code?: string; billingType?: string; installmentCount?: number };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { message: "Não foi possível ler os dados enviados." },
      { status: 400 },
    );
  }

  const code = (body.code ?? "").trim();
  if (!code) {
    return NextResponse.json(
      { message: "Digite o código do cupom." },
      { status: 422 },
    );
  }

  const billingType = validateBillingType(body.billingType) ?? "PIX";
  const installmentCount = Number(body.installmentCount ?? 1) || 1;

  // Trava contra varredura de códigos: sem isso, dá para descobrir cupons
  // por tentativa e erro.
  if (await tooManyCouponAttempts(clientIp(request))) {
    return NextResponse.json(
      {
        message:
          "Muitas tentativas de cupom. Aguarde alguns minutos e tente novamente.",
      },
      { status: 429 },
    );
  }

  let lookup;
  try {
    lookup = await findValidCoupon(code);
  } catch (error) {
    console.error("[checkout/coupon]", error);
    return NextResponse.json(
      { message: "Não foi possível validar o cupom agora." },
      { status: 502 },
    );
  }

  if (!lookup.ok) {
    return NextResponse.json(
      { message: COUPON_MESSAGES[lookup.reason] },
      { status: 404 },
    );
  }

  try {
    const charge = resolveCharge(billingType, installmentCount, {
      code: lookup.coupon.code,
      percent: lookup.coupon.discountPercent,
    });

    return NextResponse.json({
      ok: true,
      code: lookup.coupon.code,
      discountPercent: lookup.coupon.discountPercent,
      originalValue: charge.originalValue,
      discountValue: charge.discountValue,
      finalValue: charge.value,
    });
  } catch (error) {
    // Desconto que derruba o valor abaixo do mínimo do gateway.
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Este cupom não pode ser aplicado a esta compra.",
        originalValue: priceFor(billingType),
      },
      { status: 422 },
    );
  }
}
