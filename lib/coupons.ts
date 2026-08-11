import { createServiceClient } from "@/lib/supabase/server";

/**
 * CUPONS DE DESCONTO
 * ------------------------------------------------------------------
 * SÓ SERVIDOR. Nunca importe daqui em componente "use client": o código
 * de um cupom que chega ao navegador pode ser lido no DevTools, e um
 * desconto alto vazado vira prejuízo direto.
 *
 * O fluxo tem dois momentos distintos, de propósito:
 *   1. `findValidCoupon` — consulta para exibir o desconto na tela. Não
 *      reserva nada; duas pessoas podem estar vendo o mesmo cupom.
 *   2. `consumeCoupon`   — gasta um uso, atômico, só depois do pagamento
 *      confirmado. É o que impede o cupom de uso único ser usado duas vezes.
 */

export type Coupon = {
  code: string;
  discountPercent: number;
};

export type CouponLookup =
  | { ok: true; coupon: Coupon }
  | { ok: false; reason: "not_found" | "expired" | "exhausted" | "inactive" };

/** Mensagens exibidas à compradora. Genéricas o bastante para não virar oráculo. */
export const COUPON_MESSAGES: Record<
  Exclude<CouponLookup, { ok: true }>["reason"],
  string
> = {
  not_found: "Cupom inválido. Confira o código e tente de novo.",
  inactive: "Este cupom não está mais disponível.",
  expired: "Este cupom expirou.",
  exhausted: "Este cupom já atingiu o limite de usos.",
};

export function normalizeCouponCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

/**
 * Busca o cupom e diz se ele vale agora. Não reserva o uso.
 *
 * Deliberadamente NÃO diferencia "não existe" de outros erros para quem
 * está de fora — quem estiver testando códigos no escuro não descobre
 * quais existem só pela mensagem.
 */
export async function findValidCoupon(rawCode: string): Promise<CouponLookup> {
  const code = normalizeCouponCode(rawCode);
  if (!code) return { ok: false, reason: "not_found" };

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("coupons")
    .select("code, discount_percent, active, max_uses, used_count, expires_at")
    .eq("code", code)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return { ok: false, reason: "not_found" };

  if (!data.active) return { ok: false, reason: "inactive" };

  if (data.expires_at && new Date(data.expires_at).getTime() <= Date.now()) {
    return { ok: false, reason: "expired" };
  }

  if (data.max_uses != null && data.used_count >= data.max_uses) {
    return { ok: false, reason: "exhausted" };
  }

  return {
    ok: true,
    coupon: { code: data.code, discountPercent: data.discount_percent },
  };
}

/**
 * Gasta um uso do cupom. Atômico: a função SQL faz um update condicional,
 * então duas confirmações simultâneas não passam as duas.
 *
 * Chamado DEPOIS do pagamento confirmado — cupom não é consumido por
 * tentativa abandonada nem por PIX que expirou.
 */
export async function consumeCoupon(code: string): Promise<boolean> {
  const supabase = createServiceClient();
  const { data, error } = await supabase.rpc("consume_coupon", {
    coupon_code: normalizeCouponCode(code),
  });

  if (error) {
    console.error("[coupons] falha ao consumir", code, error.message);
    return false;
  }

  return data === true;
}
