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

/**
 * INTENÇÃO DE LOOK E COR
 * ------------------------------------------------------------------
 * Cada peça existe nas duas cores. Ao trocar a cor no formulário, as
 * fotos dos cards acompanham a escolha — por isso todo look precisa de
 * uma foto para cada cor de `colorOptions`.
 */
export const lookIntent = {
  lookLabel: "Intenção de Look",
  colorLabel: "Intenção de cor",

  colorOptions: [
    { value: "Marshmallow", swatch: "#f1ebe1" },
    { value: "Amêndoa", swatch: "#a3805f" },
  ],

  lookOptions: [
    {
      value: "Conjunto Flare Wellness Harmony",
      images: {
        Marshmallow: "/images/look-conjunto-flare-marshmallow.jpeg",
        Amêndoa: "/images/look-conjunto-flare-amendoa.jpeg",
      },
    },
    {
      value: "Conjunto Vicenza",
      images: {
        Marshmallow: "/images/look-conjunto-vicenza-marshmallow.jpeg",
        Amêndoa: "/images/look-conjunto-vicenza-amendoa.jpeg",
      },
    },
    {
      value: "Macacão Flare Bellagio",
      images: {
        Marshmallow: "/images/look-macacao-flare-marshmallow.jpeg",
        Amêndoa: "/images/look-macacao-flare-amendoa.jpeg",
      },
    },
  ],
} as const;

/** Cor usada nas fotos enquanto a participante ainda não escolheu uma. */
export const defaultLookColor = lookIntent.colorOptions[0].value;

/** Frases curtas de reforço exibidas junto ao card de inscrição. */
export const ticketReassurance = [
  "Vagas limitadas pela capacidade da casa",
  "Nossa concierge entra em contato com os próximos passos",
];
