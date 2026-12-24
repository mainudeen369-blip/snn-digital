import { NextResponse } from "next/server";
import { assertOtpAvailable, requireMobile, type OtpPurpose } from "@/lib/otp-auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      phone?: string;
      code?: string;
      purpose?: OtpPurpose;
    };
    const purpose = body.purpose === "login" ? "login" : "signup";
    requireMobile(body.phone || "");
    if (!String(body.code || "").trim()) {
      throw new Error("Enter the OTP sent to your mobile number");
    }
    await assertOtpAvailable(purpose);
    return NextResponse.json({
      ok: true,
      message: "OTP verify is ready for the SMS package integration.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not verify OTP";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
