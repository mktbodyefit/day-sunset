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

/** Atalho para o valor cheio do cartão, usado na tabela de parcelas. */
export function checkoutCreditCardPrice(): number {
  return checkoutPricing.creditCard;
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
 * que é como as operadoras fazem: 349,00 em 3x vira 116,34 + 116,33 + 116,33.
 * A soma bate exatamente com o total — nunca cobra um centavo a mais.
 */
export function installmentOptions(baseValue = checkoutPricing.creditCard) {
  const totalCents = toCents(baseValue);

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
        : `${count}x de ${formatBRL(each)} sem juros`;

    // Quando a divisão não fecha exata, a diferença de centavos cai na
    // primeira parcela. Isso vai numa nota discreta em vez de dentro do
    // rótulo: o que a pessoa precisa ler primeiro é "sem juros", e um
    // rótulo com duas somas dentro esconde exatamente essa informação.
    const note =
      count === 1 || remainder === 0
        ? null
        : `1ª parcela de ${formatBRL(first)}`;

    return { count, total, each, first, label, note };
  });
}

/**
 * Valor mínimo que o Asaas aceita numa cobrança.
 * Um desconto que derrube abaixo disso é recusado em vez de gerar uma
 * cobrança que o gateway rejeitaria depois.
 */
export const MIN_CHARGE_VALUE = 5.0;

export type Discount = { code: string; percent: number };

/**
 * Aplica o desconto sobre o valor cheio do método.
 *
 * Arredonda para baixo em centavos e a favor da compradora. Devolve também
 * quanto foi abatido, para o resumo do pedido e o registro no pedido.
 */
export function applyDiscount(
  value: number,
  percent: number,
): { final: number; discount: number } {
  const totalCents = toCents(value);
  const discountCents = Math.round((totalCents * percent) / 100);
  const finalCents = Math.max(0, totalCents - discountCents);

  return {
    final: fromCents(finalCents),
    discount: fromCents(discountCents),
  };
}

/**
 * Traduz a escolha da compradora no que será enviado ao Asaas.
 * Lança se a combinação for inválida — a rota devolve 422 e nada é cobrado.
 */
export function resolveCharge(
  billingType: BillingType,
  installmentCount: number,
  discount?: Discount | null,
): {
  value: number;
  installmentCount: number;
  installmentValue: number | null;
  originalValue: number;
  discountValue: number;
  couponCode: string | null;
} {
  if (billingType !== "PIX" && billingType !== "CREDIT_CARD") {
    throw new Error("Método de pagamento inválido.");
  }

  /** Aplica o cupom e recusa se o resultado ficar abaixo do mínimo do Asaas. */
  function withDiscount(originalValue: number) {
    if (!discount) {
      return {
        value: originalValue,
        originalValue,
        discountValue: 0,
        couponCode: null as string | null,
      };
    }

    const { final, discount: abatido } = applyDiscount(
      originalValue,
      discount.percent,
    );

    if (final < MIN_CHARGE_VALUE) {
      throw new Error(
        `O desconto deixaria o valor abaixo do mínimo de ${formatBRL(MIN_CHARGE_VALUE)} aceito pelo meio de pagamento.`,
      );
    }

    return {
      value: final,
      originalValue,
      discountValue: abatido,
      couponCode: discount.code,
    };
  }

  if (billingType === "PIX") {
    if (installmentCount !== 1) {
      throw new Error("PIX não pode ser parcelado.");
    }
    return {
      ...withDiscount(checkoutPricing.pix),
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

  const charged = withDiscount(checkoutPricing.creditCard);

  return {
    ...charged,
    installmentCount,
    // O Asaas recebe totalValue quando parcelado; installmentValue fica
    // disponível para exibição, mas não é enviado (evita divergência de
    // arredondamento entre o nosso cálculo e o deles).
    installmentValue:
      installmentCount === 1
        ? null
        : fromCents(Math.floor(toCents(charged.value) / installmentCount)),
  };
}
