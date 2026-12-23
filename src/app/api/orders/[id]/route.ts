import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import {
  deleteStoreOrder,
  getStoreConfig,
  updateStoreOrder,
} from "@/lib/store/repository";
import type { Order } from "@/lib/store/schema";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json()) as Partial<Order>;
  const config = await getStoreConfig();
  const existing = config.orders.find((order) => order.id === id);
  if (!existing) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const saved = await updateStoreOrder(id, {
    status: body.status ?? existing.status,
    paymentRef: body.paymentRef ?? existing.paymentRef,
  });
  return NextResponse.json(saved.orders.find((order) => order.id === id));
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const config = await getStoreConfig();
  const existing = config.orders.find((order) => order.id === id);
  if (!existing) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  await deleteStoreOrder(id);
  return NextResponse.json({ ok: true, id });
}
