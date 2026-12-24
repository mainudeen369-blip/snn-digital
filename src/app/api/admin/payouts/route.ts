import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { adminReviewPayout } from "@/lib/referral-engine";
import type { PayoutRequest } from "@/lib/store/schema";

export const dynamic = "force-dynamic";

const statuses: PayoutRequest["status"][] = ["submitted", "approved", "rejected", "paid"];

export async function PATCH(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as {
      id?: string;
      status?: PayoutRequest["status"];
      adminRemark?: string;
      paymentRef?: string;
    };
    if (!body.id || !body.status || !statuses.includes(body.status)) {
      return NextResponse.json({ error: "Payout id and status are required" }, { status: 400 });
    }
    await adminReviewPayout(body.id, body.status, body.adminRemark, body.paymentRef);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update payout";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
