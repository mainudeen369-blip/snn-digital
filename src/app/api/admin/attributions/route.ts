import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { adminSetAttributionQualified } from "@/lib/referral-engine";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as { id?: string; qualified?: boolean };
    if (!body.id || typeof body.qualified !== "boolean") {
      return NextResponse.json({ error: "Referral id and status are required" }, { status: 400 });
    }
    await adminSetAttributionQualified(body.id, body.qualified);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update referral";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
