// src/lib/authUtils.ts

export type UserRole = "STUDENT" | "TEACHER" | "ADMIN" | "USER";

export function getRouteOwner(pathname: string): UserRole | "COMMON" | null {
  // 1. Common Protected Routes (Any authenticated user)
  if (
    pathname.startsWith("/dashboard/settings") ||
    pathname.startsWith("/my-profile") ||
    pathname.startsWith("/change-password")
  ) {
    return "COMMON";
  }

  // 2. Role-Specific Routes
  if (pathname.startsWith("/teacher")) return "TEACHER";
  if (pathname.startsWith("/admin")) return "ADMIN";
  if (pathname.startsWith("/checkout")) return "STUDENT";

  // Covers "/dashboard", "/dashboard/my-courses", "/dashboard/my-invoices", etc.
  if (pathname.startsWith("/dashboard")) return "STUDENT";

  // 3. Public Routes
  return null;
}

export function getDefaultDashboardRoute(role?: string | null): string {
  switch (role?.toUpperCase()) {
    case "TEACHER":
      return "/teacher/dashboard";
    case "ADMIN":
      return "/admin/dashboard";
    case "STUDENT":
    default:
      return "/dashboard";
  }
}

/**
 * Ensures redirect/callbackUrl targets are strictly same-origin relative paths
 * to prevent open-redirect vulnerabilities.
 */
export function sanitizeRedirectUrl(
  rawUrl: string | null | undefined,
  fallback = "/dashboard",
): string {
  if (!rawUrl) return fallback;
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  return trimmed;
}
