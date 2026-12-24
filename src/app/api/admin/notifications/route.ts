import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { markAdminNotificationsRead } from "@/lib/referral-engine";

export const dynamic = "force-dynamic";

/** Marks the given notifications read, or all of them when no ids are sent. */
export async function PATCH(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as { ids?: unknown };
  const ids = Array.isArray(body.ids) ? body.ids.filter((id) => typeof id === "string") : undefined;
  await markAdminNotificationsRead(ids);
  return NextResponse.json({ ok: true });
}
