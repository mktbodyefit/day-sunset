import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import {
  confirmOrderPaid,
  forgetWebhookEvent,
  markOrderStatus,
  recordWebhookEvent,
  revokeOrder,
} from "@/lib/orders";

/**
 * WEBHOOK DO ASAAS — fonte da verdade da confirmação
 * ------------------------------------------------------------------
 * Configuração no painel do Asaas:
 *   URL          https://bodyfitdaysunset.com.br/api/asaas/webhook
 *   Versão       v3
 *   Tipo         Sequencial (mantém a ordem e pausa a fila em caso de erro)
 *   Token        o mesmo valor de ASAAS_WEBHOOK_TOKEN
 *
 * Responde 200 para qualquer evento reconhecido ou não: devolver erro faz o
 * Asaas pausar a fila inteira, travando as confirmações de todo mundo.
 */

type WebhookBody = {
  id?: string;
  event?: string;
  payment?: { id?: string; status?: string };
};

/** Comparação em tempo constante — evita descobrir o token por timing. */
function tokenMatches(received: string | null, expected: string) {
  if (!received) return false;

  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;

  return timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const expected = process.env.ASAAS_WEBHOOK_TOKEN ?? "";

  if (!expected) {
    console.error("[asaas/webhook] ASAAS_WEBHOOK_TOKEN não configurado");
    return new NextResponse(null, { status: 500 });
  }

  if (!tokenMatches(request.headers.get("asaas-access-token"), expected)) {
    console.warn(
      "[asaas/webhook] token inválido",
      request.headers.get("x-forwarded-for") ?? "sem ip",
    );
    return new NextResponse(null, { status: 401 });
  }

  let body: WebhookBody;
  try {
    body = (await request.json()) as WebhookBody;
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const eventId = body.id;
  const event = body.event;
  const paymentId = body.payment?.id ?? null;

  if (!eventId || !event) {
    console.warn("[asaas/webhook] payload sem id ou event");
    return NextResponse.json({ received: true });
  }

  // Trava de reprocessamento. O Asaas reenvia; nós processamos uma vez.
  try {
    const isNew = await recordWebhookEvent(eventId, event, paymentId);
    if (!isNew) {
      return NextResponse.json({ received: true, duplicate: true });
    }
  } catch (error) {
    console.error("[asaas/webhook] falha ao registrar evento", eventId, error);
    // 500 faz o Asaas reenviar — é o que queremos se nem registrar deu.
    return new NextResponse(null, { status: 500 });
  }

  if (!paymentId) {
    return NextResponse.json({ received: true });
  }

  try {
    switch (event) {
      // Pago: cartão autorizado ou PIX liquidado. Idempotente entre os dois.
      case "PAYMENT_CONFIRMED":
      case "PAYMENT_RECEIVED":
        await confirmOrderPaid(paymentId);
        break;

      // PIX venceu sem pagamento. A tela oferece nova tentativa.
      case "PAYMENT_OVERDUE":
        await markOrderStatus(paymentId, "OVERDUE");
        break;

      case "PAYMENT_REFUNDED":
        await revokeOrder(paymentId, "REFUNDED");
        break;

      case "PAYMENT_CHARGEBACK_REQUESTED":
        await revokeOrder(paymentId, "CHARGEBACK");
        break;

      case "PAYMENT_DELETED":
      case "PAYMENT_REPROVED_BY_RISK_ANALYSIS":
        await markOrderStatus(paymentId, "FAILED", event);
        break;

      default:
        // Evento que não tratamos ainda. Registrar e seguir — nunca
        // devolver erro, ou a fila do Asaas para.
        console.info("[asaas/webhook] evento ignorado", event);
    }
  } catch (error) {
    console.error("[asaas/webhook] falha ao processar", event, paymentId, error);

    // Solta a trava e devolve erro para o Asaas reenviar. Processar de novo
    // é seguro — confirmOrderPaid é idempotente —, mas perder a confirmação
    // de quem pagou não é.
    await forgetWebhookEvent(eventId);
    return new NextResponse(null, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
