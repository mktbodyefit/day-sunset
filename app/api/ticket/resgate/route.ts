import { NextResponse } from "next/server";
import { isValidCpf } from "@/lib/utils";
import { getTicketByCpf } from "@/lib/tickets";

export async function POST(request: Request) {
  let body: { cpf?: string };
  try {
    body = (await request.json()) as { cpf?: string };
  } catch {
    return NextResponse.json(
      { message: "Não foi possível ler os dados." },
      { status: 400 },
    );
  }

  const cpf = (body.cpf ?? "").replace(/\D/g, "");
  if (!isValidCpf(cpf)) {
    return NextResponse.json(
      { message: "Informe um CPF válido." },
      { status: 422 },
    );
  }

  try {
    const result = await getTicketByCpf(cpf);

    if (!result.ok) {
      const message =
        result.reason === "not_found"
          ? "Não encontramos interesse com este CPF."
          : "Seu interesse ainda não foi convertido em ingresso. Aguarde a confirmação da equipe.";

      return NextResponse.json({ message }, { status: 404 });
    }

    return NextResponse.json({ ok: true, ticket: result.ticket });
  } catch (error) {
    console.error("[ticket/resgate]", error);
    return NextResponse.json(
      { message: "Não foi possível buscar seu ingresso agora." },
      { status: 502 },
    );
  }
}
