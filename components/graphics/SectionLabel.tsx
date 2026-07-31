import { cn } from "@/lib/utils";

type Props = {
  children: React.ReactNode;
  className?: string;
  tone?: "pink" | "brown" | "cream";
};

const TONES = {
  pink: "text-pink-deep before:bg-pink",
  brown: "text-brown before:bg-cappuccino",
  cream: "text-offwhite/90 before:bg-offwhite/70",
} as const;

/** Rótulo de seção com filete — assinatura editorial da página. */
export default function SectionLabel({ children, className, tone = "pink" }: Props) {
  return (
    <span
      className={cn(
        "eyebrow inline-flex items-center gap-3 before:h-px before:w-10 before:content-['']",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
