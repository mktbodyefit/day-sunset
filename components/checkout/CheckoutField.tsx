"use client";

import { cn } from "@/lib/utils";

/**
 * Campo de formulário do checkout.
 * Mesma anatomia do formulário original, para que os dois passos e o
 * cartão pareçam a mesma superfície.
 */

type Props = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  type?: string;
  inputMode?: "text" | "email" | "tel" | "numeric";
  autoComplete?: string;
  placeholder?: string;
  required?: boolean;
  optional?: boolean;
  className?: string;
  maxLength?: number;
  /** Conteúdo à direita dentro do campo — bandeira do cartão, spinner do CEP. */
  adornment?: React.ReactNode;
  onBlur?: () => void;
};

export default function CheckoutField({
  id,
  label,
  value,
  onChange,
  error,
  type = "text",
  inputMode,
  autoComplete,
  placeholder,
  required,
  optional,
  className,
  maxLength,
  adornment,
  onBlur,
}: Props) {
  return (
    <div className={cn("flex flex-col", className)}>
      <label
        htmlFor={id}
        className="text-[0.6875rem] tracking-[0.16em] text-muted uppercase"
      >
        {label}
        {optional && (
          <span className="ml-1.5 normal-case opacity-60">(opcional)</span>
        )}
      </label>

      <div className="relative mt-2">
        <input
          id={id}
          name={id}
          type={type}
          inputMode={inputMode}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required={required}
          maxLength={maxLength}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(
            "h-12 w-full rounded-xl border bg-white px-4 text-base text-ink",
            "transition-colors duration-300 outline-none placeholder:text-muted/45",
            Boolean(adornment) && "pr-24",
            error
              ? "border-pink-deep"
              : "border-brown/18 hover:border-brown/35 focus:border-pink",
          )}
        />

        {adornment && (
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2">
            {adornment}
          </span>
        )}
      </div>

      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-[0.8125rem] text-pink-deep">
          {error}
        </p>
      )}
    </div>
  );
}
