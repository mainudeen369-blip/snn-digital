import { NextResponse } from "next/server";
import {
  credentialsMatch,
  setAdminSession,
  usingDefaultAdminSecrets,
} from "@/lib/auth";

export async function POST(request: Request) {
  const body = (await request.json()) as { email?: string; password?: string };
  const email = body.email ?? "";
  const password = body.password ?? "";

  if (!credentialsMatch(email, password)) {
    return NextResponse.json({ error: "Invalid admin login" }, { status: 401 });
  }

  await setAdminSession(email.trim().toLowerCase());
  return NextResponse.json({
    ok: true,
    usingDefaults: usingDefaultAdminSecrets(),
  });
}
