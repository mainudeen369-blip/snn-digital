import { NextResponse } from "next/server";
import { isAdminRequest, usingDefaultAdminSecrets } from "@/lib/auth";
import { storeDriver } from "@/lib/store/repository";
import { paymentReadiness } from "@/lib/payments";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    authenticated: await isAdminRequest(),
    usingDefaults: usingDefaultAdminSecrets(),
    driver: storeDriver(),
    payments: paymentReadiness(),
  });
}
