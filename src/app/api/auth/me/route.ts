import { NextResponse } from "next/server";
import { getSessionMember, toPublicMember } from "@/lib/member-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const member = await getSessionMember();
  if (!member) {
    return NextResponse.json({ authenticated: false, member: null });
  }
  return NextResponse.json({ authenticated: true, member: toPublicMember(member) });
}
