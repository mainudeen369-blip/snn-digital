import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { adminReviewLeadRequest, type LeadReviewAction } from "@/lib/referral-engine";

export const dynamic = "force-dynamic";

const actions: Record<string, LeadReviewAction> = {
  approve: "approve",
  // Older admin screens sent "fulfill" for sharing contacts.
  fulfill: "approve",
  paid: "paid",
  reject: "reject",
};

export async function PATCH(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as {
      id?: string;
      action?: string;
      adminRemark?: string;
    };
    const action = body.action ? actions[body.action] : undefined;
    if (!body.id || !action) {
      return NextResponse.json({ error: "Request id and action are required" }, { status: 400 });
    }
    await adminReviewLeadRequest(body.id, action, body.adminRemark);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update referral request";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
