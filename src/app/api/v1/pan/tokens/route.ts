import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  apiError,
  apiOk,
  enforceFranchiseScope,
  requirePermission,
} from "@/server/auth/authorize";
import { GenerateTokenSchema, TokenActionSchema } from "@/server/validators/schemas";
import { resolveTokenAction } from "@/server/services/token.service";
import type { TokenStatus } from "@/types/saas";

export async function GET(request: NextRequest) {
  const auth = await requirePermission(request, "tokens.manage");
  if ("response" in auth) return auth.response;

  const requestedFranchiseId = request.nextUrl.searchParams.get("franchiseId");
  const scope = enforceFranchiseScope(auth.ctx, requestedFranchiseId);
  if ("error" in scope) return scope.error;

  const dateFilter =
    request.nextUrl.searchParams.get("date") || new Date().toISOString().slice(0, 10);

  const supabase = await createClient();
  if (!supabase) return apiError("CONFIG_ERROR", "Database not configured.", 500);

  let query = supabase
    .from("pan_tokens")
    .select("*")
    .eq("token_date", dateFilter)
    .order("sequence_no", { ascending: true });

  if (scope.franchiseId) {
    query = query.eq("franchise_id", scope.franchiseId);
  }

  const { data, error } = await query;
  if (error) return apiError("DB_ERROR", error.message, 500);

  return apiOk(data || []);
}

export async function POST(request: NextRequest) {
  const auth = await requirePermission(request, "tokens.manage");
  if ("response" in auth) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = GenerateTokenSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid token payload.", 400, parsed.error.flatten());
  }

  const input = parsed.data;
  const scope = enforceFranchiseScope(auth.ctx, input.franchiseId);
  if ("error" in scope) return scope.error;
  if (!scope.franchiseId) {
    return apiError("FRANCHISE_REQUIRED", "Franchise ID is required.", 400);
  }

  const supabase = await createClient();
  if (!supabase) return apiError("CONFIG_ERROR", "Database not configured.", 500);

  const { data, error } = await supabase.rpc("generate_pan_token", {
    p_organization_id: auth.ctx.organizationId,
    p_franchise_id: scope.franchiseId,
    p_customer_id: input.customerId || null,
    p_customer_name: input.customerName,
    p_customer_mobile: input.customerMobile || null,
    p_service_type: input.serviceType,
    p_pan_application_id: input.panApplicationId || null,
    p_counter_code: input.counterCode,
    p_prefix: input.prefix,
  });

  if (error) return apiError("DB_ERROR", error.message, 500);
  return apiOk(data, undefined, 201);
}

export async function PATCH(request: NextRequest) {
  const auth = await requirePermission(request, "tokens.manage");
  if ("response" in auth) return auth.response;

  const id = request.nextUrl.searchParams.get("id");
  if (!id) return apiError("MISSING_ID", "Token ID is required.", 400);

  const body = await request.json().catch(() => null);
  const parsed = TokenActionSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid token action.", 400, parsed.error.flatten());
  }

  const supabase = await createClient();
  if (!supabase) return apiError("CONFIG_ERROR", "Database not configured.", 500);

  const { data: token, error: fetchErr } = await supabase
    .from("pan_tokens")
    .select("*")
    .eq("id", id)
    .single();

  if (fetchErr || !token) return apiError("NOT_FOUND", "Token not found.", 404);

  const scope = enforceFranchiseScope(auth.ctx, token.franchise_id);
  if ("error" in scope) return scope.error;

  const result = resolveTokenAction(token.status as TokenStatus, parsed.data.action);
  if ("error" in result) return apiError("INVALID_ACTION", result.error, 422);

  const nowIso = new Date().toISOString();
  const patch: Record<string, unknown> = {
    status: result.nextStatus,
    assigned_staff_id: auth.ctx.userId,
    updated_at: nowIso,
  };
  if (parsed.data.counterCode) patch.counter_code = parsed.data.counterCode;
  if (parsed.data.action === "call") patch.called_at = nowIso;
  if (result.incrementRecall) {
    patch.recall_count = Number(token.recall_count || 0) + 1;
    patch.called_at = nowIso;
  }
  if (parsed.data.action === "start") patch.started_at = nowIso;
  if (parsed.data.action === "complete") patch.completed_at = nowIso;

  const { data: updated, error: updErr } = await supabase
    .from("pan_tokens")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();

  if (updErr) return apiError("DB_ERROR", updErr.message, 500);

  await supabase.from("pan_token_history").insert([
    {
      organization_id: token.organization_id,
      franchise_id: token.franchise_id,
      token_id: id,
      action: parsed.data.action.toUpperCase(),
      from_status: token.status,
      to_status: result.nextStatus,
      counter_code: (patch.counter_code as string) || token.counter_code,
      actor_id: auth.ctx.userId,
    },
  ]);

  return apiOk(updated);
}
