"use client";

import { eventData } from "@/content/event";

type Props = {
  name: string;
  ticketCode: string;
  qrDataUrl: string;
  checkedIn?: boolean;
};

/** Ingresso visual para print / screenshot. */
export default function EntryTicket({
  name,
  ticketCode,
  qrDataUrl,
  checkedIn = false,
}: Props) {
  return (
    <article
      className="relative mx-auto w-full max-w-sm overflow-hidden rounded-[1.5rem] bg-cream text-ink ring-1 ring-brown/15"
      style={{
        backgroundImage:
          "radial-gradient(circle at 1px 1px, rgba(157,119,98,0.1) 1px, transparent 0)",
        backgroundSize: "5px 5px",
      }}
    >
      <div className="flex items-center justify-between border-b border-dashed border-brown/25 px-5 py-3.5">
        <span className="eyebrow text-cappuccino">Convite Body&amp;Fit Day</span>
        <span className="font-mono text-[0.6875rem] tracking-[0.14em] text-muted">
          {ticketCode}
        </span>
      </div>

      <div className="px-5 pt-6 pb-4 text-center">
        <p className="eyebrow text-pink-deep">{eventData.name}</p>
        <h3 className="mt-3 font-display text-[1.75rem] leading-tight">{name}</h3>
        <p className="mt-3 text-[0.8125rem] text-muted">
          {eventData.date} · {eventData.time}
          <br />
          {eventData.venueName || eventData.venueShort} · {eventData.city}
        </p>
      </div>

      <div className="relative my-2" aria-hidden="true">
        <span className="absolute top-1/2 -left-3 h-6 w-6 -translate-y-1/2 rounded-full bg-shell ring-1 ring-brown/10" />
        <span className="absolute top-1/2 -right-3 h-6 w-6 -translate-y-1/2 rounded-full bg-shell ring-1 ring-brown/10" />
        <span className="mx-5 block border-t border-dashed border-brown/30" />
      </div>

      <div className="flex flex-col items-center px-5 py-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={qrDataUrl}
          alt={`QR Code do convite ${ticketCode}`}
          className="h-48 w-48 rounded-xl bg-shell"
        />
        <p className="mt-4 text-center text-[0.75rem] leading-relaxed text-muted">
          Salve a imagem ou tire um print. Este QR será lido na entrada.
        </p>
        {checkedIn && (
          <p className="mt-3 text-[0.75rem] font-semibold tracking-[0.14em] text-pink-deep uppercase">
            Já utilizado na entrada
          </p>
        )}
      </div>
    </article>
  );
}
