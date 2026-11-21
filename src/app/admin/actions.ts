"use server";

import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  createSessionToken,
} from "@/lib/session";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const attempts = new Map<string, { count: number; since: number }>();

function tooManyAttempts(ip: string): boolean {
  const now = Date.now();
  const entry = attempts.get(ip);
  if (!entry || now - entry.since > WINDOW_MS) {
    attempts.set(ip, { count: 1, since: now });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_ATTEMPTS;
}

function safeEqual(a: string, b: string): boolean {
  const hash = (s: string) => crypto.createHash("sha256").update(s).digest();
  return crypto.timingSafeEqual(hash(a), hash(b));
}

const cookiePath = () => process.env.NEXT_PUBLIC_BASE_PATH || "/";

export async function login(
  _prev: { error: string } | null,
  form: FormData,
): Promise<{ error: string }> {
  const h = headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  if (tooManyAttempts(ip)) {
    return { error: "Too many attempts. Try again in 15 minutes." };
  }

  const expectedUser = process.env.ADMIN_USERNAME;
  const expectedPass = process.env.ADMIN_PASSWORD;
  if (!expectedUser || !expectedPass) {
    return { error: "Admin login is not configured on the server." };
  }
  const username = String(form.get("username") ?? "");
  const password = String(form.get("password") ?? "");
  if (!safeEqual(username, expectedUser) || !safeEqual(password, expectedPass)) {
    return { error: "Wrong username or password." };
  }

  attempts.delete(ip);
  cookies().set(SESSION_COOKIE, await createSessionToken(username), {
    httpOnly: true,
    sameSite: "lax",
    secure: h.get("x-forwarded-proto") === "https",
    path: cookiePath(),
    maxAge: SESSION_MAX_AGE,
  });
  redirect("/admin");
}

export async function logout() {
  cookies().set(SESSION_COOKIE, "", { path: cookiePath(), maxAge: 0 });
  redirect("/admin/login");
}
