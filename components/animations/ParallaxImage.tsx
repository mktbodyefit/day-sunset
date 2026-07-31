"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { cn } from "@/lib/utils";

type Props = {
  src: string;
  alt: string;
  className?: string;
  imageClassName?: string;
  /** Deslocamento total da imagem, em % da própria altura. */
  strength?: number;
  /** Revela a imagem por máscara ao entrar na viewport. */
  reveal?: boolean;
  sizes?: string;
  priority?: boolean;
  quality?: number;
};

/**
 * Imagem com parallax suave no scroll e revelação por máscara.
 * A imagem é renderizada maior que o contêiner para nunca abrir vão.
 */
export default function ParallaxImage({
  src,
  alt,
  className,
  imageClassName,
  strength = 12,
  reveal = true,
  sizes = "(max-width: 768px) 100vw, 50vw",
  priority = false,
  quality = 82,
}: Props) {
  const wrapper = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrapper.current;
    const img = inner.current;
    if (!el || !img) return;

    if (prefersReducedMotion()) {
      gsap.set(img, { yPercent: 0, scale: 1 });
      gsap.set(el, { clipPath: "inset(0% 0% 0% 0%)" });
      return;
    }

    const ctx = gsap.context(() => {
      if (reveal) {
        gsap.fromTo(
          el,
          { clipPath: "inset(14% 8% 14% 8% round 24px)" },
          {
            clipPath: "inset(0% 0% 0% 0% round 0px)",
            duration: 1.5,
            ease: "expo.out",
            scrollTrigger: { trigger: el, start: "top 88%", once: true },
          },
        );
      }

      gsap.fromTo(
        img,
        { yPercent: -strength / 2 },
        {
          yPercent: strength / 2,
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
          },
        },
      );
    }, wrapper);

    return () => {
      ctx.revert();
      ScrollTrigger.refresh();
    };
  }, [reveal, strength]);

  return (
    <div ref={wrapper} className={cn("relative overflow-hidden", className)}>
      <div ref={inner} className="absolute inset-[-8%] will-change-transform">
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          quality={quality}
          priority={priority}
          className={cn("object-cover", imageClassName)}
        />
      </div>
    </div>
  );
}
