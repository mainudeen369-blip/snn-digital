import { NextResponse } from "next/server";
import { assertOtpAvailable, requireMobile, type OtpPurpose } from "@/lib/otp-auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { phone?: string; purpose?: OtpPurpose };
    const purpose = body.purpose === "login" ? "login" : "signup";
    requireMobile(body.phone || "");
    await assertOtpAvailable(purpose);
    return NextResponse.json({
      ok: true,
      message: "OTP send is ready for the SMS package integration.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not send OTP";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
