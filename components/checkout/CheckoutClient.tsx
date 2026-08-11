"use client";

import { useRef, useState } from "react";
import { AlertCircle, ArrowLeft, Check, Loader2 } from "lucide-react";
import { cn, isValidCpf, isValidEmail, isValidPhone } from "@/lib/utils";
import { contactCta } from "@/lib/cta";
import { checkoutCopy } from "@/content/checkout";
import { preSaleCta } from "@/content/ticket";
import { applyDiscount, priceFor, type BillingType } from "@/lib/pricing";
import { splitExpiry } from "@/lib/card";
import type { AppliedCoupon } from "@/components/checkout/CouponField";
import EntryTicket from "@/components/EntryTicket";
import OrderSummary from "@/components/checkout/OrderSummary";
import StepIdentity, {
  EMPTY_IDENTITY,
  type IdentityValues,
} from "@/components/checkout/StepIdentity";
import StepPayment from "@/components/checkout/StepPayment";
import { EMPTY_CARD, type CardValues } from "@/components/checkout/CardForm";
import type { PixData } from "@/components/checkout/PixPanel";

/**
 * CHECKOUT — orquestração
 * ------------------------------------------------------------------
 * Guarda o estado dos passos, fala com as rotas de API e decide o que
 * mostrar. A regra que atravessa tudo: o ingresso só aparece depois de
 * o servidor confirmar o pagamento.
 */

type Ticket = {
  name: string;
  ticketCode: string;
  qrDataUrl: string;
  checkedIn?: boolean;
};

type Props = {
  pixAvailable: boolean;
};

type Stage = "identity" | "payment" | "analysis" | "done";

