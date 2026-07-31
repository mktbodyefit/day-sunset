"use client";

import { useMemo } from "react";
import { MessageCircle } from "lucide-react";
import { eventData } from "@/content/event";
import { contactCta } from "@/lib/cta";
import MagneticButton from "@/components/animations/MagneticButton";
import SunRays from "@/components/graphics/SunRays";

/**
 * Ticket visual exibido após o envio do interesse.
 * Deixa claro: registro ≠ vaga garantida; a concierge entra em contato.
 */
export default function InterestTicket() {
  const contact = contactCta(
    "Acabei de registrar meu interesse no Body&Fit Day Sunset!",
  );

  const code = useMemo(() => {
    const stamp = Date.now().toString(36).toUpperCase().slice(-6);
    return `BF-${stamp}`;
  }, []);

  return (
    <div className="relative py-2" role="status" aria-live="polite">
      <SunRays
        variant="half"
        rays={17}
        color="#f2c4d3"
        className="pointer-events-none absolute -top-4 left-1/2 h-36 w-36 -translate-x-1/2 opacity-60"
      />

      <article
        className="relative mx-auto max-w-md overflow-hidden rounded-[1.5rem] bg-cream text-left ring-1 ring-brown/15"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(157,119,98,0.12) 1px, transparent 0)",
          backgroundSize: "5px 5px",
        }}
      >
        {/* Entalhe superior do ingresso */}
        <div className="flex items-center justify-between gap-3 border-b border-dashed border-brown/25 px-5 py-4 sm:px-6">
          <span className="eyebrow text-cappuccino">Body&amp;Fit</span>
          <span className="font-mono text-[0.6875rem] tracking-[0.18em] text-muted uppercase">
            {code}
          </span>
        </div>

        <div className="px-5 pt-6 pb-2 text-center sm:px-6 sm:pt-7">
          <p className="eyebrow text-pink-deep">Interesse registrado</p>
          <h3 className="mt-3 font-display text-[1.85rem] leading-tight text-ink md:text-[2.1rem]">
            {eventData.name}
          </h3>
          <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted">
            Recebemos seu interesse. Isso{" "}
            <strong className="font-semibold text-ink">não garante vaga</strong>
            . Vamos entrar em contato para confirmar sua participação e orientar
            os próximos passos.
          </p>
        </div>

        {/* Entalhes laterais — recorte do ingresso sobre o fundo do card */}
        <div className="relative my-5" aria-hidden="true">
          <span className="absolute top-1/2 -left-3 h-6 w-6 -translate-y-1/2 rounded-full bg-shell ring-1 ring-brown/10" />
          <span className="absolute top-1/2 -right-3 h-6 w-6 -translate-y-1/2 rounded-full bg-shell ring-1 ring-brown/10" />
          <span className="mx-6 block border-t border-dashed border-brown/30" />
        </div>

        <dl className="grid grid-cols-3 gap-2 px-5 pb-6 text-center sm:gap-3 sm:px-6">
          <div>
            <dt className="text-[0.625rem] tracking-[0.16em] text-muted uppercase">
              Data
            </dt>
            <dd className="mt-1.5 font-display text-[0.9375rem] leading-snug text-ink sm:text-lg">
              {eventData.dateShort}
            </dd>
          </div>
          <div>
            <dt className="text-[0.625rem] tracking-[0.16em] text-muted uppercase">
              Horário
            </dt>
            <dd className="mt-1.5 font-display text-[0.9375rem] leading-snug text-ink sm:text-lg">
              {eventData.time.replace(" às ", "–")}
            </dd>
          </div>
          <div>
            <dt className="text-[0.625rem] tracking-[0.16em] text-muted uppercase">
              Cidade
            </dt>
            <dd className="mt-1.5 font-display text-[0.9375rem] leading-snug text-ink sm:text-lg">
              {eventData.city}
            </dd>
          </div>
        </dl>

        <div className="border-t border-brown/10 bg-pink-mist/40 px-6 py-4 text-center">
          <p className="text-[0.8125rem] leading-relaxed text-ink/80">
            Status: <span className="font-medium text-pink-deep">em análise</span>
            {" · "}
            aguardando contato da concierge
          </p>
        </div>
      </article>

      {contact && (
        <div className="mt-7 flex justify-center">
          <MagneticButton
            href={contact.href}
            target={contact.target}
            variant="secondary"
            icon={false}
          >
            {contact.channel === "whatsapp" && (
              <MessageCircle
                className="h-4 w-4"
                aria-hidden="true"
                strokeWidth={1.8}
              />
            )}
            {contact.label}
          </MagneticButton>
        </div>
      )}
    </div>
  );
}
