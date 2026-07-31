import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { eventData } from "@/content/event";

export const metadata: Metadata = {
  title: `Termos de uso | ${eventData.name}`,
  description:
    "Condições de uso desta página e de participação no Body&Fit Day Sunset.",
  robots: { index: false, follow: true },
};

/**
 * Texto-base. As condições comerciais (valores, lotes, política de
 * cancelamento) devem ser preenchidas pela equipe antes da publicação.
 */
export default function TermosPage() {
  return (
    <LegalPage
      title="Termos de uso"
      updatedAt="Atualizados em julho de 2026"
      sections={[
        {
          heading: "Sobre esta página",
          body: [
            `Esta página apresenta o ${eventData.name}, evento organizado pela Body&Fit, e permite o envio de solicitação de inscrição.`,
            "As informações publicadas aqui podem ser atualizadas a qualquer momento, sobretudo enquanto a programação estiver em construção.",
          ],
        },
        {
          heading: "Manifestação de interesse",
          body: [
            "O envio do formulário é uma manifestação de interesse. A vaga é confirmada pela nossa concierge no contato posterior, quando também são enviadas as orientações de pagamento, respeitando a capacidade do espaço.",
            "As informações fornecidas devem ser verdadeiras e de titularidade de quem preenche o formulário.",
          ],
        },
        {
          heading: "Programação",
          body: [
            `O evento acontece em ${eventData.date}, das ${eventData.time.replace("às", "às")}, em ${eventData.city}.`,
            "A sequência das atividades pode sofrer ajustes de horário. Alterações relevantes são comunicadas às participantes pelos canais oficiais.",
          ],
        },
        {
          heading: "Cancelamento e transferência",
          body: [
            "Pedidos de cancelamento ou de transferência de inscrição devem ser feitos à nossa equipe pelos canais oficiais, dentro do prazo informado na confirmação da inscrição.",
          ],
        },
        {
          heading: "Conduta no evento",
          body: [
            "Pedimos respeito às demais participantes, à equipe, aos parceiros e ao espaço que recebe o evento. A organização pode solicitar a retirada de quem comprometa a segurança ou a experiência das demais convidadas.",
          ],
        },
        {
          heading: "Propriedade intelectual",
          body: [
            "Marca, logotipo, textos, fotografias e demais elementos desta página pertencem à Body&Fit e não podem ser reproduzidos sem autorização.",
          ],
        },
        {
          heading: "Contato",
          body: [
            `Dúvidas sobre estes termos podem ser enviadas pelo WhatsApp oficial ou pelo Instagram ${eventData.instagramHandle}.`,
          ],
        },
      ]}
    />
  );
}
