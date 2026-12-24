import { NextResponse } from "next/server";
import { getSessionMember } from "@/lib/member-auth";
import { verifyRazorpaySignature } from "@/lib/payments";
import { confirmLeadPayment, startLeadPayment } from "@/lib/referral-engine";

export const dynamic = "force-dynamic";

/** Starts payment for an approved request. */
export async function POST(request: Request) {
  const member = await getSessionMember();
  if (!member) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as { id?: string };
    if (!body.id) {
      return NextResponse.json({ error: "Request id is required" }, { status: 400 });
    }
    return NextResponse.json(await startLeadPayment(member.id, body.id));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not start payment";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

/** Confirms a Razorpay payment after checking its signature. */
export async function PUT(request: Request) {
  const member = await getSessionMember();
  if (!member) {
    return NextResponse.json({ error: "Login required" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as {
      id?: string;
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
    };
    if (!body.id || !verifyRazorpaySignature(body)) {
      return NextResponse.json({ error: "Payment could not be verified" }, { status: 400 });
    }
    await confirmLeadPayment(
      member.id,
      body.id,
      body.razorpay_order_id as string,
      body.razorpay_payment_id as string,
    );
    return NextResponse.json({ paid: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not confirm payment";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
