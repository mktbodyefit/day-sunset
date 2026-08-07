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
  const installments = eventData.ticketInstallments;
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
    <div className={cn(className)}>
      <p className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1 font-display">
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
      {installments && (
        <p
          className={cn(
            "mx-auto mt-2 max-w-[34ch] text-center font-sans text-[0.8125rem] leading-relaxed tracking-[0.01em]",
            tone === "light" ? "text-offwhite/60" : "text-muted",
          )}
        >
          {installments}
        </p>
      )}
    </div>
  );
}
