import { NextResponse } from "next/server";
import { setMemberSession, toPublicMember } from "@/lib/member-auth";
import { loginMember } from "@/lib/referral-engine";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      identifier?: string;
      password?: string;
      udid?: string;
    };
    const member = await loginMember(
      body.identifier || body.email || "",
      body.password || "",
      body.udid,
    );
    await setMemberSession(member.id);
    return NextResponse.json({ member: toPublicMember(member) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Login failed";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
