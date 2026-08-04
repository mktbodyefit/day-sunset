/**
 * PILARES DA EXPERIÊNCIA
 * Textos conceituais — podem ser editados livremente.
 * `image` referencia arquivos em /public/images.
 */

export type Pillar = {
  id: string;
  label: string;
  title: string;
  description: string;
  icon: "movimento" | "bemestar" | "conexao" | "autocuidado" | "lifestyle" | "sunset";
  image: string;
  alt: string;
};

export const pillars: Pillar[] = [
  {
    id: "movimento",
    label: "01",
    title: "Movimento",
    description:
      "Uma experiência que conecta corpo, energia e presença.",
    icon: "movimento",
    image: "/images/aula-funcional.jpg",
    alt: "Tapetes de treino organizados no gramado em uma edição anterior do evento",
  },
  {
    id: "bem-estar",
    label: "02",
    title: "Bem-estar",
    description:
      "Momentos criados para desacelerar, cuidar e aproveitar.",
    icon: "bemestar",
    image: "/images/spa-area.jpg",
    alt: "Área de spa da casa, com macas preparadas e cortina artesanal",
  },
  {
    id: "conexao",
    label: "03",
    title: "Conexão",
    description:
      "Um encontro entre mulheres que compartilham valores e estilos de vida.",
    icon: "conexao",
    image: "/images/comunidade-grupo.jpg",
    alt: "Grupo de mulheres reunidas e sorrindo no jardim em uma edição anterior",
  },
  {
    id: "autocuidado",
    label: "04",
    title: "Brunch e Coffee Time",
    description:
      "Uma pausa especial para saborear o momento, conversar e recarregar entre as experiências do dia.",
    icon: "autocuidado",
    image: "/images/varanda-lounge.jpg",
    alt: "Varanda com mesas de madeira e vista para o lago",
  },
  {
    id: "lifestyle",
    label: "05",
    title: "Lifestyle",
    description:
      "Moda fitness, conteúdo, experiências e marcas que fazem parte desse universo.",
    icon: "lifestyle",
    image: "/images/publico-mulher.jpg",
    alt: "Convidada em roupa fitness rosa durante uma edição anterior do evento",
  },
  {
    id: "sunset",
    label: "06",
    title: "Sunset",
    description:
      "Uma tarde à beira do lago, acompanhando a transformação da luz e do ambiente.",
    icon: "sunset",
    image: "/images/lago-deck-panoramico.jpg",
    alt: "Deck de madeira e quiosque à beira do lago no fim da tarde",
  },
];
