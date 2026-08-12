"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  detectBrand,
  maskCardNumber,
  maskCep,
  maskExpiry,
  splitExpiry,
} from "@/lib/card";
import { applyDiscount, checkoutCreditCardPrice, installmentOptions } from "@/lib/pricing";
import CheckoutField from "@/components/checkout/CheckoutField";
import MagneticButton from "@/components/animations/MagneticButton";

/**
 * FORMULÁRIO DE CARTÃO
 * ------------------------------------------------------------------
 * CEP e número do endereço são exigidos pelo Asaas na análise antifraude —
 * por isso aparecem aqui e não no passo de dados pessoais.
 *
 * Nada digitado aqui é guardado: o valor vai direto para a requisição.
 */

export type CardValues = {
  holderName: string;
  number: string;
  expiry: string;
  ccv: string;
  postalCode: string;
  addressNumber: string;
  addressComplement: string;
  installmentCount: number;
};

export const EMPTY_CARD: CardValues = {
  holderName: "",
  number: "",
  expiry: "",
  ccv: "",
  postalCode: "",
  addressNumber: "",
  addressComplement: "",
  installmentCount: 1,
};

type Props = {
  values: CardValues;
  errors: Partial<Record<keyof CardValues, string>>;
  onChange: <K extends keyof CardValues>(key: K, value: CardValues[K]) => void;
  onSubmit: () => void;
  loading: boolean;
  /** Cupom aplicado — as parcelas precisam refletir o valor com desconto. */
  discountPercent: number;
};

export default function CardForm({
  values,
  errors,
  onChange,
  onSubmit,
  loading,
  discountPercent,
}: Props) {
  const [cepStatus, setCepStatus] = useState<"idle" | "loading" | "found">(
    "idle",
  );
  const [address, setAddress] = useState("");

  const brand = detectBrand(values.number);
  const base =
    discountPercent > 0
      ? applyDiscount(checkoutCreditCardPrice(), discountPercent).final
      : checkoutCreditCardPrice();
  const options = installmentOptions(base);

  /** Preenche o endereço para a pessoa conferir que digitou o CEP certo. */
  async function lookupCep() {
    const digits = values.postalCode.replace(/\D/g, "");
    if (digits.length !== 8) {
      setCepStatus("idle");
      setAddress("");
      return;
    }

    setCepStatus("loading");
    try {
      const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      const data = (await response.json()) as {
        logradouro?: string;
        bairro?: string;
        localidade?: string;
        uf?: string;
        erro?: boolean | string;
      };

      if (data.erro) {
        setCepStatus("idle");
        setAddress("");
        return;
      }

      const parts = [data.logradouro, data.bairro, data.localidade, data.uf]
        .filter(Boolean)
        .join(", ");
      setAddress(parts);
      setCepStatus("found");
    } catch {
      // Consulta de CEP é conveniência: falhar aqui não bloqueia a compra.
      setCepStatus("idle");
      setAddress("");
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className="mt-6"
    >
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        <CheckoutField
          id="card-number"
          label="Número do cartão"
          inputMode="numeric"
          autoComplete="cc-number"
          placeholder="0000 0000 0000 0000"
          value={values.number}
          onChange={(v) => onChange("number", maskCardNumber(v))}
          error={errors.number}
          className="sm:col-span-2"
          adornment={
            brand.label ? (
              <span className="rounded-md bg-cream px-2 py-1 text-[0.6875rem] font-medium tracking-wide text-muted">
                {brand.label}
              </span>
            ) : null
          }
        />

        <CheckoutField
          id="card-holder"
          label="Nome impresso no cartão"
          autoComplete="cc-name"
          placeholder="Como está no cartão"
          value={values.holderName}
          onChange={(v) => onChange("holderName", v.toUpperCase())}
          error={errors.holderName}
          className="sm:col-span-2"
        />

        <CheckoutField
          id="card-expiry"
          label="Validade"
          inputMode="numeric"
          autoComplete="cc-exp"
          placeholder="MM/AA"
          maxLength={5}
          value={values.expiry}
          onChange={(v) => onChange("expiry", maskExpiry(v))}
          error={errors.expiry}
        />

        <CheckoutField
          id="card-ccv"
          label="Código de segurança"
          inputMode="numeric"
          autoComplete="cc-csc"
          placeholder={brand.cvvLength === 4 ? "0000" : "000"}
          maxLength={brand.cvvLength}
          value={values.ccv}
          onChange={(v) =>
            onChange("ccv", v.replace(/\D/g, "").slice(0, brand.cvvLength))
          }
          error={errors.ccv}
        />
      </div>

      <fieldset className="mt-7">
        <legend className="text-[0.6875rem] tracking-[0.16em] text-muted uppercase">
          Parcelamento
        </legend>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
          {options.map((option) => {
            const selected = values.installmentCount === option.count;
            return (
              <label
                key={option.count}
                className={cn(
                  "flex cursor-pointer flex-col justify-center rounded-xl border px-4 py-3 transition-all duration-300",
                  "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-pink-deep",
                  selected
                    ? "border-pink bg-pink-mist"
                    : "border-brown/20 bg-white hover:border-pink/60",
                )}
              >
                <input
                  type="radio"
                  name="installments"
                  value={option.count}
                  checked={selected}
                  onChange={() => onChange("installmentCount", option.count)}
                  className="sr-only"
                />
                <span
                  className={cn(
                    "text-[0.875rem]",
                    selected ? "font-medium text-ink" : "text-muted",
                  )}
                >
                  {option.label}
                </span>
                {option.note && (
                  <span className="mt-0.5 text-[0.6875rem] leading-snug text-muted">
                    {option.note}
                  </span>
                )}
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="mt-7">
        <legend className="text-[0.6875rem] tracking-[0.16em] text-muted uppercase">
          Endereço da fatura
        </legend>
        <p className="mt-2 text-[0.75rem] leading-relaxed text-muted">
          Use o endereço cadastrado no cartão. O banco compara esses dados na
          aprovação.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 sm:gap-5">
          <CheckoutField
            id="card-cep"
            label="CEP"
            inputMode="numeric"
            autoComplete="postal-code"
            placeholder="00000-000"
            maxLength={9}
            value={values.postalCode}
            onChange={(v) => onChange("postalCode", maskCep(v))}
            onBlur={lookupCep}
            error={errors.postalCode}
            adornment={
              cepStatus === "loading" ? (
                <Loader2
                  className="h-4 w-4 animate-spin text-muted"
                  aria-hidden="true"
                />
              ) : null
            }
          />

          <CheckoutField
            id="card-address-number"
            label="Número"
            inputMode="numeric"
            autoComplete="address-line2"
            placeholder="123"
            value={values.addressNumber}
            onChange={(v) => onChange("addressNumber", v)}
            error={errors.addressNumber}
          />

          <CheckoutField
            id="card-address-complement"
            label="Complemento"
            value={values.addressComplement}
            onChange={(v) => onChange("addressComplement", v)}
            optional
            className="sm:col-span-2"
          />
        </div>

        {cepStatus === "found" && address && (
          <p className="mt-3 text-[0.75rem] text-muted" aria-live="polite">
            {address}
          </p>
        )}
      </fieldset>

      <div className="mt-8">
        <MagneticButton
          type="submit"
          variant="primary"
          className="w-full"
          disabled={loading}
          icon={!loading}
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Processando
            </>
          ) : (
            "Finalizar pagamento"
          )}
        </MagneticButton>
      </div>
    </form>
  );
}
