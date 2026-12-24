import { NextResponse } from "next/server";
import { setMemberSession } from "@/lib/member-auth";
import { registerMember } from "@/lib/referral-engine";
import { getStoreConfig } from "@/lib/store/repository";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const config = await getStoreConfig();
    if (config.auth.otpSignupEnabled) {
      return NextResponse.json(
        {
          error:
            "Mobile OTP signup verification is switched on. Complete OTP before the account is created.",
        },
        { status: 409 },
      );
    }

    const body = (await request.json()) as {
      name?: string;
      email?: string;
      phone?: string;
      age?: number | string;
      gender?: string;
      location?: string;
      udid?: string;
      password?: string;
      referralCode?: string;
      partnerOptIn?: boolean;
      source?: "code" | "link" | "lead";
    };
    const member = await registerMember({
      name: body.name || "",
      email: body.email || "",
      phone: body.phone,
      age: body.age,
      gender: body.gender,
      location: body.location,
      udid: body.udid,
      password: body.password || "",
      referralCode: body.referralCode,
      partnerOptIn: body.partnerOptIn,
      source: body.source,
    });
    await setMemberSession(member.id);
    return NextResponse.json({ member });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create account";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
