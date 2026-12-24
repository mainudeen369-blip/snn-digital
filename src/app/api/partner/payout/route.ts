import { NextResponse } from "next/server";
import { getSessionMember } from "@/lib/member-auth";
import { submitPayoutRequest } from "@/lib/referral-engine";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const member = await getSessionMember();
  if (!member) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as {
      fullName?: string;
      phone?: string;
      bankName?: string;
      accountNumber?: string;
      ifsc?: string;
    };
    const payout = await submitPayoutRequest(member.id, {
      fullName: body.fullName || "",
      phone: body.phone || "",
      bankName: body.bankName || "",
      accountNumber: body.accountNumber || "",
      ifsc: body.ifsc || "",
    });
    return NextResponse.json({ payout });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not submit payout";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
