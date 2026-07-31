/**
 * PROGRAMAÇÃO
 * ------------------------------------------------------------------
 * ATENÇÃO: enquanto `scheduleValidated` for `false`, a página mostra
 * apenas a SEQUÊNCIA dos momentos (sem horários), porque os horários
 * abaixo ainda são uma projeção interna e não foram validados.
 *
 * Quando a equipe confirmar os horários oficiais:
 *   1. ajuste os campos `time` de cada item;
 *   2. mude `scheduleValidated` para `true`.
 */

export const scheduleValidated = false;

export type ScheduleItem = {
  /** Horário oficial. Só aparece na página quando scheduleValidated = true. */
  time: string;
  title: string;
  description: string;
};

export const schedule: ScheduleItem[] = [
  {
    time: "14h",
    title: "Recepção e boas-vindas",
    description:
      "Chegada, credenciamento e os primeiros minutos para respirar o cenário do lago.",
  },
  {
    time: "14h30",
    title: "Experiência de movimento",
    description:
      "O corpo entra em cena em uma vivência guiada, feita para energizar a tarde.",
  },
  {
    time: "15h30",
    title: "Ativações, experiências e conexões",
    description:
      "Marcas parceiras, vivências de autocuidado e o encontro entre as convidadas.",
  },
  {
    time: "16h30",
    title: "Momento sunset",
    description:
      "A luz muda, o lago vira cenário e a tarde encontra o seu ponto alto.",
  },
  {
    time: "17h30",
    title: "Encerramento da experiência",
    description:
      "Últimos registros, despedidas e a sensação de que valeu cada minuto.",
  },
];

/** Aviso discreto exibido sob a linha do tempo. */
export const scheduleNote = "Programação sujeita a ajustes.";
