import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  apiError,
  apiOk,
  enforceFranchiseScope,
  requirePermission,
} from "@/server/auth/authorize";
import { CreatePanApplicationSchema, UpdatePanStatusSchema } from "@/server/validators/schemas";
import {
  maskSensitiveId,
  validatePanStatusTransition,
} from "@/server/services/pan.service";
import type { WorkflowStatus } from "@/types/saas";

export async function GET(request: NextRequest) {
  const auth = await requirePermission(request, "pan.manage");
  if ("response" in auth) return auth.response;

  const requestedFranchiseId = request.nextUrl.searchParams.get("franchiseId");
  const scope = enforceFranchiseScope(auth.ctx, requestedFranchiseId);
  if ("error" in scope) return scope.error;

  const supabase = await createClient();
  if (!supabase) return apiError("CONFIG_ERROR", "Database not configured.", 500);

  let query = supabase
    .from("pan_applications")
    .select("*, customers(id, full_name, phone, customer_code)")
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(100);

  if (scope.franchiseId) {
    query = query.eq("franchise_id", scope.franchiseId);
  }

  const statusFilter = request.nextUrl.searchParams.get("status");
  if (statusFilter && statusFilter !== "All") {
    query = query.eq("status", statusFilter);
  }

  const { data, error } = await query;
  if (error) return apiError("DB_ERROR", error.message, 500);

  return apiOk(data || []);
}

