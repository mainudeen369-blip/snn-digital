import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "snn_admin_session";
const MAX_AGE_SECONDS = 60 * 60 * 12;

function secret() {
  return process.env.SESSION_SECRET || "snn-dev-session-secret-change-me";
}

export function adminEmail() {
  return (process.env.ADMIN_EMAIL || "admin@snndigital.local").trim().toLowerCase();
}

export function adminPassword() {
  return process.env.ADMIN_PASSWORD || "ChangeMe-SNN-Admin";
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

export function createSessionToken(email: string) {
  const expires = Date.now() + MAX_AGE_SECONDS * 1000;
  const payload = `${email}|${expires}`;
  return `${payload}|${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined) {
  if (!token) return false;
  const parts = token.split("|");
  if (parts.length !== 3) return false;
  const [email, expires, signature] = parts;
  const payload = `${email}|${expires}`;
  if (!safeEqual(signature, sign(payload))) return false;
  if (Number(expires) < Date.now()) return false;
  return email === adminEmail();
}

export function credentialsMatch(email: string, password: string) {
  return (
    email.trim().toLowerCase() === adminEmail() &&
    safeEqual(password, adminPassword())
  );
}

export async function isAdminRequest() {
  const store = await cookies();
  return verifySessionToken(store.get(COOKIE_NAME)?.value);
}

export async function setAdminSession(email: string) {
  const store = await cookies();
  store.set(COOKIE_NAME, createSessionToken(email), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function clearAdminSession() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export function usingDefaultAdminSecrets() {
  return !process.env.ADMIN_PASSWORD || !process.env.SESSION_SECRET;
}
