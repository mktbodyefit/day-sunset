"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { audienceHighlights, audienceIntro } from "@/content/audience";
import AnimatedHeading from "@/components/animations/AnimatedHeading";
import RevealText from "@/components/animations/RevealText";
import ArchImage from "@/components/graphics/ArchImage";
import SectionLabel from "@/components/graphics/SectionLabel";
import SunRays from "@/components/graphics/SunRays";

export default function Audience({ embedded = false }: { embedded?: boolean }) {
  const root = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const items = el.querySelectorAll<HTMLElement>("[data-audience]");

    if (prefersReducedMotion()) {
      gsap.set(items, { autoAlpha: 1, x: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        items,
        { x: -24, autoAlpha: 0 },
        {
          x: 0,
          autoAlpha: 1,
          duration: 0.95,
          ease: "power3.out",
          stagger: 0.1,
          scrollTrigger: { trigger: el, start: "top 70%", once: true },
        },
      );
    }, root);

    return () => {
      ctx.revert();
      ScrollTrigger.refresh();
    };
  }, []);

  const body = (
    <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
      <div className="order-2 lg:order-1 lg:col-span-6">
        {!embedded && (
          <>
            <SectionLabel>Para quem é</SectionLabel>
            <AnimatedHeading
              lines={["Para mulheres que fazem", "do movimento", "parte da vida"]}
              className="mt-7 text-[clamp(2.125rem,5.6vw,3.75rem)] text-ink"
              accentClassName="text-pink-deep italic"
            />
          </>
        )}

        <RevealText
          text={audienceIntro}
          className={
            embedded
              ? "max-w-[50ch] text-[1.0625rem] leading-[1.75] text-muted"
              : "mt-8 max-w-[50ch] text-[1.0625rem] leading-[1.75] text-muted"
          }
        />

        <ul className="mt-8 space-y-0 md:mt-10">
          {audienceHighlights.map((item) => (
            <li
              key={item.title}
              data-audience
              className="group border-t border-brown/12 py-5 last:border-b"
            >
              <div className="flex items-baseline gap-4">
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-pink transition-transform duration-500 group-hover:scale-150"
                />
                <div>
                  <h3 className="font-sans text-[1.0625rem] font-semibold text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-[0.9375rem] leading-relaxed text-muted">
                    {item.description}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative order-1 lg:order-2 lg:col-span-6">
        <ArchImage
          src="/images/publico-mulher.jpg"
          alt="Convidada em roupa fitness durante uma edição anterior do evento Body&Fit"
          shape="arch"
          frame
          sizes="(max-width: 1024px) 84vw, 42vw"
          imageClassName="object-[50%_22%]"
          className="mx-auto aspect-[4/5] w-[82%] lg:w-full"
        />
      </div>
    </div>
  );

  if (embedded) {
    return (
      <div ref={root} className="relative">
        {body}
      </div>
    );
  }

  return (
    <section
      id="para-quem-e"
      className="relative overflow-hidden bg-pink-mist py-24 md:py-32 lg:py-40"
    >
      <div ref={root}>
        <SunRays
          variant="full"
          rays={24}
          color="#e588a0"
          className="absolute -top-32 -left-32 h-96 w-96 opacity-20"
        />

        <div className="shell relative">{body}</div>
      </div>
    </section>
  );
}
