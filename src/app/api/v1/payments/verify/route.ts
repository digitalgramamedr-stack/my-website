import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  apiError,
  apiOk,
  enforceFranchiseScope,
  requirePermission,
} from "@/server/auth/authorize";
import { VerifyPaymentSchema } from "@/server/validators/schemas";
import { verifyRazorpayPaymentSignature } from "@/server/integrations/razorpay.adapter";
import {
  calculateCommissionSplit,
  selectEffectiveCommissionRule,
} from "@/server/services/commission.service";
import type { CommissionRule, SettlementModel } from "@/types/saas";

export async function POST(request: NextRequest) {
  const auth = await requirePermission(request, "payments.collect");
  if ("response" in auth) return auth.response;

  const body = await request.json().catch(() => null);
  const parsed = VerifyPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return apiError("VALIDATION_ERROR", "Invalid payment verification payload.", 400, parsed.error.flatten());
  }

  const { paymentId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = parsed.data;

  // 1. Strict server-side HMAC-SHA256 verification (NEVER trust client success claim!)
  const signatureOk = verifyRazorpayPaymentSignature({
    orderId: razorpayOrderId,
    paymentId: razorpayPaymentId,
    signature: razorpaySignature,
  });

  if (!signatureOk) {
    return apiError(
      "INVALID_SIGNATURE",
      "Payment signature verification failed. Payment is NOT marked successful.",
      400
    );
  }

  const supabase = await createClient();
  if (!supabase) return apiError("CONFIG_ERROR", "Database not configured.", 500);

  const { data: payment, error: fetchErr } = await supabase
    .from("payments")
    .select("*")
    .eq("id", paymentId)
    .single();

  if (fetchErr || !payment) return apiError("NOT_FOUND", "Payment record not found.", 404);

  const scope = enforceFranchiseScope(auth.ctx, payment.franchise_id);
  if ("error" in scope) return scope.error;

  if (payment.status === "Success") {
    return apiOk({ payment, alreadyVerified: true });
  }

  const nowIso = new Date().toISOString();

  // 2. Mark payment verified
  const { data: verifiedPayment, error: updErr } = await supabase
    .from("payments")
    .update({
      status: "Success",
      gateway_order_id: razorpayOrderId,
      gateway_payment_id: razorpayPaymentId,
      verified_at: nowIso,
      verified_by: auth.ctx.userId,
      updated_at: nowIso,
    })
    .eq("id", paymentId)
    .select("*")
    .single();

  if (updErr) return apiError("DB_ERROR", updErr.message, 500);

  // 3. Log verified transaction + issue receipt
  const receiptNo = `DG-RCP-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
  await Promise.all([
    supabase.from("payment_transactions").insert([
      {
        organization_id: payment.organization_id,
        franchise_id: payment.franchise_id,
        payment_id: paymentId,
        gateway_provider: "razorpay",
        gateway_order_id: razorpayOrderId,
        gateway_payment_id: razorpayPaymentId,
        gateway_signature: razorpaySignature,
        amount: payment.customer_amount,
        status: "captured",
      },
    ]),
    supabase.from("receipts").insert([
      {
        organization_id: payment.organization_id,
        franchise_id: payment.franchise_id,
        payment_id: paymentId,
        receipt_no: receiptNo,
        customer_id: payment.customer_id,
        official_fee_amount: payment.official_fee_amount,
        service_charge_amount: payment.service_charge_amount,
        total_amount: payment.customer_amount,
        payment_method: payment.payment_method,
        transaction_ref: razorpayPaymentId,
      },
    ]),
  ]);

  // 4. Auto-calculate & post idempotent Commission Ledger entry if an active HO rule exists
  const { data: rules } = await supabase
    .from("pan_commission_rules")
    .select("*")
    .eq("is_active", true);

  const effectiveRule = selectEffectiveCommissionRule((rules as CommissionRule[]) || [], {
    txDateISO: nowIso.slice(0, 10),
    franchiseId: payment.franchise_id,
  });

  if (effectiveRule && Number(payment.service_charge_amount) > 0) {
    const split = calculateCommissionSplit({
      customerAmount: Number(payment.customer_amount),
      officialFee: Number(payment.official_fee_amount),
      serviceCharge: Number(payment.service_charge_amount),
      gatewayCharge: Number(payment.gateway_charge_amount || 0),
      settlementModel: (payment.collected_by_model || "central_collection") as SettlementModel,
      rule: effectiveRule,
    });

    await supabase.from("pan_commission_ledger").insert([
      {
        organization_id: payment.organization_id,
        franchise_id: payment.franchise_id,
        payment_id: paymentId,
        rule_id: effectiveRule.id,
        entry_kind: "credit",
        customer_amount: split.customerAmount,
        official_fee: split.officialFee,
        service_charge: split.serviceCharge,
        gateway_charge: split.gatewayCharge,
        franchise_share: split.franchiseShare,
        ho_share: split.hoShare,
        staff_incentive: split.staffIncentive,
        net_payable:
          split.direction === "ho_to_franchise"
            ? split.netPayableToFranchise
            : -split.netPayableToHo,
        status: "accrued",
      },
    ]);
  }

  return apiOk({ payment: verifiedPayment, receiptNo });
}
