import Image from "next/image";
import { MessageCircle } from "lucide-react";
import { eventData } from "@/content/event";
import { whatsappCta } from "@/lib/cta";
import OrganicWave from "@/components/graphics/OrganicWave";
import InstagramIcon from "@/components/graphics/InstagramIcon";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden bg-cappuccino text-offwhite">
      <OrganicWave
        className="absolute inset-x-0 top-0 h-16 md:h-24"
        opacity={0.35}
      />

      <div className="shell relative pt-24 pb-[max(3rem,env(safe-area-inset-bottom))] md:pt-32">
        <div className="grid gap-14 md:grid-cols-12">
          <div className="md:col-span-5">
            <Image
              src="/logos/logo-creme.png"
              alt={eventData.name}
              width={1200}
              height={634}
              className="h-16 w-auto md:h-20"
            />
            <p className="mt-7 max-w-[30ch] font-display text-2xl text-offwhite/95 italic md:text-[1.75rem]">
              {eventData.tagline}
            </p>
          </div>

          <div className="md:col-span-3">
            <p className="eyebrow text-offwhite/60">A experiência</p>
            <ul className="mt-5 space-y-2.5 text-[0.9375rem]">
              <li>{eventData.date}</li>
              <li>{eventData.time}</li>
              <li>
                {eventData.venueName || eventData.venueShort} · {eventData.city}
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="eyebrow text-offwhite/60">Contato</p>
            <ul className="mt-5 space-y-3 text-[0.9375rem]">
              <li>
                <a
                  href={eventData.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 transition-opacity duration-300 hover:opacity-75"
                >
                  <InstagramIcon className="h-4 w-4" />
                  {eventData.instagramHandle}
                </a>
              </li>
              {eventData.whatsappUrl && (
                <li>
                  <a
                    href={whatsappCta()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2.5 transition-opacity duration-300 hover:opacity-75"
                  >
                    <MessageCircle
                      className="h-4 w-4"
                      aria-hidden="true"
                      strokeWidth={1.7}
                    />
                    {eventData.whatsappLabel || "WhatsApp"}
                  </a>
                </li>
              )}
              {eventData.email && (
                <li>
                  <a
                    href={`mailto:${eventData.email}`}
                    className="transition-opacity duration-300 hover:opacity-75"
                  >
                    {eventData.email}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-5 border-t border-offwhite/20 pt-7 text-[0.8125rem] text-offwhite/75 md:flex-row md:items-center md:justify-between">
          <p>
            © {year} Body&amp;Fit. Todos os direitos reservados.
          </p>
          <nav className="flex flex-wrap gap-x-7 gap-y-2" aria-label="Links legais">
            <a href="/privacidade" className="transition-opacity hover:opacity-70">
              Política de privacidade
            </a>
            <a href="/termos" className="transition-opacity hover:opacity-70">
              Termos de uso
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
