import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "sarojo_admin_session";
export const DEFAULT_ADMIN_EMAIL = "admin@guguaktabeksarojo.id";
export const DEFAULT_ADMIN_PASSWORD = "sarojo2027";
export const DEFAULT_ADMIN_NAME = "Wali Nagari & Tim KKN Tapak Koto";

function getSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || "sarojo-nagari-2027-secret-key";
}

export function hashPassword(password: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(password)
    .digest("hex");
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const computed = hashPassword(password);
  try {
    return crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(storedHash));
  } catch {
    return false;
  }
}

export interface AdminSessionPayload {
  email: string;
  name: string;
  role: string;
  exp: number;
}

export function createSessionToken(payload: Omit<AdminSessionPayload, "exp">): string {
  const data: AdminSessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const encoded = Buffer.from(JSON.stringify(data)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): AdminSessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");

  try {
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) {
      return null;
    }
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as AdminSessionPayload;
    if (!parsed.exp || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
