import { NextResponse } from "next/server";
import { getSessionMember } from "@/lib/member-auth";
import { submitLeadRequest } from "@/lib/referral-engine";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const member = await getSessionMember();
  if (!member) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as { quantity?: number };
    const leadRequest = await submitLeadRequest(member.id, Number(body.quantity || 1));
    return NextResponse.json({ leadRequest });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not request referrals";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
