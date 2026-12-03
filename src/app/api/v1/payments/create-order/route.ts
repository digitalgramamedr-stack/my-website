import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  apiError,
  apiOk,
  enforceFranchiseScope,
  requirePermission,
} from "@/server/auth/authorize";
import { CreatePaymentOrderSchema } from "@/server/validators/schemas";
import {
  createRazorpayOrder,
  getRazorpayConfigStatus,
} from "@/server/integrations/razorpay.adapter";

export async function POST(request: NextRequest) {
  const auth = await requirePermission(request, "payments.collect");
  if ("response" in auth) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = CreatePaymentOrderSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid payment order request.", 400, parsed.error.flatten());
  }

  const input = parsed.data;
  const scope = enforceFranchiseScope(auth.ctx, input.franchiseId);
  if ("error" in scope) return scope.error;
  if (!scope.franchiseId) {
    return apiError("FRANCHISE_REQUIRED", "Franchise ID is required.", 400);
  }

  const supabase = await createClient();
  if (!supabase) return apiError("CONFIG_ERROR", "Database not configured.", 500);

  // Idempotency check: prevent duplicate payment records
  const { data: existing } = await supabase
    .from("payments")
    .select("*")
    .eq("idempotency_key", input.idempotencyKey)
    .maybeSingle();

  if (existing) {
    return apiOk({ payment: existing, duplicate: true });
  }

  const customerAmount = Number((input.officialFeeAmount + input.serviceChargeAmount).toFixed(2));
  if (customerAmount <= 0) {
    return apiError("INVALID_AMOUNT", "Total payment amount must be greater than ₹0.", 400);
  }

  const paymentRef = `DGP-${Date.now().toString().slice(-8)}-${Math.floor(100 + Math.random() * 900)}`;

  // Check franchise settlement model
  const { data: fSettings } = await supabase
    .from("franchise_settings")
    .select("settlement_model")
    .eq("franchise_id", scope.franchiseId)
    .maybeSingle();

  const settlementModel = fSettings?.settlement_model || "central_collection";

  let gatewayOrderId: string | null = null;
  let razorpayPublicKey: string | null = null;

  if (input.paymentMethod === "razorpay") {
    const status = getRazorpayConfigStatus();
    if (!status.configured) {
      return apiError(
        "GATEWAY_NOT_CONFIGURED",
        "Razorpay sandbox/live credentials are not configured in server environment variables.",
        503
      );
    }
    const order = await createRazorpayOrder({
      amountInr: customerAmount,
      receipt: paymentRef,
      notes: {
        franchise_id: scope.franchiseId,
        payment_ref: paymentRef,
      },
    });
    gatewayOrderId = order.id;
    razorpayPublicKey = status.keyIdPublic;
  }

  // Cash payments collected by authorized staff are immediately verified; online gateways wait for server verify/webhook
  const isImmediateCash = input.paymentMethod === "cash";
  const initialStatus = isImmediateCash ? "Success" : "Pending";

  const { data: payment, error } = await supabase
    .from("payments")
    .insert([
      {
        organization_id: auth.ctx.organizationId,
        franchise_id: scope.franchiseId,
        payment_ref: paymentRef,
        idempotency_key: input.idempotencyKey,
        customer_id: input.customerId || null,
        service_application_id: input.serviceApplicationId || null,
        pan_application_id: input.panApplicationId || null,
        token_id: input.tokenId || null,
        payment_method: input.paymentMethod,
        customer_amount: customerAmount,
        official_fee_amount: input.officialFeeAmount,
        service_charge_amount: input.serviceChargeAmount,
        gateway_charge_amount: input.gatewayChargeAmount,
        status: initialStatus,
        collected_by_model: settlementModel,
        gateway_order_id: gatewayOrderId,
        utr_number: input.utrNumber || null,
        verified_at: isImmediateCash ? new Date().toISOString() : null,
        verified_by: isImmediateCash ? auth.ctx.userId : null,
        created_by: auth.ctx.userId,
      },
    ])
    .select("*")
    .single();

  if (error) return apiError("DB_ERROR", error.message, 500);

  let receipt = null;
  if (isImmediateCash) {
    const receiptNo = `DG-RCP-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const { data: rcp } = await supabase
      .from("receipts")
      .insert([
        {
          organization_id: auth.ctx.organizationId,
          franchise_id: scope.franchiseId,
          payment_id: payment.id,
          receipt_no: receiptNo,
          customer_id: input.customerId || null,
          official_fee_amount: input.officialFeeAmount,
          service_charge_amount: input.serviceChargeAmount,
          total_amount: customerAmount,
          payment_method: "cash",
          transaction_ref: paymentRef,
        },
      ])
      .select("*")
      .maybeSingle();
    receipt = rcp || null;
  }

  return apiOk(
    {
      payment,
      receipt,
      razorpay: gatewayOrderId
        ? {
            orderId: gatewayOrderId,
            keyId: razorpayPublicKey,
            amountPaise: Math.round(customerAmount * 100),
            currency: "INR",
          }
        : null,
    },
    undefined,
    201
  );
}
