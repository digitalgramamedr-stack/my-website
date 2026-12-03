import { NextRequest, NextResponse } from "next/server";
import { createClient as createServerSupabase } from "@/lib/supabase/server";
import { createClient as createAnonClient } from "@supabase/supabase-js";
import { hasPermission, isCenterScopedRole, normalizeRole } from "@/lib/saas/rbac";
import type { CanonicalRole, PermissionCode } from "@/types/saas";

export interface ServerAuthContext {
  userId: string;
  email: string | null;
  fullName: string | null;
  role: CanonicalRole;
  franchiseId: string | null;
  organizationId: string | null;
}

// Simple in-memory sliding-window rate limiter (pair with Upstash Redis in high-scale prod)
const rateBucket = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests = 60, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateBucket.get(key);
  if (!entry || entry.resetAt < now) {
    rateBucket.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count += 1;
  return true;
}

export function apiOk<T>(data: T, meta?: Record<string, unknown>, status = 200) {
  return NextResponse.json(
    {
      ok: true,
      data,
      meta: {
        timestamp: new Date().toISOString(),
        ...meta,
      },
    },
    { status }
  );
}

export function apiError(code: string, message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    {
      ok: false,
      error: {
        code,
        message,
        details: details ?? null,
      },
    },
    { status }
  );
}

/**
 * Resolves authenticated user + authoritative DB role + DB franchise_id.
 * Supports BOTH Web Session Cookies and Mobile App `Authorization: Bearer <jwt>`.
 * NEVER trusts client-supplied role or franchise_id headers.
 */
export async function getServerAuthContext(
  request?: NextRequest
): Promise<ServerAuthContext | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  const authHeader = request?.headers.get("authorization");
  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;

  let supabase;
  let user = null;

  if (bearerToken) {
    supabase = createAnonClient(url, anonKey, {
      global: { headers: { Authorization: `Bearer ${bearerToken}` } },
    });
    const { data } = await supabase.auth.getUser(bearerToken);
    user = data.user;
  } else {
    supabase = await createServerSupabase();
    if (!supabase) return null;
    const { data } = await supabase.auth.getUser();
    user = data.user;
  }

  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, center_id, tenant_id, organization_id, full_name")
    .eq("id", user.id)
    .maybeSingle();

  const role = normalizeRole(profile?.role) ?? "customer";
  let franchiseId: string | null = profile?.center_id || null;

  if (!franchiseId && (role === "franchise_owner" || role === "franchise_manager")) {
    const { data: ownedCenter } = await supabase
      .from("centers")
      .select("id")
      .eq("owner_id", user.id)
      .limit(1)
      .maybeSingle();
    franchiseId = ownedCenter?.id || null;
  }

  return {
    userId: user.id,
    email: user.email || null,
    fullName: profile?.full_name || null,
    role,
    franchiseId,
    organizationId: profile?.organization_id || profile?.tenant_id || null,
  };
}

export async function requirePermission(
  request: NextRequest,
  permission: PermissionCode
): Promise<{ ctx: ServerAuthContext } | { response: NextResponse }> {
  const ip = request.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`${ip}:${request.nextUrl.pathname}`, 120, 60_000)) {
    return {
      response: apiError("RATE_LIMITED", "Too many requests. Please slow down.", 429),
    };
  }

  const ctx = await getServerAuthContext(request);
  if (!ctx) {
    return {
      response: apiError("UNAUTHORIZED", "Authentication required.", 401),
    };
  }

  if (!hasPermission(ctx.role, permission)) {
    return {
      response: apiError(
        "FORBIDDEN",
        `Role '${ctx.role}' lacks required permission '${permission}'.`,
        403
      ),
    };
  }

  return { ctx };
}

/**
 * Enforces strict multi-tenant franchise scoping.
 * Center-scoped users can NEVER query or mutate another franchise's records.
 */
export function enforceFranchiseScope(
  ctx: ServerAuthContext,
  requestedFranchiseId?: string | null
): { franchiseId: string | null } | { error: NextResponse } {
  if (isCenterScopedRole(ctx.role)) {
    if (!ctx.franchiseId) {
      return {
        error: apiError("NO_FRANCHISE_ASSIGNED", "No franchise is assigned to your account.", 403),
      };
    }
    if (requestedFranchiseId && requestedFranchiseId !== ctx.franchiseId) {
      return {
        error: apiError(
          "FORBIDDEN_TENANT_SCOPE",
          "Cross-franchise access is strictly prohibited.",
          403
        ),
      };
    }
    return { franchiseId: ctx.franchiseId };
  }

  return { franchiseId: requestedFranchiseId || ctx.franchiseId || null };
}
