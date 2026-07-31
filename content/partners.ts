/**
 * MARCAS PARCEIRAS
 * ------------------------------------------------------------------
 * Enquanto a lista estiver vazia, a seção de parceiros não é
 * renderizada na página. Para ativar, adicione os itens abaixo e
 * coloque os logos em /public/parceiros (fundo transparente).
 *
 * Exemplo:
 * { name: "Nome da marca", logo: "/parceiros/marca.png", url: "https://..." }
 */

export type Partner = {
  name: string;
  logo: string;
  url?: string;
  /** "master" | "ouro" | "prata" — usado apenas para ordenação visual. */
  tier?: "master" | "ouro" | "prata";
};

export const partners: Partner[] = [];

export const partnersTitle = "Marcas que fazem parte dessa tarde";
