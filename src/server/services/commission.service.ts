import type { CommissionRule, SettlementModel } from "@/types/saas";

export interface CommissionCalculationInput {
  customerAmount: number;
  officialFee: number;
  serviceCharge: number;
  gatewayCharge?: number;
  settlementModel: SettlementModel;
  rule: CommissionRule;
}

export interface CommissionCalculationResult {
  customerAmount: number;
  officialFee: number;
  serviceCharge: number;
  gatewayCharge: number;
  franchiseShare: number;
  hoShare: number;
  staffIncentive: number;
  netPayableToFranchise: number;
  netPayableToHo: number;
  direction: "ho_to_franchise" | "franchise_to_ho" | "settled_at_gateway";
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Selects the highest-priority active commission rule for a transaction date.
 * Specificity order: Promotional + Franchise+Service > Franchise > Service > Org Default.
 */
export function selectEffectiveCommissionRule(
  rules: CommissionRule[],
  params: {
    txDateISO: string;
    franchiseId?: string | null;
    serviceId?: string | null;
    panServiceType?: string | null;
  }
): CommissionRule | null {
  const { txDateISO, franchiseId, serviceId, panServiceType } = params;

  const eligible = rules.filter((r) => {
    if (!r.is_active) return false;
    if (r.effective_from > txDateISO) return false;
    if (r.effective_to && r.effective_to < txDateISO) return false;
    if (r.franchise_id && r.franchise_id !== franchiseId) return false;
    if (r.service_id && r.service_id !== serviceId) return false;
    if (r.pan_service_type && r.pan_service_type !== panServiceType) return false;
    return true;
  });

  if (eligible.length === 0) return null;

  const score = (r: CommissionRule) => {
    let s = r.priority || 0;
    if (r.is_promotional) s += 1000;
    if (r.franchise_id) s += 500;
    if (r.service_id || r.pan_service_type) s += 250;
    return s;
  };

  return [...eligible].sort((a, b) => score(b) - score(a))[0];
}

/**
 * Calculates revenue allocation strictly on `serviceCharge` (NEVER treating `officialFee` as revenue).
 * Zero hardcoded split percentages — 100% driven by Head Office configured `rule`.
 */
export function calculateCommissionSplit(
  input: CommissionCalculationInput
): CommissionCalculationResult {
  const customerAmount = round2(input.customerAmount);
  const officialFee = round2(input.officialFee);
  const serviceCharge = round2(input.serviceCharge);
  const gatewayCharge = round2(input.gatewayCharge ?? 0);

  if (round2(officialFee + serviceCharge) !== customerAmount) {
    throw new Error(
      `Invalid payment breakdown: officialFee (${officialFee}) + serviceCharge (${serviceCharge}) must equal customerAmount (${customerAmount}).`
    );
  }

  let franchiseShare = 0;
  let staffIncentive = 0;

  if (input.rule.rule_type === "fixed") {
    franchiseShare = Math.min(serviceCharge, round2(input.rule.franchise_value));
  } else if (input.rule.rule_type === "percentage") {
    const pct = Math.max(0, Math.min(100, input.rule.franchise_value));
    franchiseShare = round2((serviceCharge * pct) / 100);
  } else {
    // hybrid: fixed base (franchise_value) + percentage bonus (ho_value stores bonus % or cap)
    const pctPart = round2((serviceCharge * Math.max(0, Math.min(100, input.rule.ho_value))) / 100);
    franchiseShare = Math.min(serviceCharge, round2(input.rule.franchise_value + pctPart));
  }

  staffIncentive = Math.min(
    Math.max(0, round2(serviceCharge - franchiseShare)),
    round2(input.rule.staff_incentive_value || 0)
  );

  // DIGITAL GRAMAM net share from service charge (officialFee is excluded!)
  const hoShare = round2(Math.max(0, serviceCharge - franchiseShare - staffIncentive));

  let netPayableToFranchise = 0;
  let netPayableToHo = 0;
  let direction: CommissionCalculationResult["direction"] = "ho_to_franchise";

  if (input.settlementModel === "central_collection") {
    // Customer paid DIGITAL GRAMAM -> HO owes Franchise its share
    netPayableToFranchise = franchiseShare;
    direction = "ho_to_franchise";
  } else if (input.settlementModel === "franchise_collection") {
    // Customer paid Franchise -> Franchise owes DIGITAL GRAMAM its HO share (+ gateway if any)
    netPayableToHo = round2(hoShare + gatewayCharge);
    direction = "franchise_to_ho";
  } else {
    // automatic_split (when supported by provider & contract)
    direction = "settled_at_gateway";
  }

  return {
    customerAmount,
    officialFee,
    serviceCharge,
    gatewayCharge,
    franchiseShare,
    hoShare,
    staffIncentive,
    netPayableToFranchise,
    netPayableToHo,
    direction,
  };
}

/**
 * Calculates proportional commission reversal on Full or Partial refund.
 */
export function calculateRefundCommissionReversal(params: {
  originalCustomerAmount: number;
  originalServiceCharge: number;
  originalFranchiseShare: number;
  originalHoShare: number;
  originalStaffIncentive: number;
  refundAmount: number;
}) {
  if (params.refundAmount <= 0 || params.refundAmount > params.originalCustomerAmount) {
    throw new Error("Refund amount must be > 0 and <= original customer amount.");
  }

  const ratio = params.refundAmount / params.originalCustomerAmount;
  const reversedServiceCharge = round2(params.originalServiceCharge * ratio);
  const reversedFranchiseShare = round2(params.originalFranchiseShare * ratio);
  const reversedHoShare = round2(params.originalHoShare * ratio);
  const reversedStaffIncentive = round2(params.originalStaffIncentive * ratio);

  return {
    ratio: round2(ratio * 100) / 100,
    reversedServiceCharge: -reversedServiceCharge,
    reversedFranchiseShare: -reversedFranchiseShare,
    reversedHoShare: -reversedHoShare,
    reversedStaffIncentive: -reversedStaffIncentive,
  };
}
