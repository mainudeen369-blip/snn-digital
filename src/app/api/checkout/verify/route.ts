import { NextResponse } from "next/server";
import { notify } from "@/lib/notifications";
import { verifyRazorpaySignature } from "@/lib/payments";
import { mutateStore } from "@/lib/store/repository";
import { formatINR } from "@/lib/store/schema";

export const dynamic = "force-dynamic";

/** Marks a Razorpay order paid once the payment signature checks out. */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      orderId?: string;
      razorpay_order_id?: string;
      razorpay_payment_id?: string;
      razorpay_signature?: string;
    };
    if (!body.orderId || !verifyRazorpaySignature(body)) {
      return NextResponse.json({ error: "Payment could not be verified" }, { status: 400 });
    }
    await mutateStore((config) => {
      const order = config.orders.find((entry) => entry.id === body.orderId);
      if (!order) throw new Error("Order not found");
      // A retried confirmation for the same payment is fine.
      if (order.status === "paid" && order.paymentRef === body.razorpay_payment_id) return;
      if (order.status !== "pending_payment" || order.paymentRef !== body.razorpay_order_id) {
        throw new Error("This payment does not belong to this order");
      }
      order.status = "paid";
      order.paymentRef = body.razorpay_payment_id;
      notify(config, {
        audience: "admin",
        title: "Order paid",
        body: `${order.id} · ${order.customerName} paid ${formatINR(order.total)} by Razorpay.`,
        link: "orders",
      });
    });
    return NextResponse.json({ paid: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not confirm payment";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
