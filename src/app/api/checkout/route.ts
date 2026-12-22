import { NextResponse } from "next/server";
import {
  createRazorpayOrder,
  resolvePaymentProvider,
  type CheckoutInput,
} from "@/lib/payments";
import { addStoreOrder, getStoreConfig } from "@/lib/store/repository";
import type { Order } from "@/lib/store/schema";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CheckoutInput;
    if (!body.customerName || !body.customerEmail || !body.items?.length) {
      return NextResponse.json(
        { error: "Name, email and cart items are required" },
        { status: 400 },
      );
    }

    const config = await getStoreConfig();
    const items = body.items.map((item) => {
      const product = config.products.find(
        (entry) => entry.id === item.productId && entry.active,
      );
      if (!product) throw new Error("A product in the cart is no longer available");
      if (product.stock < item.qty) {
        throw new Error(`${product.name} does not have enough stock`);
      }
      return {
        productId: product.id,
        name: product.name,
        price: product.price,
        qty: item.qty,
      };
    });

    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const shippingRule = config.shipping[0];
    const shipping =
      shippingRule?.freeAbove && subtotal >= shippingRule.freeAbove
        ? 0
        : shippingRule?.fee ?? 0;

    const order: Order = {
      id: `ORD-${Date.now().toString().slice(-8)}`,
      createdAt: new Date().toISOString(),
      customerName: body.customerName,
      customerEmail: body.customerEmail,
      customerPhone: body.customerPhone,
      address: body.address,
      items,
      subtotal,
      shipping,
      total: subtotal + shipping,
      status: "pending_payment",
      paymentProvider: resolvePaymentProvider(config),
    };

    const provider = order.paymentProvider;
    if (provider === "razorpay") {
      const payment = await createRazorpayOrder(order);
      order.paymentRef = payment.razorpayOrderId;
      await addStoreOrder(order);
      return NextResponse.json({ order, payment });
    }

    order.status = "paid";
    order.paymentRef = `MOCK-${order.id}`;
    await addStoreOrder(order);
    return NextResponse.json({
      order,
      payment: { provider: "mock", mockPaid: true },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Checkout failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
