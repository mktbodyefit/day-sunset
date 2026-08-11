import { NextResponse } from "next/server";
import { getPayment } from "@/lib/asaas";
import {
  confirmOrderPaid,
  getOrderStatus,
  isPaidStatus,
  markOrderStatus,
} from "@/lib/orders";

/**
 * STATUS DO PEDIDO — rede de segurança do PIX
 * ------------------------------------------------------------------
 * A tela do PIX chama isto a cada poucos segundos. A resposta vem do
 * banco; se o pedido ainda estiver pendente, confere direto no Asaas.
 *
 * Existe porque webhook atrasa e webhook falha. Sem isto, alguém que
 * pagou ficaria olhando para um QR Code até desistir.
 */

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  const orderId = new URL(request.url).searchParams.get("orderId") ?? "";

  if (!UUID_RE.test(orderId)) {
    return NextResponse.json({ message: "Pedido inválido." }, { status: 422 });
  }

  let order;
  try {
    order = await getOrderStatus(orderId);
  } catch (error) {
    console.error("[checkout/status] supabase", error);
    return NextResponse.json(
      { message: "Não foi possível consultar o pedido." },
      { status: 502 },
    );
  }

  if (!order) {
    return NextResponse.json({ message: "Pedido não encontrado." }, { status: 404 });
  }

  // Já resolvido: responde do banco, sem gastar chamada no Asaas.
  if (order.ticketCode) {
    return NextResponse.json({ status: "PAID", ticketCode: order.ticketCode });
  }

  const encerrado = ["OVERDUE", "REFUNDED", "CHARGEBACK", "FAILED"];
  if (encerrado.includes(order.status)) {
    return NextResponse.json({ status: order.status, ticketCode: null });
  }

  if (!order.asaasPaymentId) {
    return NextResponse.json({ status: order.status, ticketCode: null });
  }

  // Pendente: confere na fonte. É aqui que a rede de segurança pega o
  // pagamento que o webhook não trouxe.
  try {
    const payment = await getPayment(order.asaasPaymentId);

    if (isPaidStatus(payment.status)) {
      const confirmed = await confirmOrderPaid(order.asaasPaymentId);
      if (confirmed) {
        return NextResponse.json({
          status: "PAID",
          ticketCode: confirmed.ticketCode,
        });
      }
    }

    if (payment.status === "OVERDUE") {
      await markOrderStatus(order.asaasPaymentId, "OVERDUE");
      return NextResponse.json({ status: "OVERDUE", ticketCode: null });
    }

    if (payment.status === "AWAITING_RISK_ANALYSIS") {
      return NextResponse.json({
        status: "AWAITING_RISK_ANALYSIS",
        ticketCode: null,
      });
    }
  } catch (error) {
    // Falha ao consultar não é falha do pagamento: a tela continua
    // esperando e o webhook resolve.
    console.error("[checkout/status] asaas", error);
  }

  return NextResponse.json({ status: order.status, ticketCode: null });
}
