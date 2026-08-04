"use client";

import { useId, useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import Schedule from "@/components/Schedule";
import Venue from "@/components/Venue";
import Audience from "@/components/Audience";
import Gallery from "@/components/Gallery";
import Faq from "@/components/Faq";
import Event3D from "@/components/Event3D";
import SectionLabel from "@/components/graphics/SectionLabel";
import AnimatedHeading from "@/components/animations/AnimatedHeading";
import { cn } from "@/lib/utils";

type Panel = {
  id: string;
  title: string;
  render: () => ReactNode;
};

const PANELS: Panel[] = [
  {
    id: "programacao",
    title: "O que vai acontecer",
    render: () => <Schedule embedded />,
  },
  {
    id: "local",
    title: "O lugar",
    render: () => <Venue embedded />,
  },
  {
    id: "para-quem-e",
    title: "Para quem é?",
    render: () => <Audience embedded />,
  },
  {
    id: "atmosfera",
    title: "Atmosfera",
    render: () => <Gallery embedded />,
  },
  {
    id: "evento-3d",
    title: "O evento em 3D",
    render: () => <Event3D />,
  },
  {
    id: "duvidas",
    title: "Dúvidas frequentes",
    render: () => <Faq embedded />,
  },
];

/**
 * Agrupa as seções longas em botões expansíveis para deixar
 * a navegação mais limpa, conforme pedido do cliente.
 */
export default function ExploreAccordion() {
  const [open, setOpen] = useState<string | null>(null);
  const [visited, setVisited] = useState<Record<string, boolean>>({});
  const baseId = useId();

  function toggle(id: string) {
    setOpen((current) => {
      const next = current === id ? null : id;
      if (next) setVisited((prev) => ({ ...prev, [next]: true }));
      return next;
    });
  }

  return (
    <section
      id="explore"
      className="relative scroll-mt-24 overflow-hidden bg-cream py-20 md:py-28 lg:py-32"
    >
      <div className="shell relative">
        <div className="max-w-2xl">
          <SectionLabel tone="brown">Explore</SectionLabel>
          <AnimatedHeading
            lines={["Tudo o que", "você precisa", "saber"]}
            className="mt-7 text-[clamp(2.25rem,5.4vw,3.5rem)] text-ink"
            accentClassName="text-brown italic"
          />
          <p className="mt-6 max-w-[42ch] text-[0.9375rem] leading-relaxed text-muted">
            Toque em cada bloco para abrir os detalhes da programação, do
            espaço, do público e das dúvidas mais comuns.
          </p>
        </div>

        <ul className="mt-12 md:mt-16">
          {PANELS.map((panel, index) => {
            const isOpen = open === panel.id;
            const triggerId = `${baseId}-trigger-${panel.id}`;
            const panelId = `${baseId}-panel-${panel.id}`;
            const shouldRender = visited[panel.id] || isOpen;

            return (
              <li
                key={panel.id}
                id={panel.id}
                className="scroll-mt-28 border-t border-brown/14 last:border-b"
              >
                <h3>
                  <button
                    type="button"
                    id={triggerId}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggle(panel.id)}
                    className="group flex w-full items-center justify-between gap-6 py-6 text-left md:py-7"
                  >
                    <span className="flex min-w-0 items-baseline gap-4 md:gap-6">
                      <span className="eyebrow shrink-0 text-cappuccino">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={cn(
                          "font-display text-[1.35rem] transition-colors duration-400 md:text-[1.85rem] lg:text-[2.125rem]",
                          isOpen
                            ? "text-pink-deep"
                            : "text-ink group-hover:text-brown",
                        )}
                      >
                        {panel.title}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-all duration-500 md:h-11 md:w-11",
                        isOpen
                          ? "rotate-45 border-pink bg-pink text-shell"
                          : "border-brown/25 text-brown group-hover:border-brown/50",
                      )}
                    >
                      <Plus className="h-4 w-4" strokeWidth={1.8} />
                    </span>
                  </button>
                </h3>

                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  inert={!isOpen}
                  className="grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                  style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
                >
                  <div className="overflow-hidden">
                    <div className="pb-10 md:pb-12">
                      {shouldRender ? panel.render() : null}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
