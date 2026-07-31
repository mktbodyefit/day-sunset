import Image from "next/image";
import { partners, partnersTitle } from "@/content/partners";

/**
 * Marcas parceiras. Enquanto a lista em content/partners.ts estiver
 * vazia, a seção não é renderizada — nada de espaço vazio na página.
 */
export default function Partners() {
  if (partners.length === 0) return null;

  return (
    <section className="bg-sand py-20 md:py-24" aria-label="Marcas parceiras">
      <div className="shell">
        <p className="eyebrow text-center text-cappuccino">{partnersTitle}</p>
        <ul className="mt-12 flex flex-wrap items-center justify-center gap-x-14 gap-y-10">
          {partners.map((partner) => (
            <li key={partner.name}>
              {partner.url ? (
                <a
                  href={partner.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block transition-opacity duration-300 hover:opacity-70"
                >
                  <PartnerLogo partner={partner} />
                </a>
              ) : (
                <PartnerLogo partner={partner} />
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function PartnerLogo({ partner }: { partner: (typeof partners)[number] }) {
  return (
    <Image
      src={partner.logo}
      alt={partner.name}
      width={220}
      height={90}
      className="h-10 w-auto object-contain opacity-75 md:h-12"
    />
  );
}
