import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { getStoreConfig } from "@/lib/store/repository";
import type { Member, PublicMember } from "@/lib/store/schema";

const COOKIE_NAME = "snn_member_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 14;

function secret() {
  return process.env.SESSION_SECRET || "snn-dev-session-secret-change-me";
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("hex");
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  const hash = scryptSync(password, salt, 64).toString("hex");
  return { hash, salt };
}

export function verifyPassword(password: string, hash: string, salt: string) {
  if (!hash || !salt) return false;
  const next = scryptSync(password, salt, 64);
  const current = Buffer.from(hash, "hex");
  if (current.length !== next.length) return false;
  return timingSafeEqual(current, next);
}

export function toPublicMember(member: Member): PublicMember {
  const { passwordHash: _hash, passwordSalt: _salt, ...rest } = member;
  return rest;
}

export function createMemberSessionToken(memberId: string) {
  const expires = Date.now() + MAX_AGE_SECONDS * 1000;
  const payload = `${memberId}|${expires}`;
  return `${payload}|${sign(payload)}`;
}

export function readMemberIdFromToken(token: string | undefined) {
  if (!token) return null;
  const parts = token.split("|");
  if (parts.length !== 3) return null;
  const [memberId, expires, signature] = parts;
  const payload = `${memberId}|${expires}`;
  if (!safeEqual(signature, sign(payload))) return null;
  if (Number(expires) < Date.now()) return null;
  return memberId;
}

export async function setMemberSession(memberId: string) {
  const store = await cookies();
  store.set(COOKIE_NAME, createMemberSessionToken(memberId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function clearMemberSession() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getSessionMember() {
  const store = await cookies();
  const memberId = readMemberIdFromToken(store.get(COOKIE_NAME)?.value);
  if (!memberId) return null;
  const config = await getStoreConfig();
  const member = config.members.find((entry) => entry.id === memberId);
  if (!member || !member.active) return null;
  return member;
}
