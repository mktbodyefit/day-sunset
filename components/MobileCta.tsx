"use client";

import { useEffect, useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { primaryCta } from "@/lib/cta";
import { preSaleCta } from "@/content/ticket";

/**
 * Barra de conversão fixa no rodapé do celular.
 * Aparece depois do hero e some ao chegar na seção Participar.
 */
export default function MobileCta() {
  const ref = useRef<HTMLDivElement>(null);
  const cta = primaryCta();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduced = prefersReducedMotion();
    const show = () =>
      gsap.to(el, {
        yPercent: 0,
        autoAlpha: 1,
        duration: reduced ? 0 : 0.45,
        ease: "power3.out",
      });
    const hide = () =>
      gsap.to(el, {
        yPercent: 130,
        autoAlpha: 0,
        duration: reduced ? 0 : 0.35,
        ease: "power2.in",
      });

    /* Sempre começa escondida — evita cobrir o hero com reduced-motion. */
    gsap.set(el, { yPercent: 130, autoAlpha: 0 });

    const ctx = gsap.context(() => {
      const hero = document.querySelector("#topo");
      const target = document.querySelector("#inscricao");
      const footer = document.querySelector("footer");

      if (hero) {
        ScrollTrigger.create({
          trigger: hero,
          start: "bottom 70%",
          onEnter: show,
          onLeaveBack: hide,
        });
      }

      const end = target ?? footer;
      if (end) {
        ScrollTrigger.create({
          trigger: end,
          start: "top 85%",
          onEnter: hide,
          onLeaveBack: show,
        });
      }
    }, ref);

    return () => {
      ctx.revert();
      ScrollTrigger.refresh();
    };
  }, []);

  return (
    <div
      ref={ref}
      className="pb-safe px-safe fixed inset-x-0 bottom-0 z-40 pt-3 lg:hidden"
      style={{ opacity: 0 }}
    >
      <a
        href={cta.href}
        target={cta.target}
        rel={cta.target === "_blank" ? "noopener noreferrer" : undefined}
        className="flex items-center justify-between gap-4 rounded-[1.35rem] bg-pink px-5 py-3.5 text-shell shadow-[0_18px_40px_-16px_rgba(209,105,140,0.8)]"
        onFocus={() => {
          const el = ref.current;
          if (el) gsap.set(el, { yPercent: 0, autoAlpha: 1 });
        }}
      >
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-[0.75rem] font-semibold tracking-[0.08em] uppercase">
            {preSaleCta.shortLabel}
          </span>
          <span className="mt-1 truncate text-[0.8125rem] text-shell/85">
            {preSaleCta.limitedLabel}
          </span>
        </span>
        <ArrowUpRight className="h-5 w-5 shrink-0" aria-hidden="true" />
      </a>
    </div>
  );
}
