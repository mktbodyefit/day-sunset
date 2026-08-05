"use client";

import Image from "next/image";
import { Check, Image as ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { defaultLookColor, lookIntent } from "@/content/ticket";

/**
 * SELEÇÃO DE LOOK E COR
 * ------------------------------------------------------------------
 * Os dois campos são acoplados: a foto de cada look é exibida na cor
 * escolhida logo abaixo. As duas variantes ficam montadas e alternam
 * por opacidade, então a troca é imediata e sem novo carregamento.
 */

type BaseProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
};

function Legend({ children }: { children: React.ReactNode }) {
  return (
    <legend className="text-[0.6875rem] tracking-[0.16em] text-muted uppercase">
      {children}
    </legend>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={`${id}-error`} className="mt-2.5 text-[0.8125rem] text-pink-deep">
      {message}
    </p>
  );
}

/* ---------------------------- Look ---------------------------- */

export function LookPicker({
  id,
  value,
  onChange,
  error,
  color,
}: BaseProps & { color: string }) {
  const activeColor = color || defaultLookColor;

  return (
    <fieldset className="mt-8">
      <Legend>{lookIntent.lookLabel}</Legend>

      <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {lookIntent.lookOptions.map((look, index) => {
          const selected = value === look.value;

          return (
            <label
              key={look.value}
              className={cn(
                "group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl bg-white",
                "ring-1 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
                "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-pink-deep",
                selected
                  ? "shadow-[0_20px_44px_-26px_rgba(209,105,140,0.75)] ring-2 ring-pink"
                  : "ring-brown/15 hover:ring-brown/40",
              )}
            >
              <input
                /* o primeiro leva o id do grupo: validate() foca por aqui */
                id={index === 0 ? id : undefined}
                type="radio"
                name={id}
                value={look.value}
                checked={selected}
                onChange={() => onChange(look.value)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                className="sr-only"
              />

              <span className="relative block aspect-[2/3] w-full overflow-hidden bg-white">
                {look.images ? (
                  Object.entries(look.images).map(([colorName, src]) => (
                    <Image
                      key={colorName}
                      src={src}
                      alt={`${look.value} na cor ${colorName}`}
                      fill
                      sizes="(min-width: 640px) 15rem, 45vw"
                      className={cn(
                        "object-cover transition-opacity duration-500",
                        colorName === activeColor ? "opacity-100" : "opacity-0",
                      )}
                    />
                  ))
                ) : (
                  <span
                    className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-3 text-center"
                    style={{
                      background:
                        "linear-gradient(160deg, #fffaf4 0%, #fbf5ee 45%, #f5e8db 100%)",
                    }}
                  >
                    <ImageIcon
                      className="h-5 w-5 text-cappuccino"
                      aria-hidden="true"
                      strokeWidth={1.5}
                    />
                    <span className="text-[0.75rem] leading-snug text-muted">
                      Foto em breve
                    </span>
                  </span>
                )}

                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-pink text-shell transition-all duration-300",
                    selected ? "scale-100 opacity-100" : "scale-75 opacity-0",
                  )}
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
              </span>

              <span
                className={cn(
                  "flex flex-1 items-center justify-center px-2.5 py-3 text-center text-[0.8125rem] leading-snug transition-colors duration-300",
                  selected ? "font-medium text-ink" : "text-muted",
                )}
              >
                {look.value}
              </span>
            </label>
          );
        })}
      </div>

      <p className="mt-3 text-[0.75rem] text-muted">
        Fotos exibidas na cor{" "}
        <span className="text-ink">{activeColor}</span>.
      </p>

      <FieldError id={id} message={error} />
    </fieldset>
  );
}

/* ---------------------------- Cor ---------------------------- */

export function ColorPicker({ id, value, onChange, error }: BaseProps) {
  return (
    <fieldset className="mt-7">
      <Legend>{lookIntent.colorLabel}</Legend>

      <div className="mt-3.5 flex flex-wrap gap-2.5">
        {lookIntent.colorOptions.map((option, index) => {
          const selected = value === option.value;

          return (
            <label
              key={option.value}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full border px-4 py-2.5 text-[0.875rem]",
                "transition-all duration-300 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-pink-deep",
                selected
                  ? "border-pink bg-pink-mist text-ink"
                  : "border-brown/25 bg-white text-muted hover:border-pink",
              )}
            >
              <input
                id={index === 0 ? id : undefined}
                type="radio"
                name={id}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                className="sr-only"
              />

              <span
                aria-hidden="true"
                className="h-4 w-4 shrink-0 rounded-full ring-1 ring-brown/25 ring-inset"
                style={{ backgroundColor: option.swatch }}
              />

              {option.value}

              <Check
                aria-hidden="true"
                className={cn(
                  "h-3.5 w-3.5 text-pink-deep transition-all duration-300",
                  selected ? "scale-100 opacity-100" : "scale-75 opacity-0",
                )}
                strokeWidth={3}
              />
            </label>
          );
        })}
      </div>

      <FieldError id={id} message={error} />
    </fieldset>
  );
}
