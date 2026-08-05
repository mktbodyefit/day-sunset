/**
 * SEÇÃO DE INSCRIÇÃO / PRÉ-VENDA
 * ------------------------------------------------------------------
 * `experienceIncludes` descreve o que compõe a tarde, com base nos
 * elementos previstos no material oficial do evento.
 * REVISAR com a equipe antes da publicação final, principalmente se
 * algum item for exclusivo de determinada cota ou lote.
 */

export const experienceIncludesTitle = "O que está incluso na sua experiência";

export const experienceIncludesIntro =
  "Mais do que um evento. Uma experiência criada nos mínimos detalhes.";

export const experienceIncludes = [
  "Look exclusivo desenvolvido especialmente para o Body&Fit Day.",
  "Kit exclusivo preparado para cada participante.",
  "Brunch & Coffee Time durante o evento.",
  "Área Wellness com massagens e experiências de relaxamento.",
  "Aulas e ativações fitness ao longo do dia.",
  "Experiências exclusivas e brindes com marcas parceiras.",
  "Sunset de encerramento em um cenário à beira do lago.",
];

/** Título e texto do bloco de pré-venda no formulário / CTAs. */
export const preSaleCta = {
  /** Título da página de inscrição. */
  label: "Quero participar da Pré-Venda Exclusiva",
  /** CTA da seção Participar na landing (leva para /pre-venda). */
  limitedLabel: "Quero participar da Pré-Venda Limitada",
  shortLabel: "Pré-venda exclusiva",
  /** Rota da página de benefícios (destino de todos os CTAs da home). */
  href: "/pre-venda",
  /** Rota da página de valores com o formulário de inscrição. */
  checkoutHref: "/inscricao",
  /** CTA da página de benefícios → página de valores/formulário. */
  benefitsCtaLabel: "Garantir minha vaga",
  description:
    "Os primeiros acessos serão liberados exclusivamente para quem fizer parte da lista de pré-venda. Após a abertura oficial, a disponibilidade dependerá das vagas remanescentes.",
};

/** Opções de intenção de look e cor coletadas no formulário. */
export const lookIntent = {
  lookLabel: "Intenção de Look",
  lookOptions: ["Calça Flare", "Calça Reta", "Macacão Flare"],
  colorLabel: "Intenção de cor",
  colorOptions: ["Marshmallow", "Amêndoa"],
};

/** Frases curtas de reforço exibidas junto ao card de inscrição. */
export const ticketReassurance = [
  "Vagas limitadas pela capacidade da casa",
  "Nossa concierge entra em contato com os próximos passos",
];
