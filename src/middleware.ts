import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  canAccessRoute,
  getDefaultDashboardPath,
  normalizeRole,
} from "@/lib/saas/rbac";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isDashboardRoute = pathname.startsWith("/dashboard");
  const isPartnerRoute = pathname.startsWith("/partner");
  const isAdminRoute = pathname.startsWith("/admin");

  if (!isDashboardRoute && !isPartnerRoute && !isAdminRoute) {
    return NextResponse.next();
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key || !url.startsWith("http") || url.includes("your-project-id")) {
    return NextResponse.next();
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
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const rawRole = profile?.role ?? "customer";
  const saasRole = normalizeRole(rawRole);

  // Protect /dashboard/* strictly with 5-role SaaS RBAC
  if (isDashboardRoute) {
    if (!saasRole) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("error", "unauthorized_role");
      return NextResponse.redirect(loginUrl);
    }

    if (!canAccessRoute(saasRole, pathname)) {
      const fallbackUrl = request.nextUrl.clone();
      fallbackUrl.pathname = getDefaultDashboardPath(saasRole);
      fallbackUrl.searchParams.set("denied", "1");
      return NextResponse.redirect(fallbackUrl);
    }
  }

  // Legacy /admin/* route guard
  if (isAdminRoute && saasRole !== "super_admin") {
    const unauthorizedUrl = request.nextUrl.clone();
    unauthorizedUrl.pathname = "/login";
    unauthorizedUrl.searchParams.set("error", "admin_only");
    return NextResponse.redirect(unauthorizedUrl);
  }

  // Legacy /partner/* route guard
  if (
    isPartnerRoute &&
    saasRole !== "franchise_owner" &&
    saasRole !== "center_staff" &&
    saasRole !== "super_admin" &&
    saasRole !== "ho_staff"
  ) {
    const unauthorizedUrl = request.nextUrl.clone();
    unauthorizedUrl.pathname = "/login";
    unauthorizedUrl.searchParams.set("error", "partner_only");
    return NextResponse.redirect(unauthorizedUrl);
  }

  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/partner/:path*", "/admin/:path*"],
};
