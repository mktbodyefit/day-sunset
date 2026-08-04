"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { gallery } from "@/content/venue";
import SectionLabel from "@/components/graphics/SectionLabel";
import AnimatedHeading from "@/components/animations/AnimatedHeading";
import { cn } from "@/lib/utils";

/** Proporções alternadas para quebrar a regularidade do grid. */
const RATIOS = [
  "aspect-[3/4]",
  "aspect-[4/5]",
  "aspect-[5/6]",
  "aspect-[3/4]",
  "aspect-[4/5]",
  "aspect-[16/11]",
];

export default function Gallery({ embedded = false }: { embedded?: boolean }) {
  const root = useRef<HTMLElement | null>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (embedded) return;

    const el = root.current;
    const strip = track.current;
    if (!el || !strip) return;

    const cards = strip.querySelectorAll<HTMLElement>("[data-shot]");

    if (prefersReducedMotion()) {
      gsap.set(cards, { scale: 1, y: 0 });
      gsap.set(strip, { x: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      const isDesktop = window.matchMedia("(min-width: 1024px)").matches;

      if (isDesktop) {
        const distance = () => strip.scrollWidth - el.clientWidth + 96;
        gsap.to(strip, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top top",
            end: () => `+=${distance()}`,
            scrub: 0.8,
            pin: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });
      }

      cards.forEach((card) => {
        gsap.fromTo(
          card,
          { scale: 0.96, y: isDesktop ? 0 : 24 },
          {
            scale: 1,
            y: 0,
            duration: 1.2,
            ease: "power4.out",
            scrollTrigger: {
              trigger: isDesktop ? el : card,
              start: isDesktop ? "top 80%" : "top 92%",
              once: true,
            },
            delay: isDesktop ? Number(card.dataset.index) * 0.08 : 0,
          },
        );
      });
    }, root);

    return () => {
      ctx.revert();
      ScrollTrigger.refresh();
    };
  }, [embedded]);

  if (embedded) {
    return (
      <div className="relative">
        <p className="mb-8 max-w-[46ch] text-[1.0625rem] leading-relaxed text-muted">
          O que fica depois do sunset — registros do espaço e da atmosfera que
          envolvem a experiência.
        </p>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {gallery.map((shot) => (
            <li
              key={shot.src}
              className="group relative aspect-[4/5] overflow-hidden rounded-[1.25rem]"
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
                className="absolute inset-0 bg-gradient-to-t from-brown/75 via-brown/10 to-transparent"
              />
              {shot.word && (
                <span className="absolute bottom-4 left-5 font-display text-xl text-offwhite italic drop-shadow-[0_2px_12px_rgba(56,47,43,0.55)]">
                  {shot.word}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <section
      ref={root}
      className="relative overflow-hidden bg-cream py-24 lg:min-h-screen lg:py-0"
      aria-label="Galeria do evento"
    >
      <div className="shell lg:pt-28">
        <div className="max-w-2xl">
          <SectionLabel tone="brown">Atmosfera</SectionLabel>
          <AnimatedHeading
            lines={["O que fica", "depois do sunset"]}
            className="mt-6 text-[clamp(2.25rem,6vw,4rem)] text-ink"
            accentClassName="text-brown italic"
          />
        </div>
      </div>

      <div className="mt-12 lg:mt-16">
        <div
          ref={track}
          className={cn(
            "no-scrollbar snap-gallery flex w-full gap-4 overflow-x-auto px-5 pb-2 sm:gap-5 md:px-10",
            "lg:w-max lg:items-center lg:gap-8 lg:overflow-visible lg:px-16 lg:pb-0",
          )}
        >
          {gallery.map((shot, i) => (
            <figure
              key={shot.src}
              data-shot
              data-index={i}
              className={cn(
                "group relative shrink-0 overflow-hidden rounded-[1.5rem]",
                "snap-item w-[78vw] max-w-[22rem] sm:w-[46vw]",
                RATIOS[i % RATIOS.length],
                "lg:h-[clamp(20rem,54vh,32rem)] lg:w-[clamp(16rem,26vw,24rem)] lg:max-w-none",
                i % 3 === 1 && "lg:mt-16",
                i % 3 === 2 && "lg:-mt-12",
              )}
            >
              <Image
                src={shot.src}
                alt={shot.alt}
                fill
                loading="lazy"
                quality={80}
                sizes="(max-width: 640px) 78vw, (max-width: 1024px) 46vw, 24vw"
                className="object-cover transition-transform duration-[1600ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
              />
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-brown/75 via-brown/10 to-transparent"
              />
              {shot.word && (
                <figcaption className="absolute bottom-5 left-6 font-display text-2xl text-offwhite italic drop-shadow-[0_2px_12px_rgba(56,47,43,0.55)] md:text-[1.75rem]">
                  {shot.word}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
