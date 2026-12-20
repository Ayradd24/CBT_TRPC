import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "myapp_session";

export type SessionRole = "super_admin" | "admin" | "peserta";

export interface SessionPayload {
  userId: number;
  role: SessionRole;
}

function getSecretKey(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ?? "dev-quiz-app-secret-key-min-32-chars-2026";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(payload.userId))
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string | undefined
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    const userId = Number(payload.sub);
    const role: SessionRole | null =
      payload.role === "super_admin"
        ? "super_admin"
        : payload.role === "admin"
          ? "admin"
          : payload.role === "peserta"
            ? "peserta"
            : null;
    if (!Number.isInteger(userId) || userId <= 0 || !role) return null;
    return { userId, role };
  } catch {
    return null;
  }
}
