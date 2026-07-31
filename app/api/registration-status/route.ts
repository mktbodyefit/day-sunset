import { NextResponse } from "next/server";
import { getRegistrationOpen } from "@/lib/admin-stats";

/** Status público do formulário — usado pela landing. */
export async function GET() {
  try {
    const open = await getRegistrationOpen();
    return NextResponse.json(
      { registrationOpen: open },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("[registration-status]", error);
    return NextResponse.json({ registrationOpen: true });
  }
}
