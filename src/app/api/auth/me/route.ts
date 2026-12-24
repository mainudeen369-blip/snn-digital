import { NextResponse } from "next/server";
import { getSessionMember, toPublicMember } from "@/lib/member-auth";
import { memberNotifications } from "@/lib/notifications";
import { getStoreConfig } from "@/lib/store/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const member = await getSessionMember();
  if (!member) {
    return NextResponse.json({ authenticated: false, member: null });
  }
  const config = await getStoreConfig();
  const unreadNotifications = memberNotifications(config, member.id).filter(
    (entry) => !entry.read,
  ).length;
  return NextResponse.json({
    authenticated: true,
    member: toPublicMember(member),
    unreadNotifications,
  });
}
