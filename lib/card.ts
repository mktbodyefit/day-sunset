/**
 * CARTÃO — máscaras e bandeira
 * ------------------------------------------------------------------
 * Só apresentação. A validação que conta acontece no servidor
 * (lib/checkout-validation.ts) e no Asaas.
 */

export type CardBrand = {
  id: "visa" | "mastercard" | "amex" | "elo" | "hipercard" | "diners" | "unknown";
  label: string;
  /** Tamanho do CVV que a bandeira usa. */
  cvvLength: number;
  /** Quantidade de dígitos do número. */
  maxDigits: number;
  /** Onde inserir espaços na máscara. */
  gaps: number[];
};

const UNKNOWN: CardBrand = {
  id: "unknown",
  label: "",
  cvvLength: 3,
  maxDigits: 16,
  gaps: [4, 8, 12],
};

const BRANDS: Array<{ test: RegExp; brand: CardBrand }> = [
  {
    test: /^4/,
    brand: { id: "visa", label: "Visa", cvvLength: 3, maxDigits: 16, gaps: [4, 8, 12] },
  },
  {
    test: /^(5[1-5]|2[2-7])/,
    brand: {
      id: "mastercard",
      label: "Mastercard",
      cvvLength: 3,
      maxDigits: 16,
      gaps: [4, 8, 12],
    },
  },
  {
    test: /^3[47]/,
    brand: { id: "amex", label: "Amex", cvvLength: 4, maxDigits: 15, gaps: [4, 10] },
  },
  {
    // Faixas mais comuns da Elo. Não é exaustivo — serve para exibir o nome.
    test: /^(4011|4312|4389|4514|4576|5041|5066|5090|6277|6362|6363|650|651|655)/,
    brand: { id: "elo", label: "Elo", cvvLength: 3, maxDigits: 16, gaps: [4, 8, 12] },
  },
  {
    test: /^(606282|3841)/,
    brand: {
      id: "hipercard",
      label: "Hipercard",
      cvvLength: 3,
      maxDigits: 16,
      gaps: [4, 8, 12],
    },
  },
  {
    test: /^3(0[0-5]|[68])/,
    brand: {
      id: "diners",
      label: "Diners",
      cvvLength: 3,
      maxDigits: 14,
      gaps: [4, 10],
    },
  },
];

export function detectBrand(value: string): CardBrand {
  const digits = value.replace(/\D/g, "");
  if (!digits) return UNKNOWN;

  // Elo e Hipercard antes das genéricas: começam com 4 ou 3 e seriam
  // capturadas por Visa/Amex se a ordem fosse a de cima.
  const ordered = [...BRANDS].sort((a, b) => {
    const priority = (id: string) => (id === "elo" || id === "hipercard" ? 0 : 1);
    return priority(a.brand.id) - priority(b.brand.id);
  });

  return ordered.find(({ test }) => test.test(digits))?.brand ?? UNKNOWN;
}

/** Agrupa o número conforme a bandeira: 4-4-4-4, ou 4-6-5 na Amex. */
export function maskCardNumber(value: string): string {
  const brand = detectBrand(value);
  const digits = value.replace(/\D/g, "").slice(0, brand.maxDigits);

  let masked = "";
  for (let i = 0; i < digits.length; i++) {
    if (brand.gaps.includes(i)) masked += " ";
    masked += digits[i];
  }
  return masked;
}

/** MM/AA */
export function maskExpiry(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length === 0) return "";

  // Mês impossível: 2..9 sozinho vira 02..09.
  if (digits.length === 1) {
    return Number(digits) > 1 ? `0${digits}/` : digits;
  }

  const month = digits.slice(0, 2);
  const normalized =
    Number(month) === 0 ? "01" : Number(month) > 12 ? "12" : month;

  return digits.length <= 2
    ? normalized
    : `${normalized}/${digits.slice(2)}`;
}

export function splitExpiry(value: string): { month: string; year: string } {
  const [month = "", year = ""] = value.split("/");
  return { month: month.trim(), year: year.trim() };
}

export function maskCep(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
}
