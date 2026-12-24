import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import {
  adminStoreView,
  normalizeStore,
  preservePrivateCollections,
  publicStoreView,
} from "@/lib/store/normalize";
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
    const admin = await isAdminRequest();
    const payload = admin ? adminStoreView(config) : publicStoreView(config);
    return NextResponse.json({
      ...payload,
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
    const parsed = normalizeStore({
      ...current,
      ...body,
      brand: { ...current.brand, ...(body.brand || {}) },
      payment: { ...current.payment, ...(body.payment || {}) },
      auth: { ...current.auth, ...(body.auth || {}) },
      referral: { ...current.referral, ...(body.referral || {}) },
      content: { ...current.content, ...(body.content || {}) },
      partnerPreview: { ...current.partnerPreview, ...(body.partnerPreview || {}) },
      orders: Array.isArray(body.orders) ? body.orders : current.orders,
      schemaVersion: current.schemaVersion,
    });
    const saved = await saveStoreConfig(preservePrivateCollections(current, parsed));
    return NextResponse.json(adminStoreView(saved));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid store data";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
