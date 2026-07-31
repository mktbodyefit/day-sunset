"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { eventData } from "@/content/event";
import { primaryCta } from "@/lib/cta";
import { cn } from "@/lib/utils";
import MagneticButton from "@/components/animations/MagneticButton";
import SunRays from "@/components/graphics/SunRays";

const NAV = [
  { label: "Experiência", href: "#experiencia" },
  { label: "Programação", href: "#programacao" },
  { label: "Local", href: "#local" },
  { label: "Participar", href: "#inscricao" },
  { label: "Ingresso", href: "#resgate" },
  { label: "Dúvidas", href: "#duvidas" },
];

export default function Header() {
  const headerRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const cta = primaryCta();

  /* Header ganha fundo e encolhe depois do hero */
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        setScrolled(window.scrollY > 90);
        frame = 0;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  /* Menu fullscreen mobile */
  useEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const items = el.querySelectorAll<HTMLElement>("[data-menu-item]");

    if (prefersReducedMotion()) {
      gsap.set(el, { autoAlpha: open ? 1 : 0, display: open ? "flex" : "none" });
      gsap.set(items, { autoAlpha: 1, y: 0 });
      return;
    }

    const tl = gsap.timeline();
    if (open) {
      tl.set(el, { display: "flex" })
        .fromTo(
          el,
          { clipPath: "inset(0% 0% 100% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 0.75, ease: "expo.out" },
        )
        .fromTo(
          items,
          { y: 34, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.75, stagger: 0.07, ease: "power3.out" },
          "-=0.42",
        );
    } else {
      tl.to(items, { y: 18, autoAlpha: 0, duration: 0.25, ease: "power2.in" }).to(
        el,
        {
          clipPath: "inset(0% 0% 100% 0%)",
          duration: 0.5,
          ease: "expo.inOut",
          onComplete: () => gsap.set(el, { display: "none" }),
        },
        "-=0.1",
      );
    }
    return () => {
      tl.kill();
    };
  }, [open]);

  /* Trava o scroll, ESC, foco inicial e trap de Tab */
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";

    if (open) {
      closeButtonRef.current?.focus();
    } else if (document.activeElement === closeButtonRef.current) {
      menuButtonRef.current?.focus();
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (!open || e.key !== "Tab") return;

      const dialog = menuRef.current;
      if (!dialog) return;
      const focusable = dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <header
        ref={headerRef}
        className={cn(
          "fixed inset-x-0 top-0 z-50 pt-safe transition-all duration-500",
          scrolled
            ? "bg-cream/82 shadow-[0_1px_0_rgba(183,157,135,0.22)] backdrop-blur-xl"
            : "bg-transparent",
        )}
      >
        <div
          className={cn(
            "shell flex items-center justify-between transition-all duration-500",
            scrolled ? "py-3" : "py-5 md:py-7",
          )}
        >
          <a
            href="#topo"
            className="relative block shrink-0 transition-all duration-500"
            aria-label={`${eventData.name} — início`}
          >
            <Image
              src="/logos/logo-rosa.png"
              alt={eventData.name}
              width={1200}
              height={634}
              priority
              className={cn(
                "w-auto transition-all duration-500",
                scrolled ? "h-9 md:h-11" : "h-11 md:h-14",
              )}
            />
          </a>

          <nav
            className="hidden items-center gap-9 lg:flex"
            aria-label="Navegação principal"
          >
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={cn(
                  "relative py-1 text-[0.8125rem] font-medium tracking-[0.02em] transition-colors duration-300",
                  "after:absolute after:bottom-0 after:left-0 after:h-px after:w-0 after:transition-all after:duration-500 hover:after:w-full",
                  scrolled
                    ? "text-ink/75 hover:text-pink-deep after:bg-pink-deep"
                    : "text-offwhite/90 hover:text-white after:bg-offwhite",
                )}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <MagneticButton
              href={cta.href}
              target={cta.target}
              variant={scrolled ? "primary" : "outline-light"}
              className="hidden px-6 py-3 text-[0.6875rem] sm:inline-flex"
              icon={false}
            >
              {cta.label}
            </MagneticButton>

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setOpen(true)}
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-full border transition-colors duration-500 lg:hidden",
                scrolled
                  ? "border-brown/25 text-ink"
                  : "border-offwhite/40 text-offwhite",
              )}
              aria-label="Abrir menu"
              aria-expanded={open}
              aria-controls="menu-mobile"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Menu fullscreen */}
      <div
        id="menu-mobile"
        ref={menuRef}
        className="fixed inset-0 z-60 hidden min-h-0 flex-col overflow-y-auto overscroll-contain bg-offwhite lg:hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Menu de navegação"
        style={{ display: "none" }}
      >
        <SunRays
          variant="half"
          className="absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 text-pink-soft/60"
        />

        <div className="pt-safe shell sticky top-0 z-10 flex shrink-0 items-center justify-between bg-offwhite/92 py-4 backdrop-blur-md">
          <Image
            src="/logos/logo-rosa.png"
            alt={eventData.name}
            width={1200}
            height={634}
            className="h-10 w-auto"
          />
          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => setOpen(false)}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-brown/25 text-ink"
            aria-label="Fechar menu"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav
          className="shell flex min-h-0 flex-1 flex-col justify-center gap-0.5 py-4"
          aria-label="Navegação mobile"
        >
          {NAV.map((item, i) => (
            <a
              key={item.href}
              href={item.href}
              data-menu-item
              onClick={() => setOpen(false)}
              className="display flex min-h-11 items-baseline gap-3 border-b border-brown/12 py-3.5 text-[clamp(1.85rem,9vw,3.25rem)] text-ink transition-colors duration-300 hover:text-pink-deep sm:gap-4 sm:py-5"
            >
              <span className="eyebrow text-cappuccino">
                {String(i + 1).padStart(2, "0")}
              </span>
              {item.label}
            </a>
          ))}
        </nav>

        <div className="pb-safe shell flex shrink-0 flex-col gap-4 py-6" data-menu-item>
          <MagneticButton
            href={cta.href}
            target={cta.target}
            variant="primary"
            className="w-full"
            onClick={() => setOpen(false)}
          >
            {cta.label}
          </MagneticButton>
          <p className="text-center text-xs tracking-[0.22em] text-muted uppercase">
            {eventData.date} · {eventData.time} · {eventData.city}
          </p>
        </div>
      </div>
    </>
  );
}
