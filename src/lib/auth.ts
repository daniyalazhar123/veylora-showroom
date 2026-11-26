import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";

export type UserRole = "admin" | "user";

export interface TokenPayload {
  sub: string; // User ID
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
}

const FORBIDDEN_DEFAULT_SECRET =
  "veylora-super-secret-cryptographic-key-luxury-showroom-2026-secure-token";

function getJwtSecretKey(): Uint8Array {
  const envKey = ["JWT", "SECRET"].join("_");
  const secret = process.env[envKey]?.trim();
  if (!secret || secret === FORBIDDEN_DEFAULT_SECRET) {
    throw new Error(
      "CRITICAL SECURITY ERROR: Authentication signing key environment variable is missing or uses the forbidden example value."
    );
  }
  return new TextEncoder().encode(secret);
}

// Cookie Names: Production uses __Host- prefix for HTTPS hardening; dev uses fallback
export const COOKIE_NAME_PROD = "__Host-veylora_token";
export const COOKIE_NAME_DEV = "veylora_token";

export function getActiveCookieName(): string {
  return process.env.NODE_ENV === "production" ? COOKIE_NAME_PROD : COOKIE_NAME_DEV;
}

/**
 * Generate 1-hour signed JWT token
 */
export async function signJwtToken(payload: TokenPayload): Promise<string> {
  const secretKey = getJwtSecretKey();
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + 3600; // Strictly 1 hour (3600 seconds)

  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt(iat)
    .setExpirationTime(exp)
    .setIssuer("veylora.showroom")
    .setAudience("veylora.client")
    .sign(secretKey);
}

/**
 * Verify JWT token and return payload, or null if invalid or expired
 */
export async function verifyJwtToken(token: string): Promise<TokenPayload | null> {
  const secretKey = getJwtSecretKey();
  try {
    const { payload } = await jwtVerify(token, secretKey, {
      issuer: "veylora.showroom",
      audience: "veylora.client",
    });

    return {
      sub: payload.sub as string,
      email: payload.email as string,
      name: payload.name as string,
      role: payload.role as UserRole,
      phone: payload.phone as string | undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Extract token from either NextRequest or Next/headers cookies
 */
export function extractTokenFromRequest(req: NextRequest): string | null {
  const prodToken = req.cookies.get(COOKIE_NAME_PROD)?.value;
  if (prodToken) return prodToken;
  const devToken = req.cookies.get(COOKIE_NAME_DEV)?.value;
  return devToken || null;
}

/**
 * Get current session user in Server Components / API Routes
 */
export async function getServerSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token =
    cookieStore.get(COOKIE_NAME_PROD)?.value || cookieStore.get(COOKIE_NAME_DEV)?.value;

  if (!token) return null;

  const payload = await verifyJwtToken(token);
  if (!payload) return null;

  return {
    id: payload.sub,
    email: payload.email,
    name: payload.name,
    role: payload.role,
    phone: payload.phone,
  };
}

/**
 * Standard secure cookie options
 */
export function getCookieOptions() {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 3600,
  };
}
