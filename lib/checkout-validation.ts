import { isValidCpf, isValidEmail, isValidPhone } from "@/lib/utils";
import type { CheckoutIdentity } from "@/lib/orders";
import type { CardInput } from "@/lib/asaas";
import type { BillingType } from "@/lib/pricing";

/**
 * VALIDAÇÃO DE ENTRADA DO CHECKOUT
 * ------------------------------------------------------------------
 * O navegador valida para dar feedback rápido; aqui é onde a validação
 * conta. Nada chega ao Asaas sem passar por estas funções.
 */

export type Validation<T> =
  | { ok: true; value: T }
  | { ok: false; errors: string[] };

function asRecord(body: unknown): Record<string, unknown> {
  return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
}

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function validateIdentity(body: unknown): Validation<CheckoutIdentity> {
  const data = asRecord(body);
  const errors: string[] = [];

  const name = str(data.name);
  const email = str(data.email);
  const phone = str(data.phone);
  const cpf = str(data.cpf);
  const lookIntent = str(data.lookIntent);
  const colorIntent = str(data.colorIntent);

  if (name.length < 3) errors.push("nome");
  if (!isValidEmail(email)) errors.push("e-mail");
  if (!isValidPhone(phone)) errors.push("telefone");
  if (!isValidCpf(cpf)) errors.push("CPF");
  if (!lookIntent) errors.push("look");
  if (!colorIntent) errors.push("cor");
  if (data.terms !== true) errors.push("aceite dos termos");

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      name,
      email,
      phone,
      cpf,
      birthdate: str(data.birthdate) || null,
      instagram: str(data.instagram).replace(/^@+/, "") || null,
      lookIntent,
      colorIntent,
    },
  };
}

export type CardPayload = {
  card: CardInput;
  postalCode: string;
  addressNumber: string;
  addressComplement: string | null;
  installmentCount: number;
};

/** Luhn — pega dígito trocado antes de virar uma tentativa recusada. */
function isValidCardNumber(digits: string) {
  if (digits.length < 13 || digits.length > 19) return false;

  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let value = Number(digits[i]);
    if (double) {
      value *= 2;
      if (value > 9) value -= 9;
    }
    sum += value;
    double = !double;
  }
  return sum % 10 === 0;
}

function isFutureExpiry(month: number, year: number) {
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const lastDay = new Date(year, month, 0, 23, 59, 59);
  return lastDay.getTime() >= now.getTime();
}

export function validateCard(body: unknown): Validation<CardPayload> {
  const data = asRecord(body);
  const card = asRecord(data.card);
  const errors: string[] = [];

  const holderName = str(card.holderName);
  const number = str(card.number).replace(/\D/g, "");
  const expiryMonth = str(card.expiryMonth).replace(/\D/g, "");
  const expiryYear = str(card.expiryYear).replace(/\D/g, "");
  const ccv = str(card.ccv).replace(/\D/g, "");
  const postalCode = str(data.postalCode).replace(/\D/g, "");
  const addressNumber = str(data.addressNumber);

  const installmentCount = Number(data.installmentCount ?? 1);

  if (holderName.length < 3) errors.push("nome impresso no cartão");
  if (!isValidCardNumber(number)) errors.push("número do cartão");

  // Aceita ano com 2 ou 4 dígitos; o Asaas exige 4.
  const year =
    expiryYear.length === 2 ? 2000 + Number(expiryYear) : Number(expiryYear);
  if (!isFutureExpiry(Number(expiryMonth), year)) errors.push("validade");

  if (ccv.length < 3 || ccv.length > 4) errors.push("código de segurança");
  if (postalCode.length !== 8) errors.push("CEP");
  if (!addressNumber) errors.push("número do endereço");
  if (!Number.isInteger(installmentCount) || installmentCount < 1) {
    errors.push("parcelamento");
  }

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      card: {
        holderName,
        number,
        expiryMonth: expiryMonth.padStart(2, "0"),
        expiryYear: String(year),
        ccv,
      },
      postalCode,
      addressNumber,
      addressComplement: str(data.addressComplement) || null,
      installmentCount,
    },
  };
}

export function validateBillingType(value: unknown): BillingType | null {
  return value === "PIX" || value === "CREDIT_CARD" ? value : null;
}

/**
 * IP de quem está comprando.
 *
 * O Asaas usa isso na análise antifraude e recusa se receber o IP do
 * servidor. Na Vercel o IP real é o primeiro de x-forwarded-for.
 */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
