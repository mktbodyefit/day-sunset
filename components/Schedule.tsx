"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { schedule, scheduleNote, scheduleValidated } from "@/content/schedule";
import AnimatedHeading from "@/components/animations/AnimatedHeading";
import SectionLabel from "@/components/graphics/SectionLabel";
import SunRays from "@/components/graphics/SunRays";
import OrganicWave from "@/components/graphics/OrganicWave";

export default function Schedule({ embedded = false }: { embedded?: boolean }) {
  const root = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const items = el.querySelectorAll<HTMLElement>("[data-step]");
    const line = el.querySelector<HTMLElement>("[data-timeline]");

    if (prefersReducedMotion()) {
      gsap.set(items, { autoAlpha: 1, y: 0 });
      if (line) gsap.set(line, { scaleX: 1, scaleY: 1 });
      return;
    }

    const ctx = gsap.context(() => {
      const isDesktop = window.matchMedia("(min-width: 1024px)").matches;

      if (line) {
        gsap.fromTo(
          line,
          isDesktop ? { scaleX: 0 } : { scaleY: 0 },
          {
            ...(isDesktop ? { scaleX: 1 } : { scaleY: 1 }),
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top 68%",
              end: "bottom 72%",
              scrub: 0.6,
            },
          },
        );
      }

      gsap.fromTo(
        items,
        { y: 46, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 1,
          ease: "power4.out",
          stagger: 0.14,
          scrollTrigger: { trigger: el, start: "top 66%", once: true },
        },
      );
    }, root);

    return () => {
      ctx.revert();
      ScrollTrigger.refresh();
    };
  }, []);

  const timeline = (
    <>
      <div className="relative mt-2 lg:mt-4">
        <span
          aria-hidden="true"
          className="absolute top-2 bottom-2 left-[0.4375rem] w-px bg-cappuccino/25 lg:hidden"
        />
        <span
          data-timeline
          aria-hidden="true"
          className="absolute top-2 bottom-2 left-[0.4375rem] w-px origin-top bg-pink lg:hidden"
        />
        <span
          aria-hidden="true"
          className="absolute top-[0.4375rem] right-0 left-0 hidden h-px bg-cappuccino/25 lg:block"
        />
        <span
          data-timeline
          aria-hidden="true"
          className="absolute top-[0.4375rem] right-0 left-0 hidden h-px origin-left bg-pink lg:block"
        />

        <ol className="grid gap-9 lg:grid-cols-5 lg:gap-6">
          {schedule.map((item, i) => (
            <li
              key={item.title}
              data-step
              className="relative pl-9 lg:pt-12 lg:pl-0"
            >
              <span
                aria-hidden="true"
                className="absolute top-1 left-0 flex h-[0.875rem] w-[0.875rem] items-center justify-center rounded-full bg-cream ring-1 ring-pink lg:top-0 lg:left-0"
              >
                <span className="h-[0.375rem] w-[0.375rem] rounded-full bg-pink" />
              </span>

              {scheduleValidated ? (
                <span className="eyebrow text-pink-deep">{item.time}</span>
              ) : (
                <span className="eyebrow text-cappuccino">
                  {String(i + 1).padStart(2, "0")}
                </span>
              )}

              <h3 className="mt-3 font-display text-[1.5rem] leading-tight text-ink lg:text-[1.625rem]">
                {item.title}
              </h3>
              <p className="mt-2.5 max-w-[34ch] text-[0.9375rem] leading-relaxed text-muted">
                {item.description}
              </p>
            </li>
          ))}
        </ol>
      </div>

      <p className="mt-10 text-xs tracking-[0.16em] text-cappuccino uppercase">
        {scheduleNote}
      </p>
    </>
  );

  if (embedded) {
    return (
      <div ref={root} className="relative">
        {timeline}
      </div>
    );
  }

  return (
    <section
      id="programacao"
      className="relative scroll-mt-24 overflow-hidden bg-cream py-24 md:py-32 lg:py-40"
    >
      <div ref={root}>
        <SunRays
          variant="half"
          rays={19}
          color="#f2c4d3"
          className="absolute -top-10 left-1/2 h-64 w-64 -translate-x-1/2 opacity-70"
        />

        <div className="shell relative">
          <div className="max-w-3xl">
            <SectionLabel>A tarde, momento a momento</SectionLabel>
            <AnimatedHeading
              lines={["O que vai", "acontecer"]}
              className="mt-7 text-[clamp(2.5rem,7vw,5rem)] text-ink"
              accentClassName="text-pink-deep italic"
            />
          </div>

          <div className="mt-16 lg:mt-24">{timeline}</div>
        </div>

        <OrganicWave className="mt-20 h-20 md:h-28" opacity={0.5} flip />
      </div>
    </section>
  );
}
