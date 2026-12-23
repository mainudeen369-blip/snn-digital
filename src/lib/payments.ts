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

export async function createRazorpayOrder(order: Order) {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    throw new Error("Razorpay keys are not configured");
  }

  const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: Math.round(order.total * 100),
      currency: "INR",
      receipt: order.id,
      notes: {
        email: order.customerEmail,
        name: order.customerName,
      },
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
    amount: Math.round(order.total * 100),
  };
}
