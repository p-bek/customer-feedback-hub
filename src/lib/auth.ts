import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { can, type Capability } from "./rbac";
import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, organizations, type User } from "@/db/schema";
import { verifyPassword } from "./password";

const COOKIE = "cfh_session";
const MAX_AGE_S = 60 * 60 * 24 * 7; // 7 days

function secret(): string {
  return (
    process.env.AUTH_SECRET ??
    "dev-insecure-secret-change-me-in-production-please-1234567890"
  );
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function encode(userId: string, exp: number): string {
  const body = `${userId}.${exp}`;
  return `${Buffer.from(body).toString("base64url")}.${sign(body)}`;
}

function decode(token: string): { userId: string } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [b64, sig] = parts;
  let body: string;
  try {
    body = Buffer.from(b64, "base64url").toString("utf8");
  } catch {
    return null;
  }
  const expectedSig = sign(body);
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const [userId, expStr] = body.split(".");
  const exp = Number(expStr);
  if (!userId || !exp || Date.now() > exp) return null;
  return { userId };
}

export type SessionUser = Pick<
  User,
  "id" | "orgId" | "name" | "email" | "role"
> & { orgName: string };

/** Read & validate the current session, returning the user (or null). */
export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  const decoded = decode(token);
  if (!decoded) return null;

  const row = db
    .select({
      id: users.id,
      orgId: users.orgId,
      name: users.name,
      email: users.email,
      role: users.role,
      orgName: organizations.name,
    })
    .from(users)
    .innerJoin(organizations, eq(users.orgId, organizations.id))
    .where(eq(users.id, decoded.userId))
    .get();

  return row ?? null;
}

/** Returns the session user or redirects to /login. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

/** Requires a capability or redirects to the dashboard. */
export async function requireCapability(
  cap: Capability,
): Promise<SessionUser> {
  const user = await requireUser();
  if (!can(user.role, cap)) redirect("/");
  return user;
}

export async function setSessionCookie(userId: string) {
  const exp = Date.now() + MAX_AGE_S * 1000;
  const store = await cookies();
  store.set(COOKIE, encode(userId, exp), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_S,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(COOKIE);
}

/** Verify email + password against the DB; returns the user id or null. */
export function authenticate(email: string, password: string): string | null {
  const row = db
    .select()
    .from(users)
    .where(eq(users.email, email.toLowerCase().trim()))
    .get();
  if (!row) return null;
  if (!verifyPassword(password, row.passwordHash)) return null;
  return row.id;
}
