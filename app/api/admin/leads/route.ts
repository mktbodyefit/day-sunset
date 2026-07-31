import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { listLeadsForAdmin } from "@/lib/tickets";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ message: "Não autorizado." }, { status: 401 });
  }

  try {
    const leads = await listLeadsForAdmin();
    return NextResponse.json({ leads });
  } catch (error) {
    console.error("[admin/leads]", error);
    return NextResponse.json(
      { message: "Não foi possível carregar as leads." },
      { status: 502 },
    );
  }
}
