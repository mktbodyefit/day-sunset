"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/**
 * Registro único do ScrollTrigger — só acontece no cliente.
 * Importar `gsap` e `ScrollTrigger` sempre a partir deste módulo.
 */
let registered = false;

if (typeof window !== "undefined" && !registered) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "power3.out", duration: 1 });
  registered = true;
}

/** Usuária pediu redução de movimento no sistema operacional? */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Easings usados na página, centralizados para manter o mesmo ritmo. */
export const ease = {
  soft: "power3.out",
  deep: "power4.out",
  expo: "expo.out",
  inOut: "power2.inOut",
} as const;

export { gsap, ScrollTrigger };
