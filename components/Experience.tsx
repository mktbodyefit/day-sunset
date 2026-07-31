"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import {
  Activity,
  Flower2,
  Heart,
  Sparkles,
  Sun,
  Users,
  type LucideIcon,
} from "lucide-react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { pillars, type Pillar } from "@/content/experience";
import AnimatedHeading from "@/components/animations/AnimatedHeading";
import SectionLabel from "@/components/graphics/SectionLabel";
import FloatingShape from "@/components/graphics/FloatingShape";

const ICONS: Record<Pillar["icon"], LucideIcon> = {
  movimento: Activity,
  bemestar: Flower2,
  conexao: Users,
  autocuidado: Heart,
  lifestyle: Sparkles,
  sunset: Sun,
};

export default function Experience() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const cards = el.querySelectorAll<HTMLElement>("[data-pillar]");

    if (prefersReducedMotion()) {
      gsap.set(cards, { y: 0, rotate: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        cards,
        { y: 64, rotate: (i: number) => (i % 2 === 0 ? -1.4 : 1.4) },
        {
          y: 0,
          rotate: 0,
          duration: 1.15,
          ease: "power4.out",
          stagger: 0.11,
          scrollTrigger: { trigger: el, start: "top 72%", once: true },
        },
      );
    }, root);

    return () => {
      ctx.revert();
      ScrollTrigger.refresh();
    };
  }, []);

  return (
    <section
      id="experiencia"
      ref={root}
      className="relative scroll-mt-24 overflow-hidden bg-sand py-24 md:py-32 lg:py-40"
    >
      <FloatingShape
        variant="blob"
        color="#f9e7ee"
        drift={70}
        className="top-[8%] right-[-6rem] h-72 w-96 opacity-45"
      />

      <div className="shell relative">
        <div className="max-w-3xl">
          <SectionLabel>A experiência</SectionLabel>
          <AnimatedHeading
            lines={["Uma tarde para", "viver por inteiro"]}
            className="mt-7 text-[clamp(2.5rem,7vw,5rem)] text-ink"
            accentClassName="text-pink-deep italic"
          />
          <p className="mt-7 max-w-[46ch] text-[1.0625rem] leading-relaxed text-muted">
            Seis territórios que se cruzam ao longo da tarde — do primeiro movimento
            no gramado ao último raio de sol sobre o lago.
          </p>
        </div>

        <ul className="mt-16 grid gap-5 sm:grid-cols-2 lg:mt-20 lg:grid-cols-3 lg:gap-6">
          {pillars.map((pillar) => {
            const Icon = ICONS[pillar.icon];
            return (
              <li
                key={pillar.id}
                data-pillar
                className="group relative overflow-hidden rounded-[1.75rem] bg-shell/85 ring-1 ring-brown/10 transition-all duration-700 hover:ring-pink/45 hover:shadow-[0_30px_60px_-40px_rgba(157,119,98,0.6)]"
              >
                <div className="relative h-52 overflow-hidden md:h-56">
                  <Image
                    src={pillar.image}
                    alt={pillar.alt}
                    fill
                    loading="lazy"
                    quality={78}
                    sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 30vw"
                    className="object-cover transition-transform duration-[1400ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-107"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-brown/45 via-transparent to-transparent"
                  />
                  <span className="absolute top-4 left-5 text-[0.625rem] tracking-[0.3em] text-offwhite/90 uppercase">
                    {pillar.label}
                  </span>
                </div>

                <div className="p-5 sm:p-7 md:p-8">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-pink-mist text-pink-deep transition-colors duration-500 group-hover:bg-pink group-hover:text-shell">
                    <Icon className="h-5 w-5" aria-hidden="true" strokeWidth={1.6} />
                  </span>
                  <h3 className="mt-5 font-display text-[1.75rem] text-ink">
                    {pillar.title}
                  </h3>
                  <p className="mt-3 text-[0.9375rem] leading-relaxed text-muted">
                    {pillar.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
