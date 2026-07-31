import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { checkInByCode, parseTicketQrPayload } from "@/lib/tickets";

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ message: "Não autorizado." }, { status: 401 });
  }

  let body: { code?: string; raw?: string };
  try {
    body = (await request.json()) as { code?: string; raw?: string };
  } catch {
    return NextResponse.json({ message: "Dados inválidos." }, { status: 400 });
  }

  const code =
    (body.code?.trim() || parseTicketQrPayload(body.raw ?? "") || "").toUpperCase();

  if (!code) {
    return NextResponse.json(
      { message: "Código de ingresso inválido." },
      { status: 422 },
    );
  }

  try {
    const result = await checkInByCode(code);

    if (!result.ok) {
      const messages = {
        not_found: "Ingresso não encontrado.",
        not_confirmed: "Este interesse ainda não foi confirmado como compra.",
        already_in: "Ingresso já utilizado na entrada.",
      } as const;

      return NextResponse.json(
        {
          ok: false,
          reason: result.reason,
          message: messages[result.reason],
          lead: "lead" in result ? result.lead : null,
        },
        { status: 409 },
      );
    }

    return NextResponse.json({
      ok: true,
      message: "Entrada validada com sucesso.",
      lead: result.lead,
    });
  } catch (error) {
    console.error("[admin/checkin]", error);
    return NextResponse.json(
      { message: "Falha ao validar o ingresso." },
      { status: 502 },
    );
  }
}
