import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import {
  buildTicketQrDataUrl,
  confirmLeadPurchase,
  deleteLead,
  revokeLeadTicket,
  updateLead,
  type LeadEditableFields,
} from "@/lib/tickets";
import {
  isValidCpf,
  isValidEmail,
  isValidPhone,
  normalizeInstagram,
} from "@/lib/utils";

type Body = {
  action?: "confirm" | "revoke" | "update";
  fields?: Record<string, unknown>;
};

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

/** Normaliza e valida o que o painel enviou para edição. */
function parseFields(raw: Record<string, unknown>) {
  const name = text(raw.name);
  const email = text(raw.email).toLowerCase();
  const phone = text(raw.phone).replace(/\D/g, "");
  const cpf = text(raw.cpf).replace(/\D/g, "");
  const birthdate = text(raw.birthdate);
  const instagram = text(raw.instagram);
  const look = text(raw.look_intent);
  const color = text(raw.color_intent);

  const invalid: string[] = [];
  if (name.length < 3) invalid.push("nome");
  if (!isValidEmail(email)) invalid.push("e-mail");
  if (!isValidPhone(phone)) invalid.push("telefone");
  if (!isValidCpf(cpf)) invalid.push("CPF");
  if (birthdate && !/^\d{4}-\d{2}-\d{2}$/.test(birthdate)) {
    invalid.push("data de nascimento");
  }

  const fields: LeadEditableFields = {
    name,
    email,
    phone,
    cpf,
    birthdate: birthdate || null,
    instagram: instagram ? normalizeInstagram(instagram) : null,
    look_intent: look || null,
    color_intent: color || null,
  };

  return { fields, invalid };
}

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

    if (body.action === "update") {
      if (!body.fields) {
        return NextResponse.json(
          { message: "Envie os campos a atualizar." },
          { status: 422 },
        );
      }

      const { fields, invalid } = parseFields(body.fields);
      if (invalid.length > 0) {
        return NextResponse.json(
          { message: `Confira os campos: ${invalid.join(", ")}.` },
          { status: 422 },
        );
      }

      const lead = await updateLead(id, fields);
      return NextResponse.json({ ok: true, lead });
    }

    return NextResponse.json(
      { message: "Ação inválida. Use confirm, revoke ou update." },
      { status: 422 },
    );
  } catch (error) {
    console.error("[admin/leads/:id]", error);
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Não foi possível atualizar a inscrição.",
      },
      { status: 502 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ message: "Não autorizado." }, { status: 401 });
  }

  const { id } = await context.params;

  try {
    await deleteLead(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[admin/leads/:id] delete", error);
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Não foi possível excluir a inscrição.",
      },
      { status: 502 },
    );
  }
}