export default function CheckoutClient({ pixAvailable }: Props) {
  const [stage, setStage] = useState<Stage>("identity");

  const [identity, setIdentity] = useState<IdentityValues>(EMPTY_IDENTITY);
  const [identityErrors, setIdentityErrors] = useState<
    Partial<Record<keyof IdentityValues, string>>
  >({});

  const [method, setMethod] = useState<BillingType | null>(
    pixAvailable ? "PIX" : "CREDIT_CARD",
  );
  const [card, setCard] = useState<CardValues>(EMPTY_CARD);
  const [cardErrors, setCardErrors] = useState<
    Partial<Record<keyof CardValues, string>>
  >({});

  const [pix, setPix] = useState<PixData | null>(null);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);

  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  const topRef = useRef<HTMLDivElement | null>(null);

  const originalValue = method ? priceFor(method) : priceFor("PIX");
  // Valor exibido. O que será cobrado de fato é recalculado no servidor.
  const value = coupon
    ? applyDiscount(originalValue, coupon.discountPercent).final
    : originalValue;

  function focusTop() {
    requestAnimationFrame(() => {
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function updateIdentity<K extends keyof IdentityValues>(
    key: K,
    next: IdentityValues[K],
  ) {
    setIdentity((prev) => ({ ...prev, [key]: next }));
    setIdentityErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function updateCard<K extends keyof CardValues>(key: K, next: CardValues[K]) {
    setCard((prev) => ({ ...prev, [key]: next }));
    setCardErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function validateIdentityStep() {
    const errors: Partial<Record<keyof IdentityValues, string>> = {};

    if (identity.name.trim().length < 3) errors.name = "Informe seu nome completo.";
    if (!isValidEmail(identity.email)) errors.email = "Informe um e-mail válido.";
    if (!isValidPhone(identity.phone)) errors.phone = "Informe um telefone com DDD.";
    if (!isValidCpf(identity.cpf)) errors.cpf = "Informe um CPF válido.";
    if (!identity.look) errors.look = "Escolha o look da sua preferência.";
    if (!identity.color) errors.color = "Escolha a cor da sua preferência.";
    if (!identity.terms) errors.terms = "É preciso aceitar os termos para continuar.";

    setIdentityErrors(errors);

    const order: (keyof IdentityValues)[] = [
      "name",
      "email",
      "phone",
      "cpf",
      "look",
      "color",
      "terms",
    ];
    const first = order.find((key) => errors[key]);
    if (first) {
      requestAnimationFrame(() => document.getElementById(first)?.focus());
      return false;
    }
    return true;
  }

  function validateCardStep() {
    const errors: Partial<Record<keyof CardValues, string>> = {};
    const { month, year } = splitExpiry(card.expiry);

    if (card.holderName.trim().length < 3) {
      errors.holderName = "Informe o nome como está no cartão.";
    }
    if (card.number.replace(/\D/g, "").length < 13) {
      errors.number = "Informe o número completo do cartão.";
    }
    if (month.length !== 2 || year.length !== 2) {
      errors.expiry = "Informe a validade no formato MM/AA.";
    }
    if (card.ccv.length < 3) {
      errors.ccv = "Informe o código de segurança.";
    }
    if (card.postalCode.replace(/\D/g, "").length !== 8) {
      errors.postalCode = "Informe o CEP da fatura.";
    }
    if (!card.addressNumber.trim()) {
      errors.addressNumber = "Informe o número do endereço.";
    }

    setCardErrors(errors);
    return Object.keys(errors).length === 0;
  }

  /** Dados de identificação no formato que as rotas esperam. */
  function identityPayload() {
    return {
      name: identity.name.trim(),
      email: identity.email.trim().toLowerCase(),
      phone: identity.phone,
      cpf: identity.cpf,
      birthdate: identity.birthdate || undefined,
      instagram: identity.instagram || undefined,
      lookIntent: identity.look,
      colorIntent: identity.color,
      terms: identity.terms,
      // Só o código: o desconto e o valor final são recalculados no servidor.
      couponCode: coupon?.code,
    };
  }

  /** Busca o ingresso já emitido para exibir o QR. */
  async function loadTicket() {
    try {
      const response = await fetch("/api/ticket/resgate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cpf: identity.cpf }),
      });
      const data = (await response.json()) as { ticket?: Ticket };

      if (data.ticket) {
        setTicket(data.ticket);
        setStage("done");
        focusTop();
        return true;
      }
    } catch {
      // Cai no fluxo de "em análise": o ingresso existe e pode ser
      // resgatado por CPF; só não conseguimos exibir agora.
    }

    setStage("analysis");
    focusTop();
    return false;
  }

  async function startPix() {
    if (loading) return;
    setLoading(true);
    setServerError("");

    try {
      const response = await fetch("/api/checkout/pix", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(identityPayload()),
      });

      const data = (await response.json().catch(() => ({}))) as {
        message?: string;
        orderId?: string;
        value?: number;
        qrCode?: {
          encodedImage: string;
          payload: string;
          expirationDate: string;
        };
      };

      if (!response.ok || !data.orderId || !data.qrCode) {
        setServerError(
          data.message ?? "Não conseguimos gerar o PIX. Tente novamente.",
        );
        return;
      }

      setPix({
        orderId: data.orderId,
        value: data.value ?? priceFor("PIX"),
        encodedImage: data.qrCode.encodedImage,
        payload: data.qrCode.payload,
        expirationDate: data.qrCode.expirationDate,
      });
      focusTop();
    } catch {
      setServerError(
        "Não conseguimos falar com o servidor. Verifique sua conexão e tente novamente.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function payWithCard() {
    if (loading) return;
    if (!validateCardStep()) return;

    setLoading(true);
    setServerError("");

    const { month, year } = splitExpiry(card.expiry);

    try {
      const response = await fetch("/api/checkout/card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...identityPayload(),
          installmentCount: card.installmentCount,
          postalCode: card.postalCode,
          addressNumber: card.addressNumber,
          addressComplement: card.addressComplement,
          card: {
            holderName: card.holderName,
            number: card.number.replace(/\D/g, ""),
            expiryMonth: month,
            expiryYear: year,
            ccv: card.ccv,
          },
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        message?: string;
        status?: string;
        ticketCode?: string;
      };

      if (!response.ok) {
        setServerError(
          data.message ??
            "Não conseguimos concluir o pagamento. Confira os dados e tente novamente.",
        );
        return;
      }

      // O cartão foi aceito: os dados não são mais necessários em memória.
      setCard(EMPTY_CARD);

      if (data.status === "APPROVED" && data.ticketCode) {
        await loadTicket();
        return;
      }

      setStage("analysis");
      focusTop();
    } catch {
      setServerError(
        "Não conseguimos falar com o servidor. Verifique sua conexão e tente novamente.",
      );
    } finally {
      setLoading(false);
    }
  }

  const errorContact = contactCta(
    "Tive um problema no pagamento do Body&Fit Day Sunset pelo site.",
  );

  // -------------------------------------------------------------------------
  // Telas finais
  // -------------------------------------------------------------------------

  if (stage === "done" && ticket) {
    return (
      <div ref={topRef} className="py-2" role="status" aria-live="polite">
        <div className="text-center">
          <span
            aria-hidden="true"
            className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-pink text-shell"
          >
            <Check className="h-7 w-7" strokeWidth={2.5} />
          </span>
          <h2 className="mt-5 font-display text-[2rem] leading-tight text-ink">
            Vaga confirmada
          </h2>
          <p className="mx-auto mt-3 max-w-[40ch] text-[0.9375rem] leading-relaxed text-muted">
            Seu pagamento foi aprovado e seu ingresso já está emitido. Guarde o
            QR Code abaixo — ele será lido na entrada.
          </p>
        </div>

        <div className="mt-8">
          <EntryTicket
            name={ticket.name}
            ticketCode={ticket.ticketCode}
            qrDataUrl={ticket.qrDataUrl}
            checkedIn={ticket.checkedIn}
          />
        </div>

        <p className="mx-auto mt-6 max-w-[42ch] text-center text-[0.8125rem] leading-relaxed text-muted">
          Você também pode acessar seu convite quando quiser em{" "}
          <a
            href="/#resgate"
            className="text-pink-deep underline underline-offset-4"
          >
            resgatar convite
          </a>{" "}
          usando o seu CPF.
        </p>
      </div>
    );
  }

  if (stage === "analysis") {
    return (
      <div ref={topRef} className="py-6 text-center" role="status" aria-live="polite">
        <span
          aria-hidden="true"
          className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-pink-mist text-pink-deep"
        >
          <Loader2 className="h-6 w-6 animate-spin" />
        </span>
        <h2 className="mt-5 font-display text-[1.85rem] leading-tight text-ink">
          Estamos confirmando seu pagamento
        </h2>
        <p className="mx-auto mt-3 max-w-[44ch] text-[0.9375rem] leading-relaxed text-muted">
          Recebemos sua inscrição e o pagamento está em verificação — isso
          costuma levar poucos minutos. Assim que for aprovado, seu ingresso
          fica disponível em{" "}
          <a
            href="/#resgate"
            className="text-pink-deep underline underline-offset-4"
          >
            resgatar convite
          </a>{" "}
          com o seu CPF.
        </p>
        {errorContact && (
          <a
            href={errorContact.href}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-block text-[0.875rem] font-medium text-pink-deep underline underline-offset-4"
          >
            Falar com a nossa equipe
          </a>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------------------
  // Passos
  // -------------------------------------------------------------------------

  const steps = checkoutCopy.steps;
  const currentIndex = stage === "identity" ? 0 : 1;

  return (
    <div ref={topRef} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
      <div className="min-w-0">
        {/* Indicador de passos */}
        <ol className="flex items-center gap-2" aria-label="Etapas do checkout">
          {steps.map((label, index) => {
            const done = index < currentIndex;
            const active = index === currentIndex;

            return (
              <li key={label} className="flex flex-1 items-center gap-2">
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[0.6875rem] font-semibold transition-colors duration-300",
                    done && "bg-pink text-shell",
                    active && "bg-ink text-shell",
                    !done && !active && "bg-cream text-muted",
                  )}
                  aria-current={active ? "step" : undefined}
                >
                  {done ? (
                    <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                  ) : (
                    index + 1
                  )}
                </span>
                <span
                  className={cn(
                    "hidden text-[0.75rem] tracking-[0.1em] uppercase sm:block",
                    active ? "text-ink" : "text-muted",
                  )}
                >
                  {label}
                </span>
                {index < steps.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-px flex-1 transition-colors duration-300",
                      done ? "bg-pink" : "bg-brown/15",
                    )}
                  />
                )}
              </li>
            );
          })}
        </ol>

        <h1 className="mt-7 font-display text-[1.85rem] leading-tight text-ink md:text-[2.25rem]">
          {stage === "identity" ? preSaleCta.label : "Pagamento"}
        </h1>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
          {stage === "identity"
            ? preSaleCta.description
            : "Escolha como quer pagar. Sua vaga é confirmada assim que o pagamento é aprovado."}
        </p>

        {serverError && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-3 rounded-2xl bg-pink-mist p-4 text-[0.875rem] leading-relaxed text-ink"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-pink-deep"
              aria-hidden="true"
              strokeWidth={1.8}
            />
            <div>
              <p>{serverError}</p>
              {errorContact && (
                <a
                  href={errorContact.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block font-medium text-pink-deep underline underline-offset-4"
                >
                  Falar com a equipe
                </a>
              )}
            </div>
          </div>
        )}

        <div className="mt-7">
          {stage === "identity" ? (
            <StepIdentity
              values={identity}
              errors={identityErrors}
              onChange={updateIdentity}
              onSubmit={() => {
                if (!validateIdentityStep()) return;
                setStage("payment");
                focusTop();
              }}
            />
          ) : (
            <>
              <StepPayment
                pixAvailable={pixAvailable}
                method={method}
                onMethodChange={(next) => {
                  setMethod(next);
                  setServerError("");
                }}
                discountPercent={coupon?.discountPercent ?? 0}
                card={card}
                cardErrors={cardErrors}
                onCardChange={updateCard}
                onCardSubmit={payWithCard}
                pix={pix}
                onPixStart={startPix}
                onPixPaid={loadTicket}
                onPixExpired={() => undefined}
                onPixRestart={() => {
                  setPix(null);
                  setServerError("");
                }}
                loading={loading}
              />

              {!pix && (
                <button
                  type="button"
                  onClick={() => {
                    setStage("identity");
                    setServerError("");
                    focusTop();
                  }}
                  className="mt-6 inline-flex items-center gap-2 text-[0.8125rem] text-muted transition-colors hover:text-pink-deep"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Voltar e revisar meus dados
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <OrderSummary
        value={value}
        originalValue={originalValue}
        billingType={stage === "identity" ? null : method}
        installmentCount={card.installmentCount}
        look={identity.look}
        color={identity.color}
        coupon={coupon}
        onApplyCoupon={setCoupon}
        onRemoveCoupon={() => setCoupon(null)}
        className="row-start-1 lg:row-start-auto"
      />
    </div>
  );
}
