import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Manrope } from "next/font/google";
import { eventData } from "@/content/event";
import "./globals.css";

/**
 * A identidade usa Fleur Regular nos títulos. Como a fonte é licenciada e
 * não acompanha os arquivos do projeto, usamos Bodoni Moda — serifada
 * editorial de alto contraste — como equivalente visual.
 *
 * PARA APLICAR A FLEUR: coloque os arquivos em /public/fonts e troque este
 * bloco por next/font/local (instruções no README).
 */
const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-bodoni",
  weight: ["400", "500"],
  style: ["normal", "italic"],
});

const manrope = Manrope({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-manrope",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(eventData.siteUrl),
  title: eventData.seoTitle,
  description: eventData.seoDescription,
  keywords: [
    "Body&Fit Day Sunset",
    "evento feminino Brasília",
    "wellness",
    "moda fitness",
    "experiência à beira do lago",
    "bem-estar",
  ],
  authors: [{ name: "Body&Fit" }],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: eventData.siteUrl,
    siteName: eventData.name,
    title: eventData.seoTitle,
    description: eventData.seoDescription,
    images: [
      {
        url: "/og.jpg",
        width: 1200,
        height: 630,
        alt: `${eventData.name} — ${eventData.date}, ${eventData.city}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: eventData.seoTitle,
    description: eventData.seoDescription,
    images: ["/og.jpg"],
  },
  robots: { index: true, follow: true },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Body&Fit Day Sunset",
  },
  formatDetection: {
    telephone: false,
  },
  other: {
    "mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5e8db" },
    { media: "(prefers-color-scheme: dark)", color: "#f5e8db" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  /* Dados estruturados — só informam o que já está confirmado. */
  const eventSchema = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: eventData.name,
    description: eventData.description,
    startDate: eventData.startISO,
    endDate: eventData.endISO,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    image: [`${eventData.siteUrl}/og.jpg`],
    location: {
      "@type": "Place",
      name: eventData.venueName || eventData.venueShort,
      address: {
        "@type": "PostalAddress",
        ...(eventData.address ? { streetAddress: eventData.address } : {}),
        addressLocality: eventData.city,
        addressRegion: eventData.state,
        addressCountry: "BR",
      },
    },
    organizer: {
      "@type": "Organization",
      name: "Body&Fit",
      url: eventData.instagramUrl,
    },
    ...(eventData.ticketUrl || eventData.ticketPrice
      ? {
          offers: {
            "@type": "Offer",
            ...(eventData.ticketUrl ? { url: eventData.ticketUrl } : {}),
            ...(eventData.ticketPrice
              ? {
                  price: eventData.ticketPrice.replace(/[^\d,.]/g, "").replace(",", "."),
                  priceCurrency: "BRL",
                }
              : {}),
            availability: "https://schema.org/InStock",
          },
        }
      : {}),
  };

  return (
    <html lang="pt-BR" className={`${bodoni.variable} ${manrope.variable}`}>
      <body className="antialiased">
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-100 focus:rounded-full focus:bg-pink focus:px-5 focus:py-3 focus:text-sm focus:text-shell"
        >
          Pular para o conteúdo
        </a>
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(eventSchema) }}
        />
      </body>
    </html>
  );
}
