import { createHmac, timingSafeEqual } from "crypto";
import type { Order, StoreConfig } from "@/lib/store/schema";

export type CheckoutInput = {
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  address?: string;
  shippingRuleId?: string;
  items: { productId: string; qty: number }[];
};

export function resolvePaymentProvider(config: StoreConfig) {
  const selected = config.payment.provider;
  if (selected === "razorpay") {
    const ready = Boolean(
      process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET,
    );
    return ready ? "razorpay" : "mock";
  }
  if (selected === "stripe") {
    const ready = Boolean(process.env.STRIPE_SECRET_KEY);
    return ready ? "stripe" : "mock";
  }
  return "mock";
}

export function paymentReadiness() {
  return {
    razorpay: Boolean(
      process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET,
    ),
    stripe: Boolean(process.env.STRIPE_SECRET_KEY),
    mock: true,
  };
}

export const STRIPE_NOT_READY =
  "Stripe checkout is not connected yet. Choose Razorpay or Demo in Admin → Payments.";

/** Creates a Razorpay order; the browser then opens Razorpay Checkout with it. */
export async function createRazorpayPayment(input: {
  amount: number;
  receipt: string;
  notes?: Record<string, string>;
}) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new Error("Razorpay keys are not configured");
  }

  const amount = Math.round(input.amount * 100);
  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount,
      currency: "INR",
      receipt: input.receipt,
      notes: input.notes || {},
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Razorpay order failed: ${text}`);
  }

  const data = (await response.json()) as { id: string };
  return {
    provider: "razorpay" as const,
    keyId,
    razorpayOrderId: data.id,
    amount,
  };
}

export function createRazorpayOrder(order: Order) {
  return createRazorpayPayment({
    amount: order.total,
    receipt: order.id,
    notes: { email: order.customerEmail, name: order.customerName },
  });
}

/** Razorpay signs order_id|payment_id with the key secret; anything else is forged. */
export function verifyRazorpaySignature(input: {
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
}) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId } = input;
  const signature = input.razorpay_signature || "";
  if (!secret || !orderId || !paymentId || !signature) return false;
  const expected = createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
