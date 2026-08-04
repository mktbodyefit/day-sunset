"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { eventData } from "@/content/event";
import { primaryCta } from "@/lib/cta";
import MagneticButton from "@/components/animations/MagneticButton";
import SunRays from "@/components/graphics/SunRays";

export default function Hero({ media }: { media: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const cta = primaryCta();

  useEffect(() => {
    const el = root.current;
    if (!el) return;

    const targets = {
      overlay: el.querySelectorAll("[data-hero-overlay]"),
      meta: el.querySelectorAll("[data-hero-meta] > *"),
      title: el.querySelectorAll("[data-hero-title] .reveal-word"),
      text: el.querySelectorAll("[data-hero-text]"),
      actions: el.querySelectorAll("[data-hero-actions] > *"),
      scroll: el.querySelectorAll("[data-hero-scroll]"),
    };

    if (prefersReducedMotion()) {
      gsap.set(
        [
          targets.overlay,
          targets.meta,
          targets.title,
          targets.text,
          targets.actions,
          targets.scroll,
        ],
        { autoAlpha: 1, y: 0, yPercent: 0, scale: 1, clearProps: "transform" },
      );
      return;
    }

    const ctx = gsap.context(() => {
      /* ---- entrada cinematográfica ---- */
      const tl = gsap.timeline({ defaults: { ease: "power4.out" } });

      tl.fromTo(
        imageRef.current,
        { scale: 1.08 },
        { scale: 1, duration: 2.4, ease: "expo.out" },
        0,
      )
        .fromTo(targets.overlay, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.4 }, 0.1)
        .fromTo(
          targets.meta,
          { y: 26, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 1, stagger: 0.1 },
          0.45,
        )
        .fromTo(
          targets.title,
          { yPercent: 118, autoAlpha: 0 },
          { yPercent: 0, autoAlpha: 1, duration: 1.5, stagger: 0.14, ease: "expo.out" },
          0.6,
        )
        .fromTo(
          targets.text,
          { y: 24, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 1.1, stagger: 0.12 },
          1.25,
        )
        .fromTo(
          targets.actions,
          { y: 20, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.9, stagger: 0.1 },
          1.6,
        )
        .fromTo(
          targets.scroll,
          { autoAlpha: 0, y: -10 },
          { autoAlpha: 1, y: 0, duration: 0.9 },
          2.1,
        );

      /* ---- parallax discreto no scroll ---- */
      gsap.to(imageRef.current, {
        yPercent: 14,
        ease: "none",
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });

      gsap.to(el.querySelector("[data-hero-content]"), {
        y: -60,
        autoAlpha: 0.25,
        ease: "none",
        scrollTrigger: {
          trigger: el,
          start: "35% top",
          end: "bottom top",
          scrub: true,
        },
      });
    }, root);

    return () => {
      ctx.revert();
      ScrollTrigger.refresh();
    };
  }, []);

  return (
    <section
      id="topo"
      ref={root}
      className="relative flex min-h-[100svh] items-end overflow-hidden bg-brown"
    >
      {/* Fotografia do espaço (arte-direção vinda de HeroMedia) */}
      <div ref={imageRef} className="absolute inset-[-4%] will-change-transform">
        {media}
      </div>

      {/* Camadas de cor — transformam a luz do dia em atmosfera de sunset
          e garantem contraste para o texto em qualquer trecho da foto. */}
      <div
        data-hero-overlay
        aria-hidden="true"
        className="absolute inset-0 opacity-85 mix-blend-soft-light"
        style={{
          background:
            "linear-gradient(200deg, #ffbe84 0%, #f08fa6 48%, #8a6552 100%)",
        }}
      />
      <div
        data-hero-overlay
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to top, rgba(52,36,29,0.88) 0%, rgba(72,49,38,0.62) 28%, rgba(140,98,78,0.28) 58%, rgba(255,190,132,0.14) 100%)",
        }}
      />
      <div
        data-hero-overlay
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to right, rgba(52,36,29,0.58) 0%, rgba(52,36,29,0.18) 44%, transparent 74%)",
        }}
      />
      {/* Sombra superior para o header respirar sobre a fotografia */}
      <div
        data-hero-overlay
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-40"
        style={{
          background:
            "linear-gradient(to bottom, rgba(38,30,27,0.55), transparent)",
        }}
      />

      {/* Sol da marca */}
      <SunRays
        variant="half"
        animate
        delay={0.7}
        rays={23}
        color="#f5e8db"
        className="absolute top-[14%] right-[5%] h-[42vw] max-h-[360px] w-[42vw] max-w-[360px] opacity-35 md:top-[16%] md:right-[8%]"
      />

      {/* Conteúdo */}
      <div
        data-hero-content
        className="shell relative z-10 w-full pb-28 md:pb-28 lg:pb-32"
      >
        <div data-hero-meta className="mb-7 flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="eyebrow text-offwhite">{eventData.date}</span>
          <span aria-hidden="true" className="h-px w-8 bg-offwhite/45" />
          <span className="eyebrow text-offwhite">{eventData.city}</span>
          <span aria-hidden="true" className="h-px w-8 bg-offwhite/45" />
          <span className="eyebrow text-offwhite">{eventData.time}</span>
        </div>

        <h1
          data-hero-title
          className="display text-[clamp(3.5rem,13.5vw,5.5rem)] text-offwhite md:max-w-[58vw] md:text-[clamp(4.5rem,8.6vw,8.75rem)]"
        >
          {eventData.nameLines.map((line, i) => (
            <span key={line} className="reveal-line block">
              <span
                className={`reveal-word block${i > 0 ? " italic" : ""}`}
              >
                {line}
              </span>
            </span>
          ))}
        </h1>

        <p
          data-hero-text
          className="mt-8 max-w-[34ch] text-[1.0625rem] leading-relaxed text-offwhite/90 md:max-w-[42ch] md:text-lg"
        >
          {eventData.description}
        </p>

        <p
          data-hero-text
          className="mt-4 font-display text-xl text-pink-soft italic md:text-2xl"
        >
          {eventData.tagline}
        </p>

        <div
          data-hero-actions
          className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4"
        >
          <MagneticButton href={cta.href} target={cta.target} variant="primary">
            Garantir minha vaga
          </MagneticButton>
          <MagneticButton href="#experiencia" variant="outline-light" icon={false}>
            Conhecer a experiência
          </MagneticButton>
        </div>
      </div>

      {/* Indicação de scroll */}
      <div
        data-hero-scroll
        aria-hidden="true"
        className="absolute inset-x-0 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-10 flex flex-col items-center gap-2 md:bottom-8"
      >
        <span className="text-[0.5625rem] tracking-[0.36em] text-offwhite/70 uppercase">
          Role
        </span>
        <span className="relative h-12 w-px overflow-hidden bg-offwhite/25">
          <span className="absolute inset-x-0 top-0 h-4 animate-[scrollHint_2.4s_ease-in-out_infinite] bg-offwhite" />
        </span>
      </div>

      <style>{`
        @keyframes scrollHint {
          0% { transform: translateY(-100%); }
          55% { transform: translateY(300%); }
          100% { transform: translateY(300%); }
        }
      `}</style>
    </section>
  );
}
