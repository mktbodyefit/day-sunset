"use client";

import Image from "next/image";
import { Box } from "lucide-react";
import { eventData } from "@/content/event";

/**
 * Painel do tour 3D do espaço.
 * Se `tour3dUrl` estiver preenchido, embute o passeio;
 * caso contrário, mostra as prévias 3D do evento.
 */
const previews = [
  {
    src: "/images/3D/lounge-por-do-sol.jpeg",
    alt: "Lounge no gramado à beira do lago com cadeiras Bodyfit Day ao pôr do sol",
  },
  {
    src: "/images/3D/aula-dj-por-do-sol.jpeg",
    alt: "Roda de alunas em frente ao DJ no deck do lago durante o pôr do sol",
  },
  {
    src: "/images/3D/recepcao-kit-neon.jpeg",
    alt: "Recepção com painel neon Bodyfit Sunset e entrega das sacolas do kit",
  },
  {
    src: "/images/3D/welcome-kit-jardim.jpeg",
    alt: "Jardim iluminado por varais de luz com o bar do welcome kit",
  },
  {
    src: "/images/3D/feira-marcas-lago.jpeg",
    alt: "Estandes de beauty care, wellness, nutrição e activewear à beira do lago",
  },
  {
    src: "/images/3D/spa-lounge.jpeg",
    alt: "Fachada de madeira do spa com alunas conversando no caminho para o lago",
  },
  {
    src: "/images/3D/spa-massagem.jpeg",
    alt: "Sala de massagem do spa com macas lado a lado sob pergolado de madeira",
  },
  {
    src: "/images/3D/almoco-varanda-lago.jpeg",
    alt: "Almoço na varanda da casa com vista para o lago",
  },
  {
    src: "/images/3D/cafe-varanda-lago.jpeg",
    alt: "Café da manhã nas mesas da varanda aberta para o lago",
  },
];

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
        <div className="space-y-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pink-mist text-pink-deep">
              <Box className="h-5 w-5" aria-hidden="true" strokeWidth={1.6} />
            </span>
            <p className="font-display text-xl text-ink md:text-2xl">
              Tour 3D em breve
            </p>
          </div>

          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {previews.map((shot) => (
              <li
                key={shot.src}
                className="group relative aspect-[3/4] overflow-hidden rounded-[1.25rem] ring-1 ring-brown/12"
              >
                <Image
                  src={shot.src}
                  alt={shot.alt}
                  fill
                  loading="lazy"
                  quality={80}
                  sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 30vw"
                  className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-brown/45 via-transparent to-transparent"
                />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
