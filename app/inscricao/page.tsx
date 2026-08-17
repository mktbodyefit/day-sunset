import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { eventData } from "@/content/event";
import { preSaleCta } from "@/content/ticket";
import { hasExternalCheckout, primaryCta } from "@/lib/cta";
import { hasPixKey } from "@/lib/asaas";
import CheckoutClient from "@/components/checkout/CheckoutClient";
import PreSalePrice from "@/components/PreSalePrice";
import MagneticButton from "@/components/animations/MagneticButton";
import WhatsAppFloat from "@/components/WhatsAppFloat";
import Footer from "@/components/Footer";
import OrganicWave from "@/components/graphics/OrganicWave";
import SunRays from "@/components/graphics/SunRays";
import MetaPixelAddToCart from "@/components/MetaPixelAddToCart";

export const metadata: Metadata = {
  title: `Garanta sua vaga | ${eventData.name}`,
  description: preSaleCta.description,
  alternates: { canonical: "/inscricao" },
  openGraph: {
    title: `Garanta sua vaga | ${eventData.name}`,
    description: preSaleCta.description,
    url: `${eventData.siteUrl}/inscricao`,
  },
  robots: { index: true, follow: true },
};

// A disponibilidade do PIX depende da conta no Asaas, que pode mudar sem
// deploy. Renderizar sob demanda evita servir uma página em cache dizendo
// que o PIX existe quando ele não existe (ou o contrário).
export const dynamic = "force-dynamic";

/**
 * Página de conversão — checkout transparente.
 * Acessada pelo CTA "Garantir minha vaga" da página de benefícios.
 */
export default async function InscricaoPage() {
  const showExternal = hasExternalCheckout();
  const cta = primaryCta();

  // Sem chave PIX na conta, o QR Code vem vazio: melhor não oferecer.
  const pixAvailable = showExternal ? false : await hasPixKey();

  return (
    <>
      <MetaPixelAddToCart />
      <header className="bg-offwhite">
        <div className="shell flex items-center justify-between py-6">
          <Link href="/" aria-label={`${eventData.name} — início`}>
            <Image
              src="/logos/logo-rosa.png"
              alt={eventData.name}
              width={1200}
              height={634}
              priority
              className="h-10 w-auto md:h-12"
            />
          </Link>
          <Link
            href={preSaleCta.href}
            className="inline-flex items-center gap-2 text-[0.8125rem] text-muted transition-colors hover:text-pink-deep"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Voltar
          </Link>
        </div>
        <OrganicWave className="h-12 md:h-16" opacity={0.5} />
      </header>

      <main
        id="conteudo"
        className="relative overflow-hidden bg-cream py-14 md:py-20 lg:py-24"
      >
        <SunRays
          variant="half"
          rays={22}
          color="#d1698c"
          className="absolute -top-20 right-[-10%] h-72 w-72 opacity-20"
        />

        <div
          className={`shell relative ${showExternal ? "max-w-2xl" : "max-w-5xl"}`}
        >
          <p className="text-[0.625rem] tracking-[0.28em] text-cappuccino uppercase">
            Pré-venda · {eventData.date} · {eventData.city}
          </p>

          <div className="mt-8 rounded-[1.75rem] bg-shell p-5 shadow-[0_40px_90px_-50px_rgba(0,0,0,0.35)] sm:rounded-[2rem] sm:p-7 md:p-10">
            {showExternal ? (
              <div className="py-6 text-center">
                <h1 className="font-display text-[2rem] text-ink md:text-[2.5rem]">
                  {preSaleCta.label}
                </h1>
                <p className="mx-auto mt-3 max-w-[42ch] text-[0.9375rem] leading-relaxed text-muted">
                  {preSaleCta.description}
                </p>
                {eventData.ticketPrice && (
                  <PreSalePrice size="lg" className="mt-5" />
                )}
                <div className="mt-8 flex justify-center">
                  <MagneticButton
                    href={cta.href}
                    target={cta.target}
                    variant="primary"
                    className="w-full sm:w-auto"
                  >
                    {cta.label}
                  </MagneticButton>
                </div>
              </div>
            ) : (
              <CheckoutClient pixAvailable={pixAvailable} />
            )}
          </div>
        </div>
      </main>

      <Footer />
      <WhatsAppFloat />
    </>
  );
}
