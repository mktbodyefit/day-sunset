import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { eventData } from "@/content/event";
import OrganicWave from "@/components/graphics/OrganicWave";
import Footer from "@/components/Footer";

type Section = { heading: string; body: string[] };

/** Layout compartilhado das páginas legais, dentro da identidade da marca. */
export default function LegalPage({
  title,
  updatedAt,
  sections,
}: {
  title: string;
  updatedAt: string;
  sections: Section[];
}) {
  return (
    <>
      <header className="bg-offwhite">
        <div className="shell flex items-center justify-between py-6">
          <Link href="/" aria-label={`${eventData.name} — início`}>
            <Image
              src="/logos/logo-rosa.png"
              alt={eventData.name}
              width={1200}
              height={634}
              className="h-10 w-auto md:h-12"
            />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-[0.8125rem] text-muted transition-colors hover:text-pink-deep"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Voltar
          </Link>
        </div>
        <OrganicWave className="h-12 md:h-16" opacity={0.5} />
      </header>

      <main className="bg-cream py-16 md:py-24">
        <article className="shell max-w-3xl">
          <h1 className="display text-[clamp(2.25rem,6vw,3.5rem)] text-ink">
            {title}
          </h1>
          <p className="mt-3 text-[0.8125rem] tracking-[0.16em] text-cappuccino uppercase">
            {updatedAt}
          </p>

          <div className="mt-12 space-y-10">
            {sections.map((section) => (
              <section key={section.heading}>
                <h2 className="font-display text-[1.5rem] text-brown md:text-[1.75rem]">
                  {section.heading}
                </h2>
                <div className="mt-3 space-y-3">
                  {section.body.map((paragraph, i) => (
                    <p
                      key={i}
                      className="text-[0.9375rem] leading-[1.8] text-muted"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </article>
      </main>

      <Footer />
    </>
  );
}
