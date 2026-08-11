import { checkoutPricing } from "@/content/checkout";

/**
 * PREÇOS DO CHECKOUT
 * ------------------------------------------------------------------
 * Única fonte de valor do sistema. As rotas de API calculam aqui e é
 * esse número que vai para o Asaas — o navegador manda apenas o método
 * e a quantidade de parcelas, nunca o preço.
 */

export type BillingType = "PIX" | "CREDIT_CARD";

/** Valor total cobrado por método de pagamento. */
export function priceFor(billingType: BillingType): number {
  return billingType === "PIX"
    ? checkoutPricing.pix
    : checkoutPricing.creditCard;
}

/** Arredonda para centavos, evitando o resíduo binário do ponto flutuante. */
function toCents(value: number) {
  return Math.round(value * 100);
}

function fromCents(cents: number) {
  return cents / 100;
}

export function formatBRL(value: number): string {
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

/**
 * Parcelas oferecidas no cartão.
 *
 * A divisão trabalha em centavos e o resíduo vai para a PRIMEIRA parcela,
 * que é como as operadoras fazem: 499,00 em 3x vira 166,34 + 166,33 + 166,33.
 * A soma bate exatamente com o total — nunca cobra um centavo a mais.
 */
export function installmentOptions() {
  const totalCents = toCents(checkoutPricing.creditCard);

  return Array.from({ length: checkoutPricing.maxInstallments }, (_, index) => {
    const count = index + 1;
    const base = Math.floor(totalCents / count);
    const remainder = totalCents - base * count;
    const firstCents = base + remainder;

    const each = fromCents(base);
    const first = fromCents(firstCents);
    const total = fromCents(totalCents);

    const label =
      count === 1
        ? `À vista — ${formatBRL(total)}`
        : remainder === 0
          ? `${count}x de ${formatBRL(each)} sem juros`
          : `${count}x — ${formatBRL(first)} + ${count - 1}x ${formatBRL(each)}`;

    return { count, total, each, first, label };
  });
}

/**
 * Traduz a escolha da compradora no que será enviado ao Asaas.
 * Lança se a combinação for inválida — a rota devolve 422 e nada é cobrado.
 */
export function resolveCharge(
  billingType: BillingType,
  installmentCount: number,
): { value: number; installmentCount: number; installmentValue: number | null } {
  if (billingType !== "PIX" && billingType !== "CREDIT_CARD") {
    throw new Error("Método de pagamento inválido.");
  }

  if (billingType === "PIX") {
    if (installmentCount !== 1) {
      throw new Error("PIX não pode ser parcelado.");
    }
    return {
      value: checkoutPricing.pix,
      installmentCount: 1,
      installmentValue: null,
    };
  }

  if (
    !Number.isInteger(installmentCount) ||
    installmentCount < 1 ||
    installmentCount > checkoutPricing.maxInstallments
  ) {
    throw new Error(
      `Parcelamento inválido: escolha de 1 a ${checkoutPricing.maxInstallments}x.`,
    );
  }

  const option = installmentOptions()[installmentCount - 1];

  return {
    value: option.total,
    installmentCount,
    // O Asaas recebe totalValue quando parcelado; installmentValue fica
    // disponível para exibição, mas não é enviado (evita divergência de
    // arredondamento entre o nosso cálculo e o deles).
    installmentValue: installmentCount === 1 ? null : option.each,
  };
}
