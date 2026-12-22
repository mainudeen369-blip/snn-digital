import { NextResponse } from "next/server";
import { getStoreConfig, storeDriver } from "@/lib/store/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const config = await getStoreConfig();
    return NextResponse.json({
      ok: true,
      driver: storeDriver(),
      products: config.products.length,
      orders: config.orders.length,
      updatedAt: config.updatedAt,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Health check failed";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
