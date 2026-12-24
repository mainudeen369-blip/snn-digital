import { NextResponse } from "next/server";
import { notify } from "@/lib/notifications";
import {
  createRazorpayOrder,
  resolvePaymentProvider,
  STRIPE_NOT_READY,
  type CheckoutInput,
} from "@/lib/payments";
import { getStoreConfig, mutateStore } from "@/lib/store/repository";
import { formatINR, shippingAmount, type Order } from "@/lib/store/schema";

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
    const shippingRule =
      config.shipping.find((rule) => rule.id === body.shippingRuleId) ||
      config.shipping[0];
    if (config.shipping.length > 0 && !shippingRule) {
      throw new Error("Select a valid shipping method");
    }
    const shipping = shippingAmount(shippingRule, subtotal);

    const order: Order = {
      id: `ORD-${Date.now().toString().slice(-8)}${Math.random().toString(36).slice(2, 4).toUpperCase()}`,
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

    // Stock is checked again under the store lock in case someone else just bought it.
    const placeOrder = () =>
      mutateStore((latest) => {
        latest.products = latest.products.map((product) => {
          const line = items.find((item) => item.productId === product.id);
          if (!line) return product;
          if (product.stock < line.qty) {
            throw new Error(`${product.name} does not have enough stock`);
          }
          return { ...product, stock: product.stock - line.qty };
        });
        latest.orders = [order, ...latest.orders];
        notify(latest, {
          audience: "admin",
          title: order.status === "paid" ? "New order" : "New order awaiting payment",
          body: `${order.id} · ${order.customerName} · ${formatINR(order.total)}`,
          link: "orders",
        });
      });

    const provider = order.paymentProvider;
    if (provider === "stripe") throw new Error(STRIPE_NOT_READY);
    if (provider === "razorpay") {
      const payment = await createRazorpayOrder(order);
      order.paymentRef = payment.razorpayOrderId;
      await placeOrder();
      return NextResponse.json({ order, payment });
    }

    order.status = "paid";
    order.paymentRef = `MOCK-${order.id}`;
    await placeOrder();
    return NextResponse.json({
      order,
      payment: { provider: "mock", mockPaid: true },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Checkout failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
