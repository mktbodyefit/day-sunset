"use client";

import { cn } from "@/lib/utils";

type Props = {
  className?: string;
  /** Espelha a onda verticalmente. */
  flip?: boolean;
  /** Quantidade de linhas do feixe. */
  lines?: number;
  opacity?: number;
};

const PALETTE = ["#b79d87", "#e588a0", "#d9c5b2", "#e588a0", "#b79d87", "#f2c4d3"];

/**
 * Feixe de linhas onduladas — divisor gráfico da identidade.
 * Alterna tons cappuccino, rosa e areia, como no manual.
 */
export default function OrganicWave({
  className,
  flip = false,
  lines = 6,
  opacity = 0.75,
}: Props) {
  return (
    <svg
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      className={cn("w-full", flip && "-scale-y-100", className)}
      style={{ opacity }}
      aria-hidden="true"
      focusable="false"
    >
      {Array.from({ length: lines }, (_, i) => {
        const y = 34 + i * 9;
        const amp = 20 - i * 0.8;
        return (
          <path
            key={i}
            d={`M0 ${y} C 180 ${y - amp}, 300 ${y + amp}, 480 ${y} S 780 ${y + amp}, 960 ${y} S 1260 ${y - amp}, 1440 ${y}`}
            stroke={PALETTE[i % PALETTE.length]}
            strokeWidth={i % 2 === 0 ? 1.1 : 0.8}
            fill="none"
          />
        );
      })}
    </svg>
  );
}
