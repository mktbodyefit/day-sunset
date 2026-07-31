"use client";

import { useEffect, useRef, createElement, Fragment } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

type Props = {
  /** Cada string é uma linha do título. */
  lines: string[];
  as?: "h1" | "h2" | "h3";
  className?: string;
  lineClassName?: string;
  /** Classe aplicada só na última linha — usada para destacar o remate do título. */
  accentClassName?: string;
  delay?: number;
  trigger?: "scroll" | "mount";
};

/**
 * Título editorial revelado linha a linha, com leve deslocamento lateral.
 * As linhas são explícitas, então a quebra é controlada em qualquer tela.
 */
export default function AnimatedHeading({
  lines,
  as = "h2",
  className,
  lineClassName,
  accentClassName,
  delay = 0,
  trigger = "scroll",
}: Props) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const targets = el.querySelectorAll<HTMLElement>(".reveal-word");

    if (prefersReducedMotion()) {
      gsap.set(targets, { yPercent: 0, opacity: 1, x: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        targets,
        { yPercent: 118, opacity: 0, x: 14 },
        {
          yPercent: 0,
          opacity: 1,
          x: 0,
          duration: 1.35,
          delay,
          ease: "expo.out",
          stagger: 0.12,
          ...(trigger === "scroll"
            ? { scrollTrigger: { trigger: el, start: "top 88%", once: true } }
            : {}),
        },
      );
    }, ref);

    return () => {
      ctx.revert();
      ScrollTrigger.refresh();
    };
  }, [delay, trigger, lines]);

  return createElement(
    as,
    { ref, className: cn("display", className) },
    lines.map((line, i) => (
      <Fragment key={`${line}-${i}`}>
        <span className="reveal-line block">
          <span
            className={cn(
              "reveal-word block",
              lineClassName,
              i === lines.length - 1 && accentClassName,
            )}
          >
            {line}
          </span>
        </span>
        {i < lines.length - 1 ? " " : null}
      </Fragment>
    )),
  );
}
