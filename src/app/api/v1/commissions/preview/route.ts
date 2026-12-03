import { NextRequest } from "next/server";
import { apiError, apiOk, requirePermission } from "@/server/auth/authorize";
import {
  calculateCommissionSplit,
  calculateRefundCommissionReversal,
} from "@/server/services/commission.service";
import type { CommissionRule, SettlementModel } from "@/types/saas";

export async function POST(request: NextRequest) {
  const auth = await requirePermission(request, "commissions.view");
  if ("response" in auth) return auth.response;

  const body = await request.json().catch(() => null);
  if (!body) return apiError("BAD_REQUEST", "JSON body required.", 400);

  try {
    const rule: CommissionRule = {
      id: "preview",
      rule_name: body.ruleName || "Preview Rule",
      rule_type: body.ruleType || "percentage",
      franchise_value: Number(body.franchiseValue || 0),
      ho_value: Number(body.hoValue || 0),
      staff_incentive_value: Number(body.staffIncentiveValue || 0),
      is_promotional: Boolean(body.isPromotional),
      priority: 10,
      effective_from: new Date().toISOString().slice(0, 10),
      is_active: true,
    };

    const split = calculateCommissionSplit({
      customerAmount: Number(body.customerAmount || 0),
      officialFee: Number(body.officialFee || 0),
      serviceCharge: Number(body.serviceCharge || 0),
      gatewayCharge: Number(body.gatewayCharge || 0),
      settlementModel: (body.settlementModel || "central_collection") as SettlementModel,
      rule,
    });

    const refundPreview =
      Number(body.refundAmount || 0) > 0
        ? calculateRefundCommissionReversal({
            originalCustomerAmount: split.customerAmount,
            originalServiceCharge: split.serviceCharge,
            originalFranchiseShare: split.franchiseShare,
            originalHoShare: split.hoShare,
            originalStaffIncentive: split.staffIncentive,
            refundAmount: Number(body.refundAmount),
          })
        : null;

    return apiOk({ split, refundPreview });
  } catch (err: unknown) {
    return apiError(
      "CALCULATION_ERROR",
      err instanceof Error ? err.message : "Failed to calculate commission preview",
      400
    );
  }
}
