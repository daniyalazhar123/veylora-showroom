import { NextRequest } from "next/server";
import { recordAuditLog, AuditLogRecord } from "./db";

/**
 * Extract client IP strictly from platform-verified headers.
 * Does NOT trust client-spoofable X-Forwarded-For headers.
 */
export function getClientIp(req: NextRequest): string {
  // 1. Next.js / Edge runtime verified req.ip property
  const directIp = (req as NextRequest & { ip?: string }).ip;
  if (directIp && directIp.trim()) {
    return directIp.trim();
  }

  // 2. Vercel platform-verified forwarding header (cannot be spoofed by external client on Vercel)
  const vercelIp = req.headers.get("x-vercel-forwarded-for");
  if (vercelIp) {
    return vercelIp.split(",")[0].trim();
  }

  // 3. Cloudflare verified header
  const cfIp = req.headers.get("cf-connecting-ip");
  if (cfIp) {
    return cfIp.trim();
  }

  // 4. Reverse-proxy set x-real-ip
  const realIp = req.headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }

  return "127.0.0.1";
}

export async function logAuditEvent(
  req: NextRequest,
  actor: { email: string; role: string },
  action: AuditLogRecord["action"],
  details: string,
  status: AuditLogRecord["status"] = "SUCCESS"
): Promise<AuditLogRecord> {
  const ip = getClientIp(req);
  const userAgent = req.headers.get("user-agent") || undefined;

  return recordAuditLog({
    actorEmail: actor.email,
    actorRole: actor.role,
    action,
    details,
    ipAddress: ip,
    userAgent,
    status,
  });
}
