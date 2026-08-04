import { eventData } from "@/content/event";
import { preSaleCta } from "@/content/ticket";

/**
 * Destino do CTA principal.
 * Inscrição na LP → página de pré-venda (/pre-venda).
 * Plataforma externa → link do checkout em nova aba.
 * Modo external sem ticketUrl → trata como inscrição interna.
 */
export function primaryCta() {
  const external =
    eventData.registrationMode === "external" && eventData.ticketUrl.length > 0;

  return {
    href: external ? eventData.ticketUrl : preSaleCta.href,
    target: external ? ("_blank" as const) : undefined,
    label: external ? "Garantir minha vaga" : preSaleCta.shortLabel,
    external,
  };
}

/** Checkout externo configurado e pronto para uso. */
export function hasExternalCheckout() {
  return (
    eventData.registrationMode === "external" && eventData.ticketUrl.length > 0
  );
}

export function hasWhatsApp() {
  return eventData.whatsappUrl.length > 0;
}

/** Link de WhatsApp com mensagem pronta. */
export function whatsappCta(
  message = "Olá! Quero saber mais sobre o Body&Fit Day Sunset.",
) {
  const base = eventData.whatsappUrl;
  if (!base) return "";
  const separator = base.includes("?") ? "&" : "?";
  return `${base}${separator}text=${encodeURIComponent(message)}`;
}

/**
 * Canal de contato preferencial: WhatsApp se existir, senão Instagram.
 * Usado em CTAs secundários e estados de erro/sucesso do formulário.
 */
export function contactCta(
  whatsappMessage = "Olá! Quero saber mais sobre o Body&Fit Day Sunset.",
) {
  if (hasWhatsApp()) {
    return {
      href: whatsappCta(whatsappMessage),
      label: "Falar com a equipe",
      channel: "whatsapp" as const,
      target: "_blank" as const,
    };
  }

  if (eventData.instagramUrl) {
    return {
      href: eventData.instagramUrl,
      label: `Falar no Instagram`,
      channel: "instagram" as const,
      target: "_blank" as const,
    };
  }

  return null;
}
