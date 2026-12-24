import { NextResponse } from "next/server";
import { getSessionMember } from "@/lib/member-auth";
import { partnerDashboard } from "@/lib/referral-engine";

export const dynamic = "force-dynamic";

export async function GET() {
  const member = await getSessionMember();
  if (!member) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }
  try {
    const dashboard = await partnerDashboard(member.id);
    return NextResponse.json(dashboard);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load dashboard";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
