import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { getRegistrationOpen } from "@/lib/admin-stats";
import { isValidCpf } from "@/lib/utils";

/**
 * ENDPOINT DE INSCRIÇÃO
 * ------------------------------------------------------------------
 * Valida no servidor e grava a lead em `public.leads` (Supabase).
 * CPF é obrigatório e único — cadastros duplicados são rejeitados.
 * Se REGISTRATION_WEBHOOK_URL existir, também encaminha (opcional).
 *
 * Credenciais só no servidor: SUPABASE_SERVICE_ROLE_KEY.
 */

type Payload = {
  name?: string;
  email?: string;
  phone?: string;
  cpf?: string;
  birthdate?: string;
  instagram?: string;
  lookIntent?: string;
  colorIntent?: string;
  event?: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

function validate(data: Payload) {
  const errors: string[] = [];
  if (!data.name || data.name.trim().length < 3) errors.push("nome");
  if (!data.email || !EMAIL_RE.test(data.email)) errors.push("e-mail");
  const digits = (data.phone ?? "").replace(/\D/g, "");
  if (digits.length !== 10 && digits.length !== 11) errors.push("telefone");
  if (!isValidCpf(data.cpf ?? "")) errors.push("CPF");
  return errors;
}

export async function POST(request: Request) {
  let body: Payload;

  try {
    body = (await request.json()) as Payload;
  } catch {
    return NextResponse.json(
      { message: "Não foi possível ler os dados enviados." },
      { status: 400 },
    );
  }

  const invalid = validate(body);
  if (invalid.length > 0) {
    return NextResponse.json(
      { message: `Confira os campos: ${invalid.join(", ")}.` },
      { status: 422 },
    );
  }

  const open = await getRegistrationOpen();
  if (!open) {
    return NextResponse.json(
      {
        message:
          "As manifestações de interesse estão temporariamente encerradas. Acompanhe nossos canais oficiais.",
      },
      { status: 403 },
    );
  }

  const lead = {
    name: body.name!.trim(),
    email: body.email!.trim().toLowerCase(),
    phone: body.phone!.replace(/\D/g, ""),
    cpf: body.cpf!.replace(/\D/g, ""),
    birthdate: body.birthdate?.trim() || null,
    instagram: body.instagram?.trim() || null,
    look_intent: body.lookIntent?.trim() || null,
    color_intent: body.colorIntent?.trim() || null,
    event: body.event?.trim() || "Body&Fit Day Sunset",
    source: "landing-page",
  };

  try {
    const supabase = createServiceClient();
    let { error } = await supabase.from("leads").insert(lead);

    // PGRST204 = coluna inexistente (migration de look/cor ainda não aplicada).
    // Regrava sem os campos novos para não perder a lead.
    if (error && error.code === "PGRST204") {
      console.warn(
        "[inscricao] colunas look_intent/color_intent ausentes — rode a migration 20260805000000_leads_look_intent.sql",
      );
      const { look_intent: _look, color_intent: _color, ...base } = lead;
      ({ error } = await supabase.from("leads").insert(base));
    }

    if (error) {
      // 23505 = unique_violation (CPF já cadastrado)
      if (error.code === "23505") {
        return NextResponse.json(
          {
            message:
              "Este CPF já está cadastrado. Se precisar atualizar seus dados, fale com a nossa equipe.",
          },
          { status: 409 },
        );
      }
      console.error("[inscricao] supabase", error.message, error.code);
      return NextResponse.json(
        {
          message:
            "Não conseguimos concluir seu interesse agora. Tente novamente em instantes.",
        },
        { status: 502 },
      );
    }
  } catch (error) {
    console.error("[inscricao] supabase falhou", error);
    return NextResponse.json(
      {
        message:
          "O registro de interesse pelo site ainda não está ativo. Fale com a nossa equipe pelos canais oficiais.",
      },
      { status: 503 },
    );
  }

  const webhook = process.env.REGISTRATION_WEBHOOK_URL;
  if (webhook) {
    try {
      await fetch(webhook, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(process.env.REGISTRATION_WEBHOOK_TOKEN
            ? {
                Authorization: `Bearer ${process.env.REGISTRATION_WEBHOOK_TOKEN}`,
              }
            : {}),
        },
        body: JSON.stringify({
          ...lead,
          submittedAt: new Date().toISOString(),
        }),
      });
    } catch (error) {
      console.warn("[inscricao] webhook opcional falhou", error);
    }
  }

  return NextResponse.json({ ok: true });
}
