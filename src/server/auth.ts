import { cache } from "react";
import { cookies, headers } from "next/headers";
import { eq } from "drizzle-orm";
import {
  SESSION_COOKIE_NAME,
  type SessionPayload,
  type SessionRole,
  signSessionToken,
  verifySessionToken,
} from "@/lib/session-token";
import { ensureDbReady } from "./db/bootstrap";
import { getDb } from "./db";
import { users } from "./db/schema";

export {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
  type SessionPayload,
  type SessionRole,
};

export interface SessionUser {
  id: number;
  name: string;
  username: string;
  role: SessionRole;
  institution: string;
}

export async function setSessionCookie(
  payload: SessionPayload,
  rememberMe = true
): Promise<void> {
  const token = await signSessionToken(payload);
  const store = await cookies();
  const hdrs = await headers();
  const isHttps = hdrs.get("x-forwarded-proto") === "https";
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isHttps,
    ...(rememberMe ? { maxAge: 60 * 60 * 24 * 7 } : {}),
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE_NAME);
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const rawToken = store.get(SESSION_COOKIE_NAME)?.value;
  const verified = await verifySessionToken(rawToken);
  if (!verified) return null;

  await ensureDbReady();
  const db = getDb();
  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      role: users.role,
      institution: users.institution,
      isActive: users.isActive,
    })
    .from(users)
    .where(eq(users.id, verified.userId))
    .limit(1);

  if (!user || !user.isActive) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
    institution: user.institution,
  };
});
