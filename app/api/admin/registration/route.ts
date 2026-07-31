import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import {
  getRegistrationOpen,
  setRegistrationOpen,
} from "@/lib/admin-stats";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ message: "Não autorizado." }, { status: 401 });
  }

  const open = await getRegistrationOpen();
  return NextResponse.json({ registrationOpen: open });
}

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ message: "Não autorizado." }, { status: 401 });
  }

  let body: { registrationOpen?: boolean };
  try {
    body = (await request.json()) as { registrationOpen?: boolean };
  } catch {
    return NextResponse.json({ message: "Dados inválidos." }, { status: 400 });
  }

  if (typeof body.registrationOpen !== "boolean") {
    return NextResponse.json(
      { message: "Informe registrationOpen (true/false)." },
      { status: 422 },
    );
  }

  try {
    await setRegistrationOpen(body.registrationOpen);
    return NextResponse.json({ registrationOpen: body.registrationOpen });
  } catch (error) {
    console.error("[admin/registration]", error);
    return NextResponse.json(
      { message: "Não foi possível atualizar o formulário." },
      { status: 502 },
    );
  }
}
