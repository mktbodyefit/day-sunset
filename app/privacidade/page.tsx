import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { eventData } from "@/content/event";

export const metadata: Metadata = {
  title: `Política de privacidade | ${eventData.name}`,
  description:
    "Como a Body&Fit trata os dados pessoais coletados na inscrição do Body&Fit Day Sunset.",
  robots: { index: false, follow: true },
};

/**
 * Texto-base em conformidade com a LGPD.
 * Recomendamos revisão jurídica antes da publicação definitiva.
 */
export default function PrivacidadePage() {
  return (
    <LegalPage
      title="Política de privacidade"
      updatedAt="Atualizada em julho de 2026"
      sections={[
        {
          heading: "Quem trata seus dados",
          body: [
            `Os dados informados nesta página são tratados pela Body&Fit, organizadora do ${eventData.name}, para viabilizar sua inscrição e participação no evento.`,
          ],
        },
        {
          heading: "Quais dados coletamos",
          body: [
            "Coletamos apenas o necessário para organizar o evento: nome completo, e-mail, telefone e, quando informados de forma opcional, data de nascimento e perfil no Instagram.",
            "Não coletamos dados sensíveis e não utilizamos cookies de rastreamento publicitário nesta página.",
          ],
        },
        {
          heading: "Para que usamos",
          body: [
            "Confirmar sua inscrição e enviar informações sobre local, horário e orientações de acesso.",
            "Entrar em contato pelo WhatsApp ou e-mail sobre alterações na programação.",
            "Comunicar futuras edições e ações da marca, sempre com opção de descadastro.",
          ],
        },
        {
          heading: "Com quem compartilhamos",
          body: [
            "Compartilhamos dados apenas com fornecedores que apoiam a operação do evento e a gestão das inscrições, sempre limitados ao que é necessário para prestar o serviço.",
            "Não vendemos dados pessoais.",
          ],
        },
        {
          heading: "Por quanto tempo guardamos",
          body: [
            "Mantemos os dados pelo tempo necessário para a realização do evento e para o cumprimento de obrigações legais. Depois desse período, os dados são eliminados ou anonimizados.",
          ],
        },
        {
          heading: "Seus direitos",
          body: [
            "Você pode solicitar a qualquer momento a confirmação, o acesso, a correção, a portabilidade ou a exclusão dos seus dados, além de revogar o consentimento.",
            `Para exercer esses direitos, fale com a nossa equipe pelo WhatsApp ou pelo Instagram ${eventData.instagramHandle}.`,
          ],
        },
        {
          heading: "Imagem e conteúdo",
          body: [
            "O evento conta com registro fotográfico e audiovisual do ambiente e das atividades. Caso não queira aparecer nos materiais de divulgação, avise a equipe na recepção do evento.",
          ],
        },
      ]}
    />
  );
}
