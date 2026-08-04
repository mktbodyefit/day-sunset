"use client";

import AnimatedHeading from "@/components/animations/AnimatedHeading";
import RevealText from "@/components/animations/RevealText";
import ArchImage from "@/components/graphics/ArchImage";
import SectionLabel from "@/components/graphics/SectionLabel";
import SunRays from "@/components/graphics/SunRays";
import FloatingShape from "@/components/graphics/FloatingShape";
import OrganicWave from "@/components/graphics/OrganicWave";
import { eventData } from "@/content/event";

export default function Manifesto() {
  return (
    <section
      id="manifesto"
      className="relative overflow-hidden bg-cream py-24 md:py-32 lg:py-40"
    >
      <FloatingShape
        variant="glow"
        color="#f2c4d3"
        drift={90}
        className="top-[-6rem] left-[-8rem] h-[26rem] w-[26rem] opacity-60"
      />
      <FloatingShape
        variant="leaf"
        color="#b79d87"
        drift={40}
        className="top-[14%] right-[3%] hidden h-40 w-24 rotate-12 opacity-25 lg:block"
      />

      <div className="shell relative grid items-center gap-14 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-6 lg:pr-6">
          <SectionLabel tone="brown">O convite</SectionLabel>

          <AnimatedHeading
            lines={["Mais do que", "um evento.", "Um encontro com o", "seu melhor momento."]}
            className="mt-7 text-[clamp(2.125rem,4.6vw,3.5rem)] text-ink"
            accentClassName="text-brown italic"
          />

          <div className="mt-9 max-w-[52ch] space-y-6 text-[1.0625rem] leading-[1.75] text-muted">
            <RevealText
              text="Em celebração ao aniversário da marca, o Body&Fit Day Sunset reúne bem-estar, experiências exclusivas e momentos inesquecíveis em um cenário único à beira do lago."
            />
            <RevealText
              text="Em uma casa à beira do lago, natureza, movimento e bem-estar se encontram em uma tarde pensada para gerar memórias, conexões e novas experiências."
              delay={0.1}
            />
          </div>

          <div className="mt-10 flex items-center gap-5">
            <SunRays
              variant="half"
              rays={13}
              color="#e588a0"
              className="h-14 w-14 shrink-0"
            />
            <p className="font-display text-xl text-brown italic md:text-2xl">
              {eventData.concept}
            </p>
          </div>
        </div>

        <div className="relative mx-auto max-w-sm lg:col-span-6 lg:mx-0 lg:max-w-none">
          <ArchImage
            src="/images/casa-fachada.jpg"
            alt="Fachada da casa em madeira, com varandas voltadas para o jardim"
            shape="arch"
            frame
            sizes="(max-width: 1024px) 82vw, 40vw"
            className="mx-auto aspect-[3/4] w-[86%] sm:w-[78%] lg:w-[86%]"
          />

          <div className="absolute -right-1 -bottom-4 w-[36%] sm:-bottom-6 sm:-left-2 sm:w-[42%] lg:-left-8 lg:w-[38%]">
            <ArchImage
              src="/images/piscina-lago.jpg"
              alt="Piscina da casa com vista para o lago"
              shape="oval"
              strength={16}
              sizes="(max-width: 1024px) 40vw, 18vw"
              className="aspect-[3/4] w-full shadow-[0_28px_60px_-30px_rgba(56,47,43,0.45)]"
            />
          </div>
        </div>
      </div>

      <OrganicWave className="mt-20 h-20 md:mt-28 md:h-28" opacity={0.55} />
    </section>
  );
}
