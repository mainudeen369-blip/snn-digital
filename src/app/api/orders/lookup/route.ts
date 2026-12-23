import { NextResponse } from "next/server";
import { getStoreConfig } from "@/lib/store/repository";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string };
    const email = body.email?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const config = await getStoreConfig();
    const orders = config.orders
      .filter((order) => order.customerEmail.trim().toLowerCase() === email)
      .map((order) => ({
        id: order.id,
        createdAt: order.createdAt,
        items: order.items
          .map((item) => `${item.name} × ${item.qty}`)
          .join(", "),
        total: order.total,
        status: order.status,
      }));

    return NextResponse.json({ orders });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Lookup failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
