"use client";

import { useEffect, useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

type Props = {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?: "primary" | "secondary" | "light" | "outline-light";
  className?: string;
  icon?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  target?: string;
};

const VARIANTS = {
  primary:
    "bg-pink text-shell hover:bg-pink-deep shadow-[0_10px_30px_-12px_rgba(209,105,140,0.65)]",
  secondary:
    "border border-brown/30 text-ink hover:border-brown/60 hover:bg-brown/5",
  light: "bg-offwhite text-ink hover:bg-white",
  "outline-light":
    "border border-offwhite/45 text-offwhite hover:bg-offwhite/12 hover:border-offwhite/80",
} as const;

/**
 * Botão com atração magnética discreta no desktop.
 * Em telas de toque e com redução de movimento ativa, é um botão comum.
 */
export default function MagneticButton({
  children,
  href,
  onClick,
  type = "button",
  variant = "primary",
  className,
  icon = true,
  disabled = false,
  ariaLabel,
  target,
}: Props) {
  const ref = useRef<HTMLElement | null>(null);
  const setRef = (node: HTMLElement | null) => {
    ref.current = node;
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!finePointer || prefersReducedMotion()) return;

    const label = el.querySelector<HTMLElement>("[data-magnetic-label]");
    const moveX = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3.out" });
    const moveY = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3.out" });
    const labelX = label
      ? gsap.quickTo(label, "x", { duration: 0.6, ease: "power3.out" })
      : null;

    const onMove = (event: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const relX = event.clientX - rect.left - rect.width / 2;
      const relY = event.clientY - rect.top - rect.height / 2;
      moveX(relX * 0.28);
      moveY(relY * 0.34);
      labelX?.(relX * 0.08);
    };

    const onLeave = () => {
      moveX(0);
      moveY(0);
      labelX?.(0);
    };

    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    return () => {
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
      gsap.killTweensOf(el);
      if (label) gsap.killTweensOf(label);
    };
  }, []);

  const classes = cn(
    "group relative inline-flex items-center justify-center gap-2.5 rounded-full px-7 py-4",
    "font-sans text-[0.8125rem] font-semibold tracking-[0.14em] uppercase",
    "transition-colors duration-500 will-change-transform",
    disabled && "pointer-events-none opacity-50",
    VARIANTS[variant],
    className,
  );

  const content = (
    <>
      <span data-magnetic-label className="inline-flex items-center gap-2.5">
        {children}
        {icon && (
          <ArrowUpRight
            className="h-4 w-4 transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        )}
      </span>
    </>
  );

  if (href) {
    return (
      <a
        ref={setRef}
        href={href}
        onClick={onClick}
        className={classes}
        aria-label={ariaLabel}
        target={target}
        rel={target === "_blank" ? "noopener noreferrer" : undefined}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      ref={setRef}
      type={type}
      onClick={onClick}
      className={classes}
      aria-label={ariaLabel}
      disabled={disabled}
    >
      {content}
    </button>
  );
}
