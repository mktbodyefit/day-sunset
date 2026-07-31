"use client";

import { useEffect, useMemo, useRef } from "react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

type Props = {
  /** "half" reproduz o sol nascente do logotipo; "full" o sol radial da identidade. */
  variant?: "half" | "full";
  rays?: number;
  className?: string;
  color?: string;
  /** Anima os raios crescendo a partir do centro. */
  animate?: boolean;
  delay?: number;
};

/** Evita mismatch de hidratação por diferença de float SSR vs cliente. */
function coord(n: number) {
  return Number(n.toFixed(4));
}

/**
 * Sol raiado — elemento gráfico oficial da identidade Body&Fit Day Sunset.
 * Desenhado em SVG para escalar sem peso de imagem.
 */
export default function SunRays({
  variant = "half",
  rays = 21,
  className,
  color = "currentColor",
  animate = false,
  delay = 0,
}: Props) {
  const ref = useRef<SVGSVGElement>(null);

  const items = useMemo(() => {
    const total = variant === "half" ? rays : rays * 2;
    const spread = variant === "half" ? 180 : 360;
    const startAngle = variant === "half" ? -90 : 0;

    return Array.from({ length: total }, (_, i) => {
      const angle =
        startAngle + (spread / (variant === "half" ? total - 1 : total)) * i;
      const rad = (angle * Math.PI) / 180;
      const long = i % 2 === 0 ? 42 : 33;
      const inner = 13;
      return {
        x1: coord(50 + Math.sin(rad) * inner),
        y1: coord(50 - Math.cos(rad) * inner),
        x2: coord(50 + Math.sin(rad) * (inner + long)),
        y2: coord(50 - Math.cos(rad) * (inner + long)),
        key: i,
      };
    });
  }, [variant, rays]);

  useEffect(() => {
    if (!animate || !ref.current) return;
    const lines = ref.current.querySelectorAll("line");
    if (prefersReducedMotion()) {
      gsap.set(lines, { scaleY: 1, opacity: 1 });
      return;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        lines,
        { scaleY: 0, opacity: 0, transformOrigin: "50% 100%" },
        {
          scaleY: 1,
          opacity: 1,
          duration: 1.4,
          delay,
          ease: "expo.out",
          stagger: { each: 0.035, from: "center" },
        },
      );
    }, ref);
    return () => ctx.revert();
  }, [animate, delay]);

  return (
    <svg
      ref={ref}
      viewBox="0 0 100 100"
      className={cn("pointer-events-none select-none", className)}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {items.map((r) => (
        <line
          key={r.key}
          x1={r.x1}
          y1={r.y1}
          x2={r.x2}
          y2={r.y2}
          stroke={color}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}
