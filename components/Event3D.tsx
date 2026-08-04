"use client";

import Image from "next/image";
import { Box } from "lucide-react";
import { eventData } from "@/content/event";

/**
 * Painel do tour 3D do espaço.
 * Se `tour3dUrl` estiver preenchido, embute o passeio;
 * caso contrário, mostra a vista aérea como preview.
 */
export default function Event3D() {
  const url = eventData.tour3dUrl.trim();

  return (
    <div className="space-y-6">
      <p className="max-w-[52ch] text-[1.0625rem] leading-relaxed text-muted">
        Explore o cenário do {eventData.name} em três dimensões — a casa, o
        jardim e a beira do lago onde a experiência acontece.
      </p>

      {url ? (
        <div className="overflow-hidden rounded-[1.5rem] ring-1 ring-brown/12">
          <iframe
            src={url}
            title={`Tour 3D — ${eventData.name}`}
            className="aspect-[16/10] w-full bg-sand"
            allow="fullscreen; xr-spatial-tracking"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-[1.5rem] ring-1 ring-brown/12">
          <div className="relative aspect-[16/10] w-full">
            <Image
              src="/images/casa-aerea.jpg"
              alt="Vista aérea da casa à beira do lago — preview do cenário do evento"
              fill
              loading="lazy"
              quality={86}
              sizes="(max-width: 1024px) 92vw, 70vw"
              className="object-cover"
            />
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-brown/70 via-brown/20 to-transparent"
            />
          </div>
          <div className="absolute inset-x-0 bottom-0 flex items-end gap-3 p-5 md:p-7">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-shell/90 text-pink-deep">
              <Box className="h-5 w-5" aria-hidden="true" strokeWidth={1.6} />
            </span>
            <p className="font-display text-xl text-offwhite md:text-2xl">
              Tour 3D em breve
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
