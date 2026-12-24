import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { adminApproveReward, adminReviewPayout } from "@/lib/referral-engine";
import type { PayoutRequest } from "@/lib/store/schema";

export const dynamic = "force-dynamic";

const statuses: PayoutRequest["status"][] = ["submitted", "approved", "rejected", "paid"];

export async function POST(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as { memberId?: string };
    if (!body.memberId) {
      return NextResponse.json({ error: "Member id is required" }, { status: 400 });
    }
    await adminApproveReward(body.memberId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not approve reward";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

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
      bankName?: string;
      accountNumber?: string;
      ifsc?: string;
    };
    if (!body.id || !body.status || !statuses.includes(body.status)) {
      return NextResponse.json({ error: "Payout id and status are required" }, { status: 400 });
    }
    await adminReviewPayout(body.id, body.status, {
      adminRemark: body.adminRemark,
      paymentRef: body.paymentRef,
      bankName: body.bankName,
      accountNumber: body.accountNumber,
      ifsc: body.ifsc,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update payout";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
