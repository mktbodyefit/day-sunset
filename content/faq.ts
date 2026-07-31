/**
 * DÚVIDAS FREQUENTES
 * ------------------------------------------------------------------
 * `needsReview: true` = resposta ainda genérica, aguardando definição
 * da equipe. Essa marcação é INTERNA: nunca aparece na página.
 * Ao confirmar a informação, escreva a resposta definitiva e remova a flag.
 */

export type FaqItem = {
  question: string;
  answer: string;
  needsReview?: boolean;
};

export const faq: FaqItem[] = [
  {
    question: "Onde acontecerá o evento?",
    answer:
      "No Garten Haus Café Colonial, em Brasília — SMLN ML4 Conjunto 2 Trecho 4 Lote 8, Plano Piloto. O mapa completo está na seção Local desta página.",
  },
  {
    question: "Qual é a data e o horário?",
    answer:
      "O Body&Fit Day Sunset acontece no dia 23 de agosto, das 14h às 18h. Recomendamos chegar no início da tarde para aproveitar a experiência desde a recepção.",
  },
  {
    question: "O que está incluído na experiência?",
    answer:
      "A tarde reúne uma vivência de movimento guiada, ativações das marcas parceiras, momentos de autocuidado e o encerramento no pôr do sol à beira do lago. Os detalhes do que acompanha cada participação são confirmados no contato com a nossa concierge.",
    needsReview: true,
  },
  {
    question: "Como funciona a inscrição?",
    answer:
      "Você manifesta interesse pelo formulário desta página. Nossa concierge entra em contato para confirmar sua participação, informar o investimento e orientar o pagamento. A vaga só é garantida após essa confirmação.",
  },
  {
    question: "Preciso levar algum item?",
    answer:
      "Roupa confortável para se movimentar é essencial. A lista completa de itens recomendados é enviada às participantes antes do evento.",
    needsReview: true,
  },
  {
    question: "Posso transferir minha inscrição?",
    answer:
      "Sim, mediante solicitação prévia à nossa equipe e dentro do prazo informado na confirmação da inscrição.",
    needsReview: true,
  },
  {
    question: "O evento possui estacionamento?",
    answer:
      "As orientações de acesso, chegada e estacionamento são enviadas junto com as informações finais do evento.",
    needsReview: true,
  },
  {
    question: "A programação pode sofrer alterações?",
    answer:
      "A sequência da tarde pode receber ajustes de horário para garantir a melhor experiência possível. Qualquer mudança é comunicada às participantes com antecedência.",
  },
  {
    question: "Como falar com a equipe?",
    answer:
      "Pelo Instagram oficial @bodyefitoficial — responda no direct. Os canais oficiais do evento também aparecem no rodapé da página. Dúvidas sobre inscrição, acesso e programação são bem-vindas.",
  },
];
