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
      "O Body&Fit Day Sunset acontece no dia 22 de agosto, das 14h às 19h. Recomendamos chegar no início da tarde para aproveitar a experiência desde a recepção.",
  },
  {
    question: "O que está incluído na experiência?",
    answer:
      "Look exclusivo, kit do participante, Brunch & Coffee Time, área Wellness, aulas e ativações fitness, experiências com marcas parceiras e sunset de encerramento à beira do lago. Os detalhes finais são confirmados no contato com a nossa concierge.",
  },
  {
    question: "Como funciona a pré-venda?",
    answer:
      "Você manifesta interesse pela página de pré-venda exclusiva. Os primeiros acessos são liberados para quem estiver nessa lista. Após a abertura oficial, a disponibilidade depende das vagas remanescentes. Os valores e o formulário ficam apenas na página de pré-venda.",
  },
  {
    question: "Como funciona a inscrição?",
    answer:
      "Na página de pré-venda você manifesta interesse pelo formulário. Nossa concierge entra em contato para confirmar sua participação e orientar o pagamento. A vaga só é garantida após essa confirmação.",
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
      "Pelo WhatsApp oficial ou pelo Instagram @bodyefitoficial. Na página de pré-venda há um atalho flutuante para tirar dúvidas. Os canais oficiais também aparecem no rodapé.",
  },
];
