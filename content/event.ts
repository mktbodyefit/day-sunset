/**
 * ARQUIVO CENTRAL DE CONTEÚDO — Body&Fit Day Sunset
 * ------------------------------------------------------------------
 * Tudo que a equipe precisa editar no dia a dia está aqui.
 * Nenhum componente contém texto comercial fixo.
 *
 * REGRA IMPORTANTE:
 * Campos vazios ("") são tratados como "ainda não divulgado" e a
 * interface se adapta sozinha — nada de placeholder feio na página.
 * Só preencha quando a informação estiver confirmada.
 */

export const eventData = {
  /* ---------------- Identidade do evento ---------------- */
  name: "Body&Fit Day Sunset",
  nameLines: ["Body&Fit", "Day Sunset"] as const,
  concept: "Experiência, conexão e bem-estar.",
  tagline: "Faça do movimento um estilo de vida.",
  description:
    "Uma tarde de movimento, conexão, autocuidado e experiências à beira do lago.",

  /* ---------------- Data, horário e local ---------------- */
  date: "22 de agosto",
  dateShort: "22.08",
  time: "14h às 19h",
  city: "Brasília",
  state: "DF",

  /** Data e hora em formato ISO — usados nos dados estruturados (SEO).
   *  Ajuste o ano/fuso caso a edição mude. */
  startISO: "2026-08-22T14:00:00-03:00",
  endISO: "2026-08-22T19:00:00-03:00",

  /** Nome do espaço. Deixe "" enquanto não for divulgado publicamente. */
  venueName: "Garten Haus Café Colonial",
  /** Descrição curta do espaço (essa já é pública, veio da proposta). */
  venueShort: "Casa à beira do lago",
  /** Endereço completo. Preencha para liberar mapa e texto público. */
  address:
    "SMLN ML4 Conjunto 2 Trecho 4 Lote 8 - Plano Piloto, Brasília - DF, 71540-044",
  /** Link do Google Maps (opcional — gerado a partir do endereço se vazio). */
  mapsUrl: "https://maps.app.goo.gl/YvrTkgFchU3z77nB8",
  /** Coordenadas opcionais. Se null, o mapa geocodifica o `address`. */
  venueLat: -15.739252,
  venueLng: -47.835913,

  /* ---------------- Comercial / Pré-venda ---------------- */
  /** Valor de pré-venda exibido nos CTAs. */
  ticketPrice: "R$ 449,00",
  /** Valor cheio riscado ao lado do preço de pré-venda. */
  ticketPriceOriginal: "R$ 549,00",
  /** Ex.: "12x de R$ 29" — opcional. */
  ticketInstallments:
    "De R$549,00 por 449,00 no pix ou 499,00 até 3x no cartão.",
  /** Ex.: "120 vagas" — deixe "" se ainda não definido. */
  availableSpots: "",
  /** Checkout externo (Sympla, Hotmart, etc.). Se preenchido e
   *  registrationMode = "external", os CTAs apontam para cá. */
  ticketUrl: "",
  /** URL do tour 3D (Matterport etc.). Se vazio, a seção mostra o cenário aéreo. */
  tour3dUrl: "",

  /* ---------------- Contato e redes ---------------- */
  /** Link wa.me — se vazio, a UI oculta o WhatsApp. */
  whatsappUrl: "https://wa.me/556199918243",
  whatsappLabel: "WhatsApp",
  instagramUrl: "https://www.instagram.com/bodyefitbsb/",
  instagramHandle: "@bodyefitbsb",
  /** Deixe "" enquanto o e-mail oficial não for divulgado. */
  email: "",

  /* ---------------- Comportamento da página ---------------- */
  /** "form"     → captura intenção na LP; concierge confirma e solicita pagamento
   *  "external" → CTAs levam para ticketUrl (plataforma externa) */
  registrationMode: "form" as "form" | "external",

  /** Campos opcionais do formulário. CPF é obrigatório (bloqueia duplicados). */
  formFields: {
    cpf: true,
    birthdate: true,
    instagram: true,
  },

  /* ---------------- SEO ---------------- */
  /** Endereço público do site. Usado em canonical, Open Graph e SEO.
   *  Ao apontar um domínio próprio, troque aqui também. */
  siteUrl: "https://day-sunset.vercel.app",
  seoTitle: "Body&Fit Day Sunset | Experiência, conexão e bem-estar",
  seoDescription:
    "Uma tarde de movimento, autocuidado, conexão e experiências à beira do lago. Conheça o Body&Fit Day Sunset.",
};

/** Texto de apoio quando o endereço ainda não é público. */
export const addressFallback = "Endereço completo divulgado em breve.";

export type EventData = typeof eventData;
