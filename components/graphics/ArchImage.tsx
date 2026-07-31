"use client";

import { cn } from "@/lib/utils";
import ParallaxImage from "@/components/animations/ParallaxImage";

type Props = {
  src: string;
  alt: string;
  className?: string;
  /** Forma da máscara — todas vêm da linguagem gráfica da identidade. */
  shape?: "arch" | "oval" | "leaf";
  /** Moldura de linhas finas atrás da imagem, como no material oficial. */
  frame?: boolean;
  strength?: number;
  sizes?: string;
  priority?: boolean;
  /** Enquadramento da foto dentro da máscara (classes utilitárias). */
  imageClassName?: string;
};

const SHAPES = {
  arch: "mask-arch",
  oval: "mask-oval",
  leaf: "mask-leaf",
} as const;

/** Imagem em arco, oval ou folha — recorte editorial da marca. */
export default function ArchImage({
  src,
  alt,
  className,
  shape = "arch",
  frame = false,
  strength = 10,
  sizes = "(max-width: 768px) 90vw, 42vw",
  priority = false,
  imageClassName,
}: Props) {
  return (
    <div className={cn("relative", className)}>
      {frame && (
        <>
          <span
            aria-hidden="true"
            className={cn(
              "absolute -inset-3 border border-cappuccino/35 md:-inset-5",
              SHAPES[shape],
            )}
          />
          <span
            aria-hidden="true"
            className={cn(
              "absolute -inset-6 border border-cappuccino/20 md:-inset-10",
              SHAPES[shape],
            )}
          />
        </>
      )}
      <ParallaxImage
        src={src}
        alt={alt}
        className={cn("h-full w-full", SHAPES[shape])}
        strength={strength}
        sizes={sizes}
        priority={priority}
        imageClassName={imageClassName}
      />
    </div>
  );
}
