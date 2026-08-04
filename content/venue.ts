/**
 * LOCAL E GALERIA DO ESPAÇO
 * Todas as fotos vieram do material oficial do evento (/public/images).
 */

export type VenueImage = {
  src: string;
  alt: string;
  /** Palavra de apoio exibida sobre/entre as imagens da galeria. */
  word?: string;
};

/** Composição editorial da seção "Um refúgio à beira do lago". */
export const venueGallery = {
  main: {
    src: "/images/piscina-lago.jpg",
    alt: "Piscina da casa com o lago e as palmeiras ao fundo",
  },
  secondary: [
    {
      src: "/images/lago-deck-panoramico.jpg",
      alt: "Vista panorâmica do lago com deck de madeira e quiosque",
    },
    {
      src: "/images/casa-fachada.jpg",
      alt: "Fachada da casa em madeira, com varandas voltadas para o jardim",
    },
    {
      src: "/images/varanda-lounge.jpg",
      alt: "Varanda coberta com mesas de madeira e vista para o lago",
    },
  ],
} satisfies { main: VenueImage; secondary: VenueImage[] };

/** Galeria imersiva (seção Galeria). */
export const gallery: VenueImage[] = [
  {
    src: "/images/piscina-espreguicadeiras.jpg",
    alt: "Piscina com espreguiçadeiras e palmeiras ao fundo",
    word: "Movimento",
  },
  {
    src: "/images/jardim-arvore-lago.jpg",
    alt: "Gramado amplo com deck de madeira à beira do lago",
    word: "Presença",
  },
  {
    src: "/images/comunidade-grupo.jpg",
    alt: "Grupo de mulheres reunidas no jardim em uma edição anterior do evento",
    word: "Conexão",
  },
  {
    src: "/images/spa-area.jpg",
    alt: "Espaço de spa preparado com macas e toalhas",
    word: "Bem-estar",
  },
  {
    src: "/images/varanda-lounge.jpg",
    alt: "Varanda com mesas de madeira e vista para o lago — Brunch e Coffee Time",
    word: "Brunch e Coffee Time",
  },
  {
    src: "/images/lago-deck-panoramico.jpg",
    alt: "Vista panorâmica do lago com deck de madeira e quiosque",
    word: "Sunset",
  },
];

/** Diferenciais do espaço exibidos em lista. */
export const venueHighlights = [
  "Jardim aberto de frente para o lago",
  "Piscina e área de convivência",
  "Deck e píer sobre a água",
  "Espaço de spa e relaxamento",
];
