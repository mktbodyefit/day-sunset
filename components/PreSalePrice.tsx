import { eventData } from "@/content/event";
import { cn } from "@/lib/utils";

type Props = {
  className?: string;
  size?: "sm" | "md" | "lg";
  tone?: "ink" | "light";
};

/**
 * Preço de pré-venda: valor cheio riscado + valor promocional.
 */
export default function PreSalePrice({
  className,
  size = "md",
  tone = "ink",
}: Props) {
  const original = eventData.ticketPriceOriginal;
  const price = eventData.ticketPrice;
  if (!price) return null;

  const sizes = {
    sm: {
      original: "text-[0.8125rem]",
      price: "text-[1.125rem]",
    },
    md: {
      original: "text-[1rem]",
      price: "text-[1.75rem]",
    },
    lg: {
      original: "text-[1.125rem]",
      price: "text-[2.25rem] md:text-[2.75rem]",
    },
  }[size];

  return (
    <p
      className={cn(
        "flex flex-wrap items-baseline gap-x-3 gap-y-1 font-display",
        className,
      )}
    >
      {original && (
        <span
          className={cn(
            "line-through decoration-[1.5px]",
            sizes.original,
            tone === "light" ? "text-offwhite/55" : "text-muted",
          )}
        >
          {original}
        </span>
      )}
      <span
        className={cn(
          sizes.price,
          tone === "light" ? "text-pink-soft" : "text-pink-deep",
        )}
      >
        {price}
      </span>
    </p>
  );
}
