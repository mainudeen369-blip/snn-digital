import { NextResponse } from "next/server";
import { getSessionMember } from "@/lib/member-auth";
import { markMemberNotificationsRead } from "@/lib/referral-engine";

export const dynamic = "force-dynamic";

export async function PATCH() {
  const member = await getSessionMember();
  if (!member) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }
  await markMemberNotificationsRead(member.id);
  return NextResponse.json({ ok: true });
}