export async function POST(request: NextRequest) {
  const auth = await requirePermission(request, "pan.manage");
  if ("response" in auth) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = CreatePanApplicationSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid PAN application payload.", 400, parsed.error.flatten());
  }

  const input = parsed.data;
  const scope = enforceFranchiseScope(auth.ctx, input.franchiseId);
  if ("error" in scope) return scope.error;
  if (!scope.franchiseId) {
    return apiError("FRANCHISE_REQUIRED", "A franchise ID is required to create a PAN application.", 400);
  }

  const supabase = await createClient();
  if (!supabase) return apiError("CONFIG_ERROR", "Database not configured.", 500);

  // 1. Capture explicit customer consent record if accepted
  let consentId: string | null = null;
  if (input.consentAccepted) {
    const { data: consentRow } = await supabase
      .from("customer_consents")
      .insert([
        {
          organization_id: auth.ctx.organizationId,
          franchise_id: scope.franchiseId,
          customer_id: input.customerId,
          consent_type: "pan_processing",
          consent_version: "v1.0",
          consent_text:
            "Customer explicitly authorized DIGITAL GRAMAM CSC to collect minimal required details and assist with official UTIITSL PAN application processing.",
          accepted_by_customer: true,
          captured_by: auth.ctx.userId,
        },
      ])
      .select("id")
      .maybeSingle();
    consentId = consentRow?.id || null;
  }

  const panAppNo = `PAN-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
  const customerTotal = Number((input.officialFee + input.serviceCharge).toFixed(2));
  const initialStatus: WorkflowStatus = input.consentAccepted
    ? "Ready for Submission"
    : "Documents Pending";

  const { data: created, error } = await supabase
    .from("pan_applications")
    .insert([
      {
        organization_id: auth.ctx.organizationId,
        franchise_id: scope.franchiseId,
        pan_app_no: panAppNo,
        customer_id: input.customerId,
        service_type: input.serviceType,
        form_code: input.formCode,
        applicant_name: input.applicantName,
        applicant_mobile: input.applicantMobile,
        masked_existing_pan: maskSensitiveId(input.existingPan),
        consent_id: consentId,
        consent_accepted: input.consentAccepted,
        document_checklist_state: input.documentChecklistState,
        status: initialStatus,
        integration_mode: "psa_distributor",
        official_fee: input.officialFee,
        service_charge: input.serviceCharge,
        customer_total: customerTotal,
        payment_status: "pending",
        assigned_staff_id: auth.ctx.userId,
        notes: input.notes || null,
        created_by: auth.ctx.userId,
      },
    ])
    .select("*")
    .single();

  if (error) return apiError("DB_ERROR", error.message, 500);

  // 2. Log status history & audit log
  await Promise.all([
    supabase.from("pan_application_status_history").insert([
      {
        organization_id: auth.ctx.organizationId,
        franchise_id: scope.franchiseId,
        pan_application_id: created.id,
        from_status: null,
        to_status: initialStatus,
        changed_by: auth.ctx.userId,
        remarks: `Created ${input.formCode} (${input.serviceType})`,
      },
    ]),
    supabase.from("pan_audit_logs").insert([
      {
        organization_id: auth.ctx.organizationId,
        franchise_id: scope.franchiseId,
        pan_application_id: created.id,
        actor_id: auth.ctx.userId,
        action: "CREATE_PAN_APPLICATION",
        metadata: {
          pan_app_no: panAppNo,
          form_code: input.formCode,
          official_fee: input.officialFee,
          service_charge: input.serviceCharge,
        },
      },
    ]),
  ]);

  // 3. Optionally generate atomic daily PAN token
  let token = null;
  if (input.generateToken) {
    const { data: tokenRow } = await supabase.rpc("generate_pan_token", {
      p_organization_id: auth.ctx.organizationId,
      p_franchise_id: scope.franchiseId,
      p_customer_id: input.customerId,
      p_customer_name: input.applicantName,
      p_customer_mobile: input.applicantMobile,
      p_service_type: `${input.formCode} (${input.serviceType})`,
      p_pan_application_id: created.id,
      p_counter_code: input.counterCode,
      p_prefix: "P",
    });
    token = tokenRow || null;
  }

  return apiOk({ application: created, token }, undefined, 201);
}

export async function PATCH(request: NextRequest) {
  const auth = await requirePermission(request, "pan.manage");
  if ("response" in auth) return auth.response;

  const id = request.nextUrl.searchParams.get("id");
  if (!id) return apiError("MISSING_ID", "PAN application id is required.", 400);

  const body = await request.json().catch(() => null);
  const parsed = UpdatePanStatusSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid status update.", 400, parsed.error.flatten());
  }

  const supabase = await createClient();
  if (!supabase) return apiError("CONFIG_ERROR", "Database not configured.", 500);

  const { data: existing, error: fetchErr } = await supabase
    .from("pan_applications")
    .select("*")
    .eq("id", id)
    .single();

  if (fetchErr || !existing) {
    return apiError("NOT_FOUND", "PAN application not found.", 404);
  }

  const scope = enforceFranchiseScope(auth.ctx, existing.franchise_id);
  if ("error" in scope) return scope.error;

  const check = validatePanStatusTransition({
    fromStatus: existing.status as WorkflowStatus,
    toStatus: parsed.data.toStatus,
    consentAccepted: Boolean(existing.consent_accepted),
    officialAckNo: parsed.data.officialAckNo ?? existing.official_ack_no,
    rejectionReason: parsed.data.rejectionReason,
  });

  if (!check.valid) {
    return apiError("INVALID_TRANSITION", check.reason, 422);
  }

  const updatePayload: Record<string, unknown> = {
    status: parsed.data.toStatus,
    updated_at: new Date().toISOString(),
  };
  if (parsed.data.officialAckNo) updatePayload.official_ack_no = parsed.data.officialAckNo;
  if (parsed.data.officialPortalRef) updatePayload.official_portal_ref = parsed.data.officialPortalRef;
  if (parsed.data.rejectionReason) updatePayload.rejection_reason = parsed.data.rejectionReason;
  if (parsed.data.toStatus === "Submitted") updatePayload.submitted_at = new Date().toISOString();
  if (parsed.data.toStatus === "Completed") updatePayload.completed_at = new Date().toISOString();

  const { data: updated, error: updErr } = await supabase
    .from("pan_applications")
    .update(updatePayload)
    .eq("id", id)
    .select("*")
    .single();

  if (updErr) return apiError("DB_ERROR", updErr.message, 500);

  await Promise.all([
    supabase.from("pan_application_status_history").insert([
      {
        organization_id: existing.organization_id,
        franchise_id: existing.franchise_id,
        pan_application_id: id,
        from_status: existing.status,
        to_status: parsed.data.toStatus,
        changed_by: auth.ctx.userId,
        remarks: parsed.data.remarks || null,
      },
    ]),
    supabase.from("pan_audit_logs").insert([
      {
        organization_id: existing.organization_id,
        franchise_id: existing.franchise_id,
        pan_application_id: id,
        actor_id: auth.ctx.userId,
        action: `PAN_STATUS_${parsed.data.toStatus.toUpperCase().replace(/\s+/g, "_")}`,
        metadata: {
          from: existing.status,
          to: parsed.data.toStatus,
          official_ack_no: parsed.data.officialAckNo || existing.official_ack_no,
        },
      },
    ]),
  ]);

  return apiOk(updated);
}
