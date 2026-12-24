import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { adminUpdateMember } from "@/lib/referral-engine";
import type { MemberGender } from "@/lib/store/schema";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as {
      id?: string;
      active?: boolean;
      partnerOptIn?: boolean;
      name?: string;
      phone?: string;
      age?: number;
      gender?: MemberGender;
      location?: string;
    };
    if (!body.id) {
      return NextResponse.json({ error: "Member id is required" }, { status: 400 });
    }
    await adminUpdateMember(body.id, {
      active: body.active,
      partnerOptIn: body.partnerOptIn,
      name: body.name,
      phone: body.phone,
      age: body.age,
      gender: body.gender,
      location: body.location,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update member";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
