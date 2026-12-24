import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { adminReviewLeadRequest } from "@/lib/referral-engine";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as {
      id?: string;
      action?: "paid" | "fulfill" | "reject";
      adminRemark?: string;
    };
    if (!body.id || !body.action) {
      return NextResponse.json({ error: "Request id and action are required" }, { status: 400 });
    }
    await adminReviewLeadRequest(body.id, body.action, body.adminRemark);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update referral request";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
