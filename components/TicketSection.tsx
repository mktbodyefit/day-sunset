"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Clock, MapPin, Ticket, Users } from "lucide-react";
import { eventData } from "@/content/event";
import { experienceIncludes, ticketReassurance } from "@/content/ticket";
import { contactCta, hasExternalCheckout, primaryCta } from "@/lib/cta";
import AnimatedHeading from "@/components/animations/AnimatedHeading";
import RevealText from "@/components/animations/RevealText";
import MagneticButton from "@/components/animations/MagneticButton";
import SectionLabel from "@/components/graphics/SectionLabel";
import SunRays from "@/components/graphics/SunRays";
import RegistrationForm from "@/components/RegistrationForm";

export default function TicketSection() {
  const cta = primaryCta();
  const showCheckout = hasExternalCheckout();
  const contact = contactCta();
  const [registrationOpen, setRegistrationOpen] = useState(true);
  const [statusLoaded, setStatusLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/registration-status", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { registrationOpen?: boolean }) => {
        if (!cancelled) {
          setRegistrationOpen(data.registrationOpen !== false);
          setStatusLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) setStatusLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const facts = [
    { icon: CalendarDays, label: "Data", value: eventData.date },
    { icon: Clock, label: "Horário", value: eventData.time },
    {
      icon: MapPin,
      label: "Local",
      value: `${eventData.venueName || eventData.venueShort} · ${eventData.city}`,
    },
    ...(eventData.ticketPrice
      ? [{ icon: Ticket, label: "Investimento", value: eventData.ticketPrice }]
      : []),
    ...(eventData.availableSpots
      ? [{ icon: Users, label: "Vagas", value: eventData.availableSpots }]
      : []),
  ];

  const showForm = !showCheckout && registrationOpen;

  return (
    <section
      id="inscricao"
      className="relative scroll-mt-24 overflow-hidden bg-brown py-24 md:py-32 lg:py-40"
    >
      <SunRays
        variant="half"
        rays={25}
        color="#f5e8db"
        className="absolute -top-16 left-1/2 h-80 w-80 -translate-x-1/2 opacity-25"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2"
        style={{
          background:
            "linear-gradient(to top, rgba(56,47,43,0.55), transparent)",
        }}
      />

      <div className="shell relative grid gap-14 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <SectionLabel tone="cream">Participar</SectionLabel>

          <AnimatedHeading
            lines={["Seu lugar nessa", "experiência", "começa aqui"]}
            className="mt-7 text-[clamp(2rem,4.2vw,3.25rem)] text-offwhite"
            accentClassName="text-pink-soft italic"
          />

          <RevealText
            text={`Manifeste seu interesse no ${eventData.name}. Nossa concierge entra em contato para confirmar sua participação e orientar o pagamento.`}
            className="mt-7 max-w-[42ch] text-[1.0625rem] leading-relaxed text-offwhite/80"
          />

          <dl className="mt-10 grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {facts.map((fact) => (
              <div key={fact.label} className="flex items-start gap-3.5">
                <fact.icon
                  className="mt-0.5 h-4 w-4 shrink-0 text-pink-soft"
                  aria-hidden="true"
                  strokeWidth={1.7}
                />
                <div>
                  <dt className="text-[0.625rem] tracking-[0.28em] text-offwhite/55 uppercase">
                    {fact.label}
                  </dt>
                  <dd className="mt-1 text-[0.9375rem] text-offwhite">
                    {fact.value}
                  </dd>
                </div>
              </div>
            ))}
          </dl>

          <div className="mt-10 border-t border-offwhite/15 pt-8">
            <p className="text-[0.625rem] tracking-[0.28em] text-offwhite/55 uppercase">
              A tarde inclui
            </p>
            <ul className="mt-4 space-y-2.5">
              {experienceIncludes.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-[0.9375rem] text-offwhite/85"
                >
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1 w-1 shrink-0 rounded-full bg-pink-soft"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-[1.75rem] bg-shell p-5 shadow-[0_40px_90px_-50px_rgba(0,0,0,0.6)] sm:rounded-[2rem] sm:p-7 md:p-10">
            {showCheckout ? (
              <div className="py-6 text-center">
                <h3 className="font-display text-[2rem] text-ink md:text-[2.5rem]">
                  Garanta sua vaga
                </h3>
                {eventData.ticketPrice && (
                  <p className="mt-4 font-display text-[3rem] text-pink-deep">
                    {eventData.ticketPrice}
                  </p>
                )}
                {eventData.ticketInstallments && (
                  <p className="mt-1 text-sm text-muted">
                    {eventData.ticketInstallments}
                  </p>
                )}
                <div className="mt-8 flex flex-col items-center gap-3">
                  <MagneticButton
                    href={cta.href}
                    target={cta.target}
                    variant="primary"
                    className="w-full sm:w-auto"
                  >
                    {cta.label}
                  </MagneticButton>
                  {contact && (
                    <MagneticButton
                      href={contact.href}
                      target={contact.target}
                      variant="secondary"
                      icon={false}
                      className="w-full sm:w-auto"
                    >
                      {contact.label}
                    </MagneticButton>
                  )}
                </div>
              </div>
            ) : showForm ? (
              <RegistrationForm />
            ) : (
              <div className="py-8 text-center">
                <h3 className="font-display text-[2rem] text-ink md:text-[2.25rem]">
                  Inscrições encerradas
                </h3>
                <p className="mx-auto mt-4 max-w-[38ch] text-[0.9375rem] leading-relaxed text-muted">
                  {statusLoaded
                    ? "No momento não estamos recebendo novos interesses por aqui. Acompanhe nossos canais oficiais para novidades."
                    : "Carregando…"}
                </p>
                {contact && statusLoaded && (
                  <div className="mt-8 flex justify-center">
                    <MagneticButton
                      href={contact.href}
                      target={contact.target}
                      variant="secondary"
                      icon={false}
                    >
                      {contact.label}
                    </MagneticButton>
                  </div>
                )}
              </div>
            )}

            <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-brown/10 pt-6">
              {ticketReassurance.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2 text-[0.75rem] text-muted"
                >
                  <span
                    aria-hidden="true"
                    className="h-1 w-1 rounded-full bg-pink"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
