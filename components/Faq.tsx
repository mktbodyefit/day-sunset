"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { faq } from "@/content/faq";
import { contactCta, hasWhatsApp } from "@/lib/cta";
import AnimatedHeading from "@/components/animations/AnimatedHeading";
import SectionLabel from "@/components/graphics/SectionLabel";
import MagneticButton from "@/components/animations/MagneticButton";
import { cn } from "@/lib/utils";

export default function Faq({ embedded = false }: { embedded?: boolean }) {
  const [open, setOpen] = useState<number | null>(0);
  const contact = contactCta();

  const list = (
    <ul>
      {faq.map((item, i) => (
        <AccordionItem
          key={item.question}
          question={item.question}
          answer={item.answer}
          isOpen={open === i}
          onToggle={() => setOpen(open === i ? null : i)}
          index={i}
        />
      ))}
    </ul>
  );

  if (embedded) {
    return (
      <div>
        <p className="mb-6 max-w-[42ch] text-[0.9375rem] leading-relaxed text-muted">
          {hasWhatsApp()
            ? "Ficou alguma pergunta? Nossa equipe responde pelo WhatsApp."
            : "Ficou alguma pergunta? Nossa equipe responde pelo Instagram."}
        </p>
        {list}
        {contact && (
          <div className="mt-8">
            <MagneticButton
              href={contact.href}
              target={contact.target}
              variant="secondary"
              icon={false}
            >
              {contact.label}
            </MagneticButton>
          </div>
        )}
      </div>
    );
  }

  return (
    <section
      id="duvidas"
      className="relative scroll-mt-24 overflow-hidden bg-cream py-24 md:py-32 lg:py-40"
    >
      <div className="shell grid gap-14 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-4">
          <SectionLabel tone="brown">Dúvidas</SectionLabel>
          <AnimatedHeading
            lines={["Tudo o que", "você precisa", "saber"]}
            className="mt-7 text-[clamp(2.25rem,5.4vw,3.5rem)] text-ink"
            accentClassName="text-brown italic"
          />
          <p className="mt-6 max-w-[34ch] text-[0.9375rem] leading-relaxed text-muted">
            {hasWhatsApp()
              ? "Ficou alguma pergunta? Nossa equipe responde pelo WhatsApp."
              : "Ficou alguma pergunta? Nossa equipe responde pelo Instagram."}
          </p>
          {contact && (
            <div className="mt-7">
              <MagneticButton
                href={contact.href}
                target={contact.target}
                variant="secondary"
                icon={false}
              >
                {contact.label}
              </MagneticButton>
            </div>
          )}
        </div>

        <div className="lg:col-span-8">{list}</div>
      </div>
    </section>
  );
}

function AccordionItem({
  question,
  answer,
  isOpen,
  onToggle,
  index,
}: {
  question: string;
  answer: string;
  isOpen: boolean;
  onToggle: () => void;
  index: number;
}) {
  return (
    <li className="border-t border-brown/14 last:border-b">
      <h3>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={isOpen}
          aria-controls={`faq-panel-${index}`}
          id={`faq-trigger-${index}`}
          className="group flex w-full items-start justify-between gap-6 py-6 text-left"
        >
          <span
            className={cn(
              "font-display text-[1.25rem] transition-colors duration-400 md:text-[1.5rem]",
              isOpen ? "text-pink-deep" : "text-ink group-hover:text-brown",
            )}
          >
            {question}
          </span>
          <span
            aria-hidden="true"
            className={cn(
              "mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-500",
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
        id={`faq-panel-${index}`}
        role="region"
        aria-labelledby={`faq-trigger-${index}`}
        inert={!isOpen}
        className="grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
      >
        <div className="overflow-hidden">
          <p className="max-w-[62ch] pb-7 text-[0.9375rem] leading-[1.75] text-muted">
            {answer}
          </p>
        </div>
      </div>
    </li>
  );
}
