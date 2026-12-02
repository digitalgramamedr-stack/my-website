import type { SupabaseClient } from "@supabase/supabase-js";

export interface AuditLogInput {
  action: string;
  entity_type: string;
  entity_id?: string | null;
  center_id?: string | null;
  tenant_id?: string | null;
  actor_id?: string | null;
  actor_name?: string | null;
  actor_role?: string | null;
  details?: Record<string, unknown>;
}

/**
 * Records critical administrative, pricing, center, and deletion actions into `audit_logs`.
 * Fails safely (never blocks UI flow if audit table columns vary slightly).
 */
export async function logAuditAction(
  supabase: SupabaseClient | null,
  input: AuditLogInput
): Promise<void> {
  if (!supabase) return;

  try {
    let actorId = input.actor_id;
    let actorName = input.actor_name;
    let actorRole = input.actor_role;

    if (!actorId) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        actorId = user.id;
        if (!actorName || !actorRole) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("full_name, role")
            .eq("id", user.id)
            .single();
          actorName = actorName || profile?.full_name || user.email || "User";
          actorRole = actorRole || profile?.role || "unknown";
        }
      }
    }

    const payload: Record<string, unknown> = {
      action: input.action,
      entity_type: input.entity_type,
      entity_id: input.entity_id ?? null,
      center_id: input.center_id ?? null,
      actor_id: actorId ?? null,
      actor_name: actorName ?? null,
      actor_role: actorRole ?? null,
      details: input.details ?? {},
    };

    if (input.tenant_id) {
      payload.tenant_id = input.tenant_id;
    }

    const { error } = await supabase.from("audit_logs").insert([payload]);
    if (error) {
      // Fallback insert with minimal standard columns in case custom schema uses fewer columns
      await supabase.from("audit_logs").insert([
        {
          action: input.action,
          entity_type: input.entity_type,
          entity_id: input.entity_id ?? null,
          details: input.details ?? {},
        },
      ]);
    }
  } catch (err) {
    console.warn("Audit log write skipped:", err);
  }
}
