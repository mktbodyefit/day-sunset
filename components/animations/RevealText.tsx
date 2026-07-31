"use client";

import { useEffect, useRef, createElement, Fragment } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

type Props = {
  text: string;
  className?: string;
  as?: "p" | "h2" | "h3" | "span" | "div";
  delay?: number;
  stagger?: number;
  /** Dispara pelo scroll (padrão) ou imediatamente ao montar. */
  trigger?: "scroll" | "mount";
};

/**
 * Revela o texto palavra a palavra, cada uma subindo por trás da própria
 * máscara. O texto continua sendo lido normalmente por leitores de tela.
 */
export default function RevealText({
  text,
  className,
  as = "p",
  delay = 0,
  stagger = 0.045,
  trigger = "scroll",
}: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const words = el.querySelectorAll<HTMLElement>(".reveal-word");

    if (prefersReducedMotion()) {
      gsap.set(words, { yPercent: 0, opacity: 1 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        words,
        { yPercent: 115, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 1.1,
          delay,
          ease: "power4.out",
          stagger,
          ...(trigger === "scroll"
            ? { scrollTrigger: { trigger: el, start: "top 85%", once: true } }
            : {}),
        },
      );
    }, ref);

    return () => {
      ctx.revert();
      ScrollTrigger.refresh();
    };
  }, [delay, stagger, trigger, text]);

  const words = text.split(" ");

  return createElement(
    as,
    { ref, className: cn(className) },
    words.map((word, i) => (
      <Fragment key={`${word}-${i}`}>
        <span className="reveal-line">
          <span className="reveal-word">{word}</span>
        </span>
        {i < words.length - 1 ? " " : null}
      </Fragment>
    )),
  );
}
