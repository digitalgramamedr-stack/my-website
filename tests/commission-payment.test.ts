import crypto from "crypto";
import { describe, expect, it } from "vitest";
import {
  calculateCommissionSplit,
  calculateRefundCommissionReversal,
  selectEffectiveCommissionRule,
} from "@/server/services/commission.service";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "@/server/integrations/razorpay.adapter";
import type { CommissionRule } from "@/types/saas";

describe("Payment Verification, Official Fee Separation & Commission Reversals", () => {
  const sampleRule: CommissionRule = {
    id: "rule-test-1",
    rule_name: "Test Percentage Rule (60% Franchise on Service Charge)",
    rule_type: "percentage",
    franchise_value: 60,
    ho_value: 0,
    staff_incentive_value: 10,
    is_promotional: false,
    priority: 10,
    effective_from: "2026-01-01",
    is_active: true,
  };

  it("excludes official fee from DIGITAL GRAMAM revenue and calculates split strictly on service charge", () => {
    // Test example from spec: Customer ₹500 = Official Fee ₹350 + Service Charge ₹150
    const res = calculateCommissionSplit({
      customerAmount: 500,
      officialFee: 350,
      serviceCharge: 150,
      gatewayCharge: 5,
      settlementModel: "central_collection",
      rule: sampleRule,
    });

    expect(res.officialFee).toBe(350);
    expect(res.serviceCharge).toBe(150);
    expect(res.franchiseShare).toBe(90); // 60% of 150 (NOT 500!)
    expect(res.staffIncentive).toBe(10);
    expect(res.hoShare).toBe(50); // 150 - 90 - 10
    expect(res.direction).toBe("ho_to_franchise");
    expect(res.netPayableToFranchise).toBe(90);
  });

  it("rejects mismatched customerAmount vs officialFee + serviceCharge", () => {
    expect(() =>
      calculateCommissionSplit({
        customerAmount: 500,
        officialFee: 350,
        serviceCharge: 100, // mismatch!
        settlementModel: "central_collection",
        rule: sampleRule,
      })
    ).toThrow();
  });

  it("reverses franchise and HO commission proportionally on full and partial refunds", () => {
    const partial = calculateRefundCommissionReversal({
      originalCustomerAmount: 500,
      originalServiceCharge: 150,
      originalFranchiseShare: 90,
      originalHoShare: 50,
      originalStaffIncentive: 10,
      refundAmount: 250, // 50% partial refund
    });
    expect(partial.reversedFranchiseShare).toBe(-45);
    expect(partial.reversedHoShare).toBe(-25);
    expect(partial.reversedStaffIncentive).toBe(-5);

    const full = calculateRefundCommissionReversal({
      originalCustomerAmount: 500,
      originalServiceCharge: 150,
      originalFranchiseShare: 90,
      originalHoShare: 50,
      originalStaffIncentive: 10,
      refundAmount: 500,
    });
    expect(full.reversedFranchiseShare).toBe(-90);
    expect(full.reversedHoShare).toBe(-50);
  });

  it("prioritizes promotional & franchise-specific rules by effective date", () => {
    const rules: CommissionRule[] = [
      sampleRule,
      {
        ...sampleRule,
        id: "rule-promo",
        rule_name: "Promo Franchise Rule",
        franchise_id: "fran-1",
        is_promotional: true,
        franchise_value: 75,
      },
    ];
    const picked = selectEffectiveCommissionRule(rules, {
      txDateISO: "2026-12-03",
      franchiseId: "fran-1",
    });
    expect(picked?.id).toBe("rule-promo");
  });

  it("verifies Razorpay payment & webhook HMAC-SHA256 signatures accurately", () => {
    const secret = "rzp_test_unit_secret_only";
    const orderId = "order_test_001";
    const paymentId = "pay_test_001";
    const validSig = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(
      verifyRazorpayPaymentSignature({
        orderId,
        paymentId,
        signature: validSig,
        secretOverride: secret,
      })
    ).toBe(true);

    expect(
      verifyRazorpayPaymentSignature({
        orderId,
        paymentId,
        signature: "tampered_signature_000000000000000000000000000000000000000000000000",
        secretOverride: secret,
      })
    ).toBe(false);

    const rawWebhook = JSON.stringify({ event: "payment.captured" });
    const whSecret = "whsec_test_only";
    const whSig = crypto.createHmac("sha256", whSecret).update(rawWebhook).digest("hex");
    expect(
      verifyRazorpayWebhookSignature({
        rawBody: rawWebhook,
        signature: whSig,
        webhookSecretOverride: whSecret,
      })
    ).toBe(true);
  });
});
