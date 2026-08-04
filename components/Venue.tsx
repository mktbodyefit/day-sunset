"use client";

import { MapPin, Navigation } from "lucide-react";
import { eventData, addressFallback } from "@/content/event";
import { venueGallery, venueHighlights } from "@/content/venue";
import AnimatedHeading from "@/components/animations/AnimatedHeading";
import RevealText from "@/components/animations/RevealText";
import ArchImage from "@/components/graphics/ArchImage";
import SectionLabel from "@/components/graphics/SectionLabel";
import FloatingShape from "@/components/graphics/FloatingShape";
import MagneticButton from "@/components/animations/MagneticButton";
import VenueMap from "@/components/VenueMap";

export default function Venue({ embedded = false }: { embedded?: boolean }) {
  const hasAddress = eventData.address.length > 0;
  const mapsHref =
    eventData.mapsUrl ||
    (hasAddress
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(eventData.address)}`
      : "");
  const showMap =
    hasAddress ||
    (typeof eventData.venueLat === "number" &&
      typeof eventData.venueLng === "number");

  const body = (
    <>
      {!embedded && (
        <div className="grid items-end gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SectionLabel tone="brown">O lugar</SectionLabel>
            <AnimatedHeading
              lines={["Um refúgio", "à beira do lago"]}
              className="mt-7 text-[clamp(2.5rem,7vw,5rem)] text-ink"
              accentClassName="text-brown italic"
            />
          </div>
          <div className="lg:col-span-5">
            <RevealText
              text="Um espaço escolhido pela atmosfera sofisticada, pelo contato com a natureza e pela possibilidade de viver cada momento com mais presença."
              className="max-w-[42ch] text-[1.0625rem] leading-relaxed text-muted"
            />
          </div>
        </div>
      )}

      {embedded && (
        <RevealText
          text="Um espaço escolhido pela atmosfera sofisticada, pelo contato com a natureza e pela possibilidade de viver cada momento com mais presença."
          className="mb-10 max-w-[52ch] text-[1.0625rem] leading-relaxed text-muted"
        />
      )}

      <div
        className={
          embedded
            ? "grid gap-4 md:grid-cols-12 md:gap-5"
            : "mt-16 grid gap-4 md:mt-20 md:grid-cols-12 md:gap-5"
        }
      >
        <ArchImage
          src={venueGallery.main.src}
          alt={venueGallery.main.alt}
          shape="arch"
          sizes="(max-width: 768px) 92vw, 55vw"
          className="aspect-[4/5] md:col-span-7 md:aspect-[3/4]"
        />

        <div className="grid gap-4 md:col-span-5 md:gap-5">
          {venueGallery.secondary.map((image, i) => (
            <ArchImage
              key={image.src}
              src={image.src}
              alt={image.alt}
              shape={i === 1 ? "leaf" : "oval"}
              strength={14}
              sizes="(max-width: 768px) 92vw, 32vw"
              className="aspect-[16/11] w-full"
            />
          ))}
        </div>
      </div>

      <div className="mt-10 overflow-hidden rounded-[2rem] bg-shell/80 ring-1 ring-brown/10 md:mt-12">
        <div className="grid gap-0 lg:grid-cols-12 lg:items-stretch">
          <div className="flex flex-col justify-center p-8 md:p-10 lg:col-span-5">
            <span className="flex items-center gap-2.5 text-pink-deep">
              <MapPin
                className="h-4 w-4"
                aria-hidden="true"
                strokeWidth={1.8}
              />
              <span className="eyebrow">Onde acontece</span>
            </span>

            <h3 className="mt-4 font-display text-[1.875rem] text-ink md:text-[2.25rem]">
              {eventData.venueName || eventData.venueShort}
            </h3>

            <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted">
              {hasAddress
                ? eventData.address
                : `${eventData.city} · ${eventData.state} — ${addressFallback}`}
            </p>

            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2.5">
              {venueHighlights.map((highlight) => (
                <li
                  key={highlight}
                  className="flex items-center gap-2 text-[0.8125rem] text-muted"
                >
                  <span
                    aria-hidden="true"
                    className="h-1 w-1 rounded-full bg-pink"
                  />
                  {highlight}
                </li>
              ))}
            </ul>

            <div className="mt-8">
              {mapsHref ? (
                <MagneticButton
                  href={mapsHref}
                  target="_blank"
                  variant="secondary"
                  icon={false}
                >
                  <Navigation
                    className="h-4 w-4"
                    aria-hidden="true"
                    strokeWidth={1.8}
                  />
                  Abrir no mapa
                </MagneticButton>
              ) : (
                <p className="max-w-[30ch] text-[0.875rem] leading-relaxed text-muted">
                  O endereço completo e as orientações de acesso são enviados
                  às participantes confirmadas.
                </p>
              )}
            </div>
          </div>

          {showMap && (
            <div className="relative min-h-[280px] lg:col-span-7 lg:min-h-[360px]">
              <VenueMap className="absolute inset-0 h-full min-h-[280px] lg:min-h-[360px]" />
            </div>
          )}
        </div>
      </div>
    </>
  );

  if (embedded) {
    return <div className="relative">{body}</div>;
  }

  return (
    <section
      id="local"
      className="relative scroll-mt-24 overflow-hidden bg-sand py-24 md:py-32 lg:py-40"
    >
      <FloatingShape
        variant="leaf"
        color="#b79d87"
        drift={50}
        className="top-[6%] left-[-2rem] hidden h-48 w-28 -rotate-12 opacity-20 lg:block"
      />

      <div className="shell relative">{body}</div>
    </section>
  );
}
