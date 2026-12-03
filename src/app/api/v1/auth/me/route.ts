import { NextRequest } from "next/server";
import { apiError, apiOk, getServerAuthContext } from "@/server/auth/authorize";
import { ROLE_PERMISSIONS } from "@/lib/saas/rbac";

export async function GET(request: NextRequest) {
  const ctx = await getServerAuthContext(request);
  if (!ctx) {
    return apiError("UNAUTHORIZED", "Not authenticated.", 401);
  }

  return apiOk({
    userId: ctx.userId,
    email: ctx.email,
    fullName: ctx.fullName,
    role: ctx.role,
    franchiseId: ctx.franchiseId,
    organizationId: ctx.organizationId,
    permissions: ROLE_PERMISSIONS[ctx.role] || [],
  });
}
