import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  canAccessRoute,
  getDefaultDashboardPath,
  normalizeRole,
} from "@/lib/saas/rbac";

function applySecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isDashboardRoute = pathname.startsWith("/dashboard");
  const isPartnerRoute = pathname.startsWith("/partner");
  const isAdminRoute = pathname.startsWith("/admin");
  const isPortalRoute = pathname.startsWith("/portal");

  if (!isDashboardRoute && !isPartnerRoute && !isAdminRoute && !isPortalRoute) {
    return applySecurityHeaders(NextResponse.next());
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key || !url.startsWith("http") || url.includes("your-project-id")) {
    return applySecurityHeaders(NextResponse.next());
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]
      ) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = isPortalRoute ? "/customer-login" : "/login";
    loginUrl.searchParams.set("redirect", pathname);
    return applySecurityHeaders(NextResponse.redirect(loginUrl));
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const rawRole = profile?.role ?? "customer";
  const saasRole = normalizeRole(rawRole);

  // Protect Customer Portal (/portal/*)
  if (isPortalRoute) {
    if (!saasRole) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/customer-login";
      return applySecurityHeaders(NextResponse.redirect(loginUrl));
    }
    return applySecurityHeaders(response);
  }

  // Protect /dashboard/* strictly with 8-role SaaS RBAC
  if (isDashboardRoute) {
    if (!saasRole || saasRole === "customer") {
      const targetUrl = request.nextUrl.clone();
      targetUrl.pathname = saasRole === "customer" ? "/portal" : "/login";
      if (!saasRole) targetUrl.searchParams.set("error", "unauthorized_role");
      return applySecurityHeaders(NextResponse.redirect(targetUrl));
    }

    if (!canAccessRoute(saasRole, pathname)) {
      const fallbackUrl = request.nextUrl.clone();
      fallbackUrl.pathname = getDefaultDashboardPath(saasRole);
      fallbackUrl.searchParams.set("denied", "1");
      return applySecurityHeaders(NextResponse.redirect(fallbackUrl));
    }
  }

  // Legacy /admin/* route guard
  if (isAdminRoute && saasRole !== "super_admin" && saasRole !== "ho_admin") {
    const unauthorizedUrl = request.nextUrl.clone();
    unauthorizedUrl.pathname = "/login";
    unauthorizedUrl.searchParams.set("error", "admin_only");
    return applySecurityHeaders(NextResponse.redirect(unauthorizedUrl));
  }

  // Legacy /partner/* route guard
  if (
    isPartnerRoute &&
    saasRole !== "franchise_owner" &&
    saasRole !== "franchise_manager" &&
    saasRole !== "franchise_staff" &&
    saasRole !== "super_admin" &&
    saasRole !== "ho_admin" &&
    saasRole !== "ho_staff"
  ) {
    const unauthorizedUrl = request.nextUrl.clone();
    unauthorizedUrl.pathname = "/login";
    unauthorizedUrl.searchParams.set("error", "partner_only");
    return applySecurityHeaders(NextResponse.redirect(unauthorizedUrl));
  }

  return applySecurityHeaders(response);
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/partner/:path*",
    "/admin/:path*",
    "/portal/:path*",
    "/api/v1/:path*",
  ],
};
