// src/proxy.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  getRouteOwner,
  getDefaultDashboardRoute,
  UserRole,
} from "./lib/authUtils";

const authRoutes = ["/login", "/register", "/forgot-password"];

function clearAuthCookies(response: NextResponse) {
  response.cookies.delete("better-auth.session_token");
  response.cookies.delete("__Secure-better-auth.session_token");
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const sessionCookie =
    request.cookies.get("better-auth.session_token")?.value ||
    request.cookies.get("__Secure-better-auth.session_token")?.value;

  const routeOwner = getRouteOwner(pathname);
  const isAuthRoute = authRoutes.some((route) => pathname.startsWith(route));

  // Scenario A: Unauthenticated user trying to access any protected route
  if (routeOwner !== null && !sessionCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  // Scenario B: Cookie is present on an auth route or protected route — verify live session
  if (sessionCookie && (isAuthRoute || routeOwner !== null)) {
    let userRole: UserRole | null = null;
    let sessionInvalidReason: "deactivated" | "session_expired" | null = null;

    try {
      const baseUrl = (
        process.env.BACKEND_URL ||
        process.env.NEXT_PUBLIC_API_BASE_URL ||
        (process.env.NODE_ENV === "production"
          ? "https://aims-nation-backend.vercel.app"
          : "http://localhost:5000")
      ).replace(/\/$/, "");

      const sessionResponse = await fetch(`${baseUrl}/api/auth/get-session`, {
        headers: { cookie: request.headers.get("cookie") || "" },
        cache: "no-store",
      });

      if (sessionResponse.ok) {
        const sessionData = await sessionResponse.json();
        const role = sessionData?.user?.role;
        if (sessionData?.user && role) {
          userRole = String(role).toUpperCase() as UserRole;
        } else {
          sessionInvalidReason = "session_expired";
        }
      } else {
        const errBody = await sessionResponse.json().catch(() => null);
        const msg = String(errBody?.message || "");
        sessionInvalidReason = /deactivat/i.test(msg)
          ? "deactivated"
          : "session_expired";
      }
    } catch (error) {
      console.error("Proxy Auth Fetch Error:", error);
      sessionInvalidReason = "session_expired";
    }

    // Stale, expired, or soft-deleted session: clear cookie and never loop on auth routes
    if (!userRole) {
      if (isAuthRoute) {
        const response = NextResponse.next();
        clearAuthCookies(response);
        return response;
      }

      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
      if (sessionInvalidReason) {
        loginUrl.searchParams.set("reason", sessionInvalidReason);
      }
      const response = NextResponse.redirect(loginUrl);
      clearAuthCookies(response);
      return response;
    }

    // Authenticated user visiting an auth route -> send to their role dashboard
    if (isAuthRoute) {
      const defaultRoute = getDefaultDashboardRoute(userRole);
      return NextResponse.redirect(new URL(defaultRoute, request.url));
    }

    // Authenticated user visiting a role-specific protected route
    if (routeOwner !== null && routeOwner !== "COMMON") {
      // Redirect Teacher/Admin landing on "/dashboard" to their own portal
      if (
        (pathname === "/dashboard" || pathname === "/dashboard/") &&
        userRole !== "STUDENT"
      ) {
        return NextResponse.redirect(
          new URL(getDefaultDashboardRoute(userRole), request.url),
        );
      }

      const normalizedOwner =
        routeOwner === "STUDENT" && userRole === "USER" ? "USER" : routeOwner;

      if (normalizedOwner !== userRole) {
        console.warn(
          `[SECURITY] Blocked access to ${pathname}. Expected ${routeOwner}, got ${userRole}`,
        );
        return NextResponse.rewrite(new URL("/404", request.url));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
