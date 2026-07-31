import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import {
  buildTicketQrDataUrl,
  confirmLeadPurchase,
  revokeLeadTicket,
} from "@/lib/tickets";

type Body = {
  action?: "confirm" | "revoke";
};

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ message: "Não autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ message: "Dados inválidos." }, { status: 400 });
  }

  try {
    if (body.action === "confirm") {
      const lead = await confirmLeadPurchase(id);
      const qrDataUrl = await buildTicketQrDataUrl(lead.ticket_code);
      return NextResponse.json({
        ok: true,
        lead,
        qrDataUrl,
      });
    }

    if (body.action === "revoke") {
      await revokeLeadTicket(id);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json(
      { message: "Ação inválida. Use confirm ou revoke." },
      { status: 422 },
    );
  } catch (error) {
    console.error("[admin/leads/:id]", error);
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Não foi possível atualizar a lead.",
      },
      { status: 502 },
    );
  }
}
