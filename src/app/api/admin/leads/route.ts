import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/auth";
import { adminDeleteLead, adminSaveLead } from "@/lib/referral-engine";
import type { LeadRecord } from "@/lib/store/schema";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as Partial<LeadRecord> & {
      name?: string;
      phone?: string;
    };
    if (!body.name?.trim() || !body.phone?.trim()) {
      return NextResponse.json({ error: "Lead name and phone are required" }, { status: 400 });
    }
    const lead = await adminSaveLead({
      id: body.id,
      name: body.name,
      phone: body.phone,
      email: body.email,
      packageInterest: body.packageInterest,
      notes: body.notes,
      status: body.status,
    });
    return NextResponse.json({ lead });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save lead";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await request.json()) as { id?: string };
    if (!body.id) {
      return NextResponse.json({ error: "Lead id is required" }, { status: 400 });
    }
    await adminDeleteLead(body.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not delete lead";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
