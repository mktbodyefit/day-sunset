"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronDown, Lock, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { eventData } from "@/content/event";
import { checkoutCopy, checkoutReassurance } from "@/content/checkout";
import { formatBRL, type BillingType } from "@/lib/pricing";
import { lookIntent } from "@/content/ticket";
import CouponField, {
  DiscountLine,
  type AppliedCoupon,
} from "@/components/checkout/CouponField";

/**
 * RESUMO DO PEDIDO
 * ------------------------------------------------------------------
 * Fixo na coluna direita no desktop, colapsado no topo do mobile —
 * onde a pessoa espera encontrar "quanto vou pagar" a qualquer momento.
 */

type Props = {
  /** Valor final já com desconto, se houver cupom. */
  value: number;
  /** Valor cheio do método, antes do cupom. */
  originalValue: number;
  billingType: BillingType | null;
  installmentCount: number;
  look: string;
  color: string;
  coupon: AppliedCoupon | null;
  onApplyCoupon: (coupon: AppliedCoupon) => void;
  onRemoveCoupon: () => void;
  className?: string;
};

function lookImage(look: string, color: string) {
  const option = lookIntent.lookOptions.find((item) => item.value === look);
  if (!option) return null;

  const images = option.images as Record<string, string>;
  return images[color] ?? Object.values(images)[0] ?? null;
}

export default function OrderSummary({
  value,
  originalValue,
  billingType,
  installmentCount,
  look,
  color,
  coupon,
  onApplyCoupon,
  onRemoveCoupon,
  className,
}: Props) {
  const [open, setOpen] = useState(false);
  const image = lookImage(look, color);

  const methodLabel =
    billingType === "PIX"
      ? checkoutCopy.pixLabel
      : billingType === "CREDIT_CARD"
        ? installmentCount > 1
          ? `${checkoutCopy.cardLabel} · ${installmentCount}x`
          : checkoutCopy.cardLabel
        : null;

  const body = (
    <>
      <div className="flex gap-4">
        <span className="relative h-24 w-[4.5rem] shrink-0 overflow-hidden rounded-xl bg-cream ring-1 ring-brown/12">
          {image ? (
            <Image
              src={image}
              alt=""
              fill
              sizes="4.5rem"
              className="object-cover"
            />
          ) : null}
        </span>

        <div className="min-w-0 flex-1">
          <p className="font-display text-[1.0625rem] leading-snug text-ink">
            {eventData.name}
          </p>
          <p className="mt-1 text-[0.8125rem] text-muted">
            {eventData.date} · {eventData.time}
          </p>
          <p className="mt-0.5 text-[0.8125rem] text-muted">
            {eventData.venueName || eventData.venueShort} · {eventData.city}
          </p>
          {look && (
            <p className="mt-2 text-[0.75rem] leading-snug text-cappuccino">
              {look}
              {color && ` · ${color}`}
            </p>
          )}
        </div>
      </div>

      <dl className="mt-5 space-y-2 border-t border-brown/12 pt-4 text-[0.875rem]">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-muted">Ingresso individual</dt>
          <dd className="text-ink">{formatBRL(originalValue)}</dd>
        </div>

        {coupon && <DiscountLine coupon={coupon} />}

        {methodLabel && (
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-muted">Forma de pagamento</dt>
            <dd className="text-right text-ink">{methodLabel}</dd>
          </div>
        )}
      </dl>

      <CouponField
        billingType={billingType ?? "PIX"}
        installmentCount={installmentCount}
        applied={coupon}
        onApply={onApplyCoupon}
        onRemove={onRemoveCoupon}
      />

      <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-brown/12 pt-4">
        <span className="text-[0.6875rem] tracking-[0.16em] text-muted uppercase">
          Total
        </span>
        <span className="flex items-baseline gap-2">
          {coupon && (
            <span className="text-[0.9375rem] text-muted line-through">
              {formatBRL(originalValue)}
            </span>
          )}
          <span className="font-display text-[1.75rem] text-pink-deep">
            {formatBRL(value)}
          </span>
        </span>
      </div>

      {billingType === "CREDIT_CARD" && installmentCount > 1 && (
        <p className="mt-1 text-right text-[0.75rem] text-muted">
          em {installmentCount}x sem juros
        </p>
      )}

      <ul className="mt-5 space-y-2 border-t border-brown/12 pt-4">
        {checkoutReassurance.map((item) => (
          <li
            key={item}
            className="flex items-start gap-2.5 text-[0.75rem] leading-relaxed text-muted"
          >
            <ShieldCheck
              className="mt-px h-3.5 w-3.5 shrink-0 text-pink"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            {item}
          </li>
        ))}
      </ul>

      <p className="mt-4 flex items-center gap-2 text-[0.6875rem] leading-relaxed text-muted/80">
        <Lock className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden="true" />
        {checkoutCopy.secureNote}
      </p>
    </>
  );

  return (
    <aside className={cn("lg:sticky lg:top-8", className)}>
      {/* Mobile: barra colapsável com o total sempre visível. */}
      <div className="rounded-2xl bg-shell ring-1 ring-brown/12 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-controls="resumo-pedido"
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
        >
          <span className="flex items-center gap-2 text-[0.875rem] text-muted">
            {open ? "Ocultar resumo" : "Ver resumo do pedido"}
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform duration-300",
                open && "rotate-180",
              )}
              aria-hidden="true"
            />
          </span>
          <span className="font-display text-[1.25rem] text-pink-deep">
            {formatBRL(value)}
          </span>
        </button>

        <div
          id="resumo-pedido"
          hidden={!open}
          className="border-t border-brown/12 px-5 py-5"
        >
          {body}
        </div>
      </div>

      {/* Desktop: card fixo ao lado dos passos. */}
      <div className="hidden rounded-2xl bg-shell p-6 ring-1 ring-brown/12 lg:block">
        <p className="text-[0.6875rem] tracking-[0.22em] text-cappuccino uppercase">
          Seu pedido
        </p>
        <div className="mt-5">{body}</div>
      </div>
    </aside>
  );
}
