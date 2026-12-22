import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { StoreConfigSchema } from "@/lib/store/schema";
import {
  getStoreConfig,
  saveStoreConfig,
  storeDriver,
} from "@/lib/store/repository";
import { paymentReadiness } from "@/lib/payments";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const config = await getStoreConfig();
    return NextResponse.json({
      ...config,
      meta: {
        driver: storeDriver(),
        payments: paymentReadiness(),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Store unavailable";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const current = await getStoreConfig();
    const parsed = StoreConfigSchema.parse({
      ...body,
      orders: current.orders,
      schemaVersion: current.schemaVersion,
    });
    const saved = await saveStoreConfig(parsed);
    return NextResponse.json(saved);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid store data";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
