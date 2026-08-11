"use client";

import { useState } from "react";
import { Check, Loader2, Tag, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBRL, type BillingType } from "@/lib/pricing";

/**
 * CAMPO DE CUPOM
 * ------------------------------------------------------------------
 * Só manda o código para o servidor e mostra o que ele responder. Nenhum
 * código ou percentual de desconto existe neste arquivo — é o que impede
 * alguém de descobrir cupons lendo o bundle no DevTools.
 */

export type AppliedCoupon = {
  code: string;
  discountPercent: number;
  discountValue: number;
  finalValue: number;
};

type Props = {
  billingType: BillingType;
  installmentCount: number;
  applied: AppliedCoupon | null;
  onApply: (coupon: AppliedCoupon) => void;
  onRemove: () => void;
};

export default function CouponField({
  billingType,
  installmentCount,
  applied,
  onApply,
  onRemove,
}: Props) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (loading) return;

    const trimmed = code.trim();
    if (!trimmed) {
      setError("Digite o código do cupom.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/checkout/coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: trimmed,
          billingType,
          installmentCount,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        message?: string;
        ok?: boolean;
        code?: string;
        discountPercent?: number;
        discountValue?: number;
        finalValue?: number;
      };

      if (!response.ok || !data.ok) {
        setError(data.message ?? "Não foi possível aplicar o cupom.");
        return;
      }

      onApply({
        code: data.code!,
        discountPercent: data.discountPercent!,
        discountValue: data.discountValue!,
        finalValue: data.finalValue!,
      });
      setCode("");
      setOpen(false);
    } catch {
      setError("Não conseguimos validar o cupom. Verifique sua conexão.");
    } finally {
      setLoading(false);
    }
  }

  if (applied) {
    return (
      <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-pink-mist/60 px-3.5 py-3">
        <span className="flex min-w-0 items-center gap-2">
          <Check
            className="h-4 w-4 shrink-0 text-pink-deep"
            strokeWidth={2.5}
            aria-hidden="true"
          />
          <span className="min-w-0">
            <span className="block truncate text-[0.8125rem] font-medium text-ink">
              {applied.code}
            </span>
            <span className="block text-[0.75rem] text-muted">
              {applied.discountPercent}% de desconto aplicado
            </span>
          </span>
        </span>

        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remover cupom ${applied.code}`}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-white hover:text-ink"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-4 inline-flex items-center gap-2 text-[0.8125rem] text-muted transition-colors hover:text-pink-deep"
      >
        <Tag className="h-3.5 w-3.5" aria-hidden="true" strokeWidth={1.8} />
        Tenho um cupom de desconto
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="mt-4">
      <label
        htmlFor="coupon"
        className="text-[0.6875rem] tracking-[0.16em] text-muted uppercase"
      >
        Cupom de desconto
      </label>

      <div className="mt-2 flex gap-2">
        <input
          id="coupon"
          name="coupon"
          value={code}
          onChange={(event) => {
            setCode(event.target.value.toUpperCase());
            setError("");
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="SEUCUPOM"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "coupon-error" : undefined}
          className={cn(
            "h-11 min-w-0 flex-1 rounded-xl border bg-white px-3.5 text-[0.9375rem] tracking-wide text-ink uppercase",
            "transition-colors duration-300 outline-none placeholder:normal-case placeholder:tracking-normal placeholder:text-muted/45",
            error
              ? "border-pink-deep"
              : "border-brown/18 hover:border-brown/35 focus:border-pink",
          )}
        />

        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-ink px-5 text-[0.75rem] font-semibold tracking-[0.12em] text-shell uppercase transition-colors hover:bg-ink/90 disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            "Aplicar"
          )}
        </button>
      </div>

      {error && (
        <p id="coupon-error" className="mt-2 text-[0.8125rem] text-pink-deep" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

/** Linha de desconto do resumo. Fica ao lado do subtotal. */
export function DiscountLine({ coupon }: { coupon: AppliedCoupon }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="flex items-center gap-1.5 text-pink-deep">
        <Tag className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
        {coupon.code}
      </dt>
      <dd className="text-pink-deep">−{formatBRL(coupon.discountValue)}</dd>
    </div>
  );
}
