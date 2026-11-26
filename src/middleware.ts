import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyJwtToken, COOKIE_NAME_PROD, COOKIE_NAME_DEV } from "./lib/auth";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. CSRF Origin Check on State-Changing API Mutations (skip Stripe webhook signature endpoint)
  const method = req.method.toUpperCase();
  if (
    ["POST", "PUT", "PATCH", "DELETE"].includes(method) &&
    pathname.startsWith("/api/") &&
    !pathname.startsWith("/api/webhook")
  ) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("host");

    if (origin && host) {
      const originHost = origin.replace(/^https?:\/\//, "");
      if (originHost !== host) {
        return new NextResponse(
          JSON.stringify({ error: "CSRF origin mismatch: Request rejected by Veylora Security Guard" }),
          {
            status: 403,
            headers: { "Content-Type": "application/json" },
          }
        );
      }
    }
  }

  // 2. Token Extraction
  const token =
    req.cookies.get(COOKIE_NAME_PROD)?.value ||
    req.cookies.get(COOKIE_NAME_DEV)?.value ||
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  const payload = token ? await verifyJwtToken(token) : null;

  // 3. Private API Route Protection: /api/crm/* MUST have Admin JWT verification
  if (pathname.startsWith("/api/crm")) {
    if (!payload) {
      return new NextResponse(
        JSON.stringify({ error: "Unauthorized: Valid JWT token required for /api/crm/*" }),
        {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }
      );
    }
    if (payload.role !== "admin") {
      return new NextResponse(
        JSON.stringify({ error: "Forbidden: Admin privileges required for /api/crm/*" }),
        {
          status: 403,
          headers: { "Content-Type": "application/json" },
        }
      );
    }
  }

  // 4. Route Protection: /dashboard/user, /dashboard/admin, and /admin/*
  const isUserDashboard = pathname.startsWith("/dashboard/user");
  const isAdminDashboard = pathname.startsWith("/dashboard/admin") || pathname.startsWith("/admin");
  const isAuthPage = pathname === "/login" || pathname === "/signup";

  // If user is already authenticated and visits /login or /signup, redirect to dashboard
  if (isAuthPage && payload) {
    const target = payload.role === "admin" ? "/dashboard/admin" : "/dashboard/user";
    return NextResponse.redirect(new URL(target, req.url));
  }

  // If accessing any dashboard without valid token, redirect to /login
  if ((isUserDashboard || isAdminDashboard) && !payload) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Admin Route Restriction: User trying to open /dashboard/admin MUST be redirected to /dashboard/user
  if (isAdminDashboard && payload?.role !== "admin") {
    return NextResponse.redirect(new URL("/dashboard/user?error=admin_required", req.url));
  }

  // 4. Create response and apply stringent security headers
  const res = NextResponse.next();

  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-XSS-Protection", "1; mode=block");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  res.headers.set(
    "Content-Security-Policy",
    process.env.NODE_ENV === "production"
      ? "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https: blob:; media-src 'self' blob:; connect-src 'self' http://localhost:8000 http://127.0.0.1:8000 https: ws: wss:; frame-ancestors 'none';"
      : "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https: blob:; media-src 'self' blob:; connect-src 'self' http://localhost:8000 http://127.0.0.1:8000 https: ws: wss:; frame-ancestors 'none';"
  );

  return res;
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/admin/:path*",
    "/login",
    "/signup",
    "/api/:path*",
  ],
};
