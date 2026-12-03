import { describe, expect, it } from "vitest";
import {
  DEFAULT_PAN_FORMS,
  maskSensitiveId,
  validatePanStatusTransition,
} from "@/server/services/pan.service";
import { DirectUtiitslApiAdapter, getActivePanAdapter } from "@/server/integrations/utiitsl.adapter";

describe("UTI PAN Workflow, Configurable Forms & Compliance Rules", () => {
  it("provides configurable form definitions for Form 93, 94, 95, 96, CR-01, CR-02", () => {
    const codes = DEFAULT_PAN_FORMS.map((f) => f.form_code);
    expect(codes).toEqual(["FORM_93", "FORM_94", "FORM_95", "FORM_96", "CR_01", "CR_02"]);
  });

  it("masks existing PAN / Aadhaar identifiers to last 4 characters", () => {
    expect(maskSensitiveId("ABCDE1234F")).toBe("******234F");
    expect(maskSensitiveId("1234 5678 9012")).toBe("********9012");
  });

  it("blocks Ready for Submission / Submitted without explicit customer consent", () => {
    const res = validatePanStatusTransition({
      fromStatus: "New",
      toStatus: "Ready for Submission",
      consentAccepted: false,
    });
    expect(res.valid).toBe(false);
  });

  it("blocks marking PAN as Submitted without official UTIITSL acknowledgement number", () => {
    const missingAck = validatePanStatusTransition({
      fromStatus: "Ready for Submission",
      toStatus: "Submitted",
      consentAccepted: true,
      officialAckNo: "",
    });
    expect(missingAck.valid).toBe(false);

    const validAck = validatePanStatusTransition({
      fromStatus: "Ready for Submission",
      toStatus: "Submitted",
      consentAccepted: true,
      officialAckNo: "UTIITSL-ACK-998877",
    });
    expect(validAck.valid).toBe(true);
  });

  it("defaults to Mode 1 PSA adapter and keeps Mode 2 Direct API strictly locked without authorization", () => {
    const active = getActivePanAdapter();
    expect(active.mode).toBe("psa_distributor");

    const direct = new DirectUtiitslApiAdapter();
    expect(direct.isEnabled()).toBe(false);
  });
});
