"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import SunRays from "@/components/graphics/SunRays";

/**
 * Seção panorâmica: a frase permanece enquanto a fotografia da casa
 * avança em zoom lento. No mobile o efeito é reduzido para preservar
 * a fluidez do scroll.
 */
export default function ImmersiveSection() {
  const root = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;

    if (prefersReducedMotion()) {
      gsap.set([imageRef.current, textRef.current], { scale: 1, autoAlpha: 1, y: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      const isDesktop = window.matchMedia("(min-width: 768px)").matches;

      gsap.fromTo(
        imageRef.current,
        { scale: 1.16 },
        {
          scale: 1,
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top bottom",
            end: "bottom top",
            scrub: isDesktop ? 0.8 : true,
          },
        },
      );

      gsap.fromTo(
        textRef.current,
        { autoAlpha: 0, y: 40 },
        {
          autoAlpha: 1,
          y: 0,
          duration: 1.4,
          ease: "power4.out",
          scrollTrigger: { trigger: el, start: "top 62%", once: true },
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
      ref={root}
      className="relative flex min-h-[80svh] items-center overflow-hidden bg-brown md:min-h-[92svh]"
      aria-label="O cenário do evento"
    >
      <div ref={imageRef} className="absolute inset-0 will-change-transform">
        <Image
          src="/images/casa-aerea.jpg"
          alt="Vista aérea da casa à beira do lago, com jardim, píer e vegetação ao redor"
          fill
          loading="lazy"
          quality={86}
          sizes="100vw"
          className="object-cover object-center"
        />
      </div>

      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(45,34,29,0.68) 0%, rgba(70,50,41,0.62) 45%, rgba(45,34,29,0.82) 100%)",
        }}
      />

      <SunRays
        variant="full"
        rays={26}
        color="#f5e8db"
        className="absolute top-1/2 left-1/2 h-[70vw] max-h-[560px] w-[70vw] max-w-[560px] -translate-x-1/2 -translate-y-1/2 opacity-8"
      />

      <div ref={textRef} className="shell relative z-10 py-28 text-center md:py-36">
        <p className="display mx-auto max-w-[18ch] text-[clamp(2rem,5.6vw,4.5rem)] text-offwhite">
          Um cenário criado para transformar{" "}
          <span className="text-pink-soft italic">presença em memória.</span>
        </p>
      </div>
    </section>
  );
}
