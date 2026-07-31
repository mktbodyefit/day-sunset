"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

type Props = {
  variant?: "blob" | "leaf" | "glow";
  className?: string;
  color?: string;
  /** Intensidade do deslocamento durante o scroll (px). */
  drift?: number;
};

/**
 * Formas orgânicas da identidade (blob, folha de palmeira e brilho difuso).
 * Flutuam discretamente conforme o scroll — nunca competem com o conteúdo.
 */
export default function FloatingShape({
  variant = "blob",
  className,
  color = "#f2c4d3",
  drift = 60,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current || prefersReducedMotion()) return;
    const el = ref.current;
    const ctx = gsap.context(() => {
      gsap.to(el, {
        y: -drift,
        ease: "none",
        scrollTrigger: {
          trigger: el,
          start: "top bottom",
          end: "bottom top",
          scrub: 1.2,
        },
      });
    }, ref);
    return () => {
      ctx.revert();
      ScrollTrigger.refresh();
    };
  }, [drift]);

  return (
    <div
      ref={ref}
      className={cn("pointer-events-none absolute select-none", className)}
      aria-hidden="true"
    >
      {variant === "blob" && (
        <svg viewBox="0 0 200 160" className="h-full w-full" fill={color}>
          <path d="M39 47c14-25 47-33 72-22 21 9 26 30 47 36 24 7 42 26 38 47-4 22-31 34-57 39-31 6-67 6-89-11C22 116 12 84 18 62c4-14 13-24 21-15Z" />
        </svg>
      )}

      {variant === "leaf" && (
        <svg viewBox="0 0 120 220" className="h-full w-full" fill={color}>
          <path d="M60 0c22 38 34 78 34 118 0 42-13 79-34 102-21-23-34-60-34-102C26 78 38 38 60 0Zm0 32c-13 26-20 55-20 86 0 30 7 57 20 76 13-19 20-46 20-76 0-31-7-60-20-86Z" />
          <path d="M58 24h4v190h-4z" />
        </svg>
      )}

      {variant === "glow" && (
        <div
          className="h-full w-full rounded-full blur-3xl"
          style={{
            background: `radial-gradient(circle, ${color} 0%, transparent 68%)`,
          }}
        />
      )}
    </div>
  );
}
