"use client";

import { Loader2, QrCode, CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";
import { checkoutCopy } from "@/content/checkout";
import { applyDiscount, formatBRL, priceFor, type BillingType } from "@/lib/pricing";
import CardForm, { type CardValues } from "@/components/checkout/CardForm";
import PixPanel, { type PixData } from "@/components/checkout/PixPanel";
import MagneticButton from "@/components/animations/MagneticButton";

/**
 * PASSO 2 — escolha do método e execução do pagamento.
 * O PIX aparece apenas se a conta tiver chave cadastrada.
 */

type Props = {
  pixAvailable: boolean;
  method: BillingType | null;
  onMethodChange: (method: BillingType) => void;
  /** Percentual do cupom aplicado, para os preços já saírem com desconto. */
  discountPercent: number;

  card: CardValues;
  cardErrors: Partial<Record<keyof CardValues, string>>;
  onCardChange: <K extends keyof CardValues>(
    key: K,
    value: CardValues[K],
  ) => void;
  onCardSubmit: () => void;

  pix: PixData | null;
  onPixStart: () => void;
  onPixPaid: () => void;
  onPixExpired: () => void;
  onPixRestart: () => void;

  loading: boolean;
};

type MethodOption = {
  id: BillingType;
  label: string;
  hint: string;
  price: number;
  fullPrice: number;
  icon: typeof QrCode;
};

export default function StepPayment({
  pixAvailable,
  method,
  onMethodChange,
  discountPercent,
  card,
  cardErrors,
  onCardChange,
  onCardSubmit,
  pix,
  onPixStart,
  onPixPaid,
  onPixExpired,
  onPixRestart,
  loading,
}: Props) {
  const withCoupon = (full: number) =>
    discountPercent > 0 ? applyDiscount(full, discountPercent).final : full;

  const options: MethodOption[] = [
    ...(pixAvailable
      ? [
          {
            id: "PIX" as const,
            label: checkoutCopy.pixLabel,
            hint: checkoutCopy.pixHint,
            price: withCoupon(priceFor("PIX")),
            fullPrice: priceFor("PIX"),
            icon: QrCode,
          },
        ]
      : []),
    {
      id: "CREDIT_CARD" as const,
      label: checkoutCopy.cardLabel,
      hint: checkoutCopy.cardHint,
      price: withCoupon(priceFor("CREDIT_CARD")),
      fullPrice: priceFor("CREDIT_CARD"),
      icon: CreditCard,
    },
  ];

  // Com o PIX já gerado, esconder a troca de método evita que a pessoa
  // saia da tela onde o pagamento está sendo aguardado.
  if (pix) {
    return (
      <PixPanel
        pix={pix}
        onPaid={onPixPaid}
        onExpired={onPixExpired}
        onRestart={onPixRestart}
      />
    );
  }

  return (
    <div>
      <fieldset>
        <legend className="text-[0.6875rem] tracking-[0.16em] text-muted uppercase">
          Como você prefere pagar
        </legend>

        <div className="mt-3.5 space-y-3">
          {options.map((option) => {
            const selected = method === option.id;
            const Icon = option.icon;

            return (
              <label
                key={option.id}
                className={cn(
                  "flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition-all duration-300",
                  "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-pink-deep",
                  selected
                    ? "border-pink bg-pink-mist/50 shadow-[0_18px_40px_-30px_rgba(209,105,140,0.8)]"
                    : "border-brown/18 bg-white hover:border-pink/60",
                )}
              >
                <input
                  type="radio"
                  name="payment-method"
                  value={option.id}
                  checked={selected}
                  onChange={() => onMethodChange(option.id)}
                  className="sr-only"
                />

                <span
                  aria-hidden="true"
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors duration-300",
                    selected ? "bg-pink text-shell" : "bg-cream text-cappuccino",
                  )}
                >
                  <Icon className="h-5 w-5" strokeWidth={1.8} />
                </span>

                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "block text-[0.9375rem]",
                      selected ? "font-medium text-ink" : "text-ink/90",
                    )}
                  >
                    {option.label}
                  </span>
                  <span className="mt-0.5 block text-[0.8125rem] text-muted">
                    {option.hint}
                  </span>
                </span>

                <span className="shrink-0 text-right">
                  {option.price !== option.fullPrice && (
                    <span className="block text-[0.75rem] text-muted line-through">
                      {formatBRL(option.fullPrice)}
                    </span>
                  )}
                  <span className="block font-display text-[1.125rem] text-pink-deep">
                    {formatBRL(option.price)}
                  </span>
                </span>
              </label>
            );
          })}
        </div>

        {!pixAvailable && (
          <p className="mt-3 text-[0.75rem] leading-relaxed text-muted">
            {checkoutCopy.pixUnavailable}
          </p>
        )}
      </fieldset>

      {method === "CREDIT_CARD" && (
        <CardForm
          values={card}
          errors={cardErrors}
          onChange={onCardChange}
          onSubmit={onCardSubmit}
          loading={loading}
          discountPercent={discountPercent}
        />
      )}

      {method === "PIX" && (
        <div className="mt-8">
          <MagneticButton
            type="button"
            variant="primary"
            className="w-full"
            onClick={onPixStart}
            disabled={loading}
            icon={!loading}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Gerando PIX
              </>
            ) : (
              "Gerar código PIX"
            )}
          </MagneticButton>
        </div>
      )}
    </div>
  );
}
