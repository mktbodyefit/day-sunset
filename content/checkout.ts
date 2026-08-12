/**
 * CHECKOUT — VALORES E TEXTOS
 * ------------------------------------------------------------------
 * Fonte única dos valores cobrados. O servidor lê daqui e é esse número
 * que vai para o Asaas — o navegador nunca informa preço.
 *
 * Ao mexer nos valores, atualize também `ticketInstallments` em
 * content/event.ts, que é a frase exibida nos CTAs da landing.
 */

export const checkoutPricing = {
  /** Valor à vista no PIX. */
  pix: 349.0,
  /** Valor no cartão de crédito (à vista ou parcelado). */
  creditCard: 349.0,
  /** Número máximo de parcelas sem juros para a compradora. */
  maxInstallments: 3,
};

/** Textos do fluxo de checkout. */
export const checkoutCopy = {
  steps: ["Seus dados", "Pagamento", "Ingresso"] as const,

  pixLabel: "PIX",
  pixHint: "Aprovação em segundos",
  cardLabel: "Cartão de crédito",
  cardHint: `À vista ou em até ${checkoutPricing.maxInstallments}x sem juros`,

  secureNote: "Pagamento processado com criptografia pelo Asaas.",

  /** Descrição que aparece na fatura e no extrato do Asaas. */
  chargeDescription: "Body&Fit Day Sunset — ingresso individual",

  /** Aviso quando o PIX está indisponível na conta. */
  pixUnavailable:
    "O PIX está temporariamente indisponível. Você pode concluir no cartão.",
};

/** Reforços de confiança exibidos ao lado do resumo do pedido. */
export const checkoutReassurance = [
  "Vaga confirmada na hora do pagamento",
  "Ingresso com QR Code para a entrada",
  "Dados protegidos e não compartilhados",
];
