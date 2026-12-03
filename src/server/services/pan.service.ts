import type { PanFormCode, PanFormSetting, WorkflowStatus } from "@/types/saas";

export const DEFAULT_PAN_FORMS: PanFormSetting[] = [
  {
    id: "form-93",
    service_type: "new_pan",
    form_code: "FORM_93",
    form_title_en: "Form 93 — Indian Individual (New PAN)",
    form_title_ml: "ഫോം 93 — ഇന്ത്യൻ വ്യക്തി (പുതിയ പാൻ)",
    applicant_scope: "Indian Citizen Individual",
    required_documents: [
      "Proof of Identity (Aadhaar / Passport / Voter ID / Driving License)",
      "Proof of Address",
      "Proof of Date of Birth",
      "2 Passport Size Photographs",
      "Applicant Signature",
    ],
    official_fee_amount: 107,
    default_service_charge: 93,
    processing_notes:
      "Verify original POI/POA/DOB, obtain explicit customer consent, and submit via authorized UTIITSL PSA portal.",
    is_active: true,
  },
  {
    id: "form-94",
    service_type: "new_pan",
    form_code: "FORM_94",
    form_title_en: "Form 94 — Indian Non-Individual Entity",
    form_title_ml: "ഫോം 94 — സ്ഥാപനങ്ങൾ / കമ്പനികൾ / ട്രസ്റ്റ് (പുതിയ പാൻ)",
    applicant_scope: "Firm / Company / Trust / HUF / AOP / Society",
    required_documents: [
      "Certificate of Registration / Incorporation / Partnership Deed / Trust Deed",
      "Office Address Proof",
      "Authorized Signatory Photo ID",
      "Entity Seal & Authorized Signature",
    ],
    official_fee_amount: 107,
    default_service_charge: 143,
    processing_notes:
      "Verify entity registration certificate and authorized signatory before UTIITSL PSA submission.",
    is_active: true,
  },
  {
    id: "form-95",
    service_type: "new_pan",
    form_code: "FORM_95",
    form_title_en: "Form 95 — Foreign Individual (New PAN)",
    form_title_ml: "ഫോം 95 — വിദേശ പൗരൻ (പുതിയ പാൻ)",
    applicant_scope: "Foreign Citizen Individual",
    required_documents: [
      "Passport / OCI / PIO Card Copy",
      "Overseas or Indian Address Proof",
      "2 Passport Size Photographs",
      "Applicant Signature",
    ],
    official_fee_amount: 1017,
    default_service_charge: 283,
    processing_notes: "Verify attested foreign documents per current UTIITSL guidelines.",
    is_active: true,
  },
  {
    id: "form-96",
    service_type: "new_pan",
    form_code: "FORM_96",
    form_title_en: "Form 96 — Foreign Entity (New PAN)",
    form_title_ml: "ഫോം 96 — വിദേശ സ്ഥാപനം (പുതിയ പാൻ)",
    applicant_scope: "Foreign Company / Non-Individual Entity",
    required_documents: [
      "Apostilled / Attested Registration Certificate",
      "Foreign / Indian Office Address Proof",
      "Authorized Representative ID & Resolution",
    ],
    official_fee_amount: 1017,
    default_service_charge: 483,
    processing_notes: "Verify apostilled corporate documents before PSA submission.",
    is_active: true,
  },
  {
    id: "form-cr01",
    service_type: "correction",
    form_code: "CR_01",
    form_title_en: "CR-01 — Individual PAN Correction / Reprint",
    form_title_ml: "CR-01 — വ്യക്തിഗത പാൻ തിരുത്തൽ / റീപ്രിന്റ്",
    applicant_scope: "Existing Individual PAN Holder",
    required_documents: [
      "Copy of Existing PAN Card / Allotment Letter",
      "Supporting Proof for Change (Name / DOB / Father's Name)",
      "Proof of Identity & Address",
      "2 Passport Size Photographs",
    ],
    official_fee_amount: 107,
    default_service_charge: 93,
    processing_notes:
      "Confirm exact fields requiring correction; obtain Gazette/Affidavit for major name changes.",
    is_active: true,
  },
  {
    id: "form-cr02",
    service_type: "correction",
    form_code: "CR_02",
    form_title_en: "CR-02 — Non-Individual PAN Correction / Reprint",
    form_title_ml: "CR-02 — സ്ഥാപന പാൻ തിരുത്തൽ / റീപ്രിന്റ്",
    applicant_scope: "Existing Non-Individual Entity PAN Holder",
    required_documents: [
      "Copy of Existing Entity PAN",
      "Amended Registration Certificate / Deed",
      "Authorized Signatory ID & Seal",
    ],
    official_fee_amount: 107,
    default_service_charge: 143,
    processing_notes: "Verify revised entity registration document matching requested changes.",
    is_active: true,
  },
];

export const ALLOWED_PAN_TRANSITIONS: Record<WorkflowStatus, WorkflowStatus[]> = {
  New: ["Documents Pending", "Ready for Submission", "On Hold", "Cancelled"],
  "Documents Pending": ["Ready for Submission", "On Hold", "Cancelled"],
  "Ready for Submission": ["Submitted", "Documents Pending", "On Hold", "Cancelled"],
  Submitted: ["Processing", "On Hold", "Approved", "Rejected"],
  Processing: ["On Hold", "Approved", "Rejected", "Completed"],
  "On Hold": ["Documents Pending", "Ready for Submission", "Processing", "Cancelled"],
  Approved: ["Completed"],
  Rejected: ["Documents Pending", "Cancelled"],
  Completed: [],
  Cancelled: [],
};

export function maskSensitiveId(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, "");
  if (cleaned.length <= 4) return "****";
  return `${"*".repeat(cleaned.length - 4)}${cleaned.slice(-4)}`;
}

export function validatePanStatusTransition(params: {
  fromStatus: WorkflowStatus;
  toStatus: WorkflowStatus;
  consentAccepted: boolean;
  officialAckNo?: string | null;
  rejectionReason?: string | null;
}): { valid: true } | { valid: false; reason: string } {
  const allowed = ALLOWED_PAN_TRANSITIONS[params.fromStatus] || [];
  if (!allowed.includes(params.toStatus)) {
    return {
      valid: false,
      reason: `Cannot transition PAN application from '${params.fromStatus}' to '${params.toStatus}'.`,
    };
  }

  if (
    (params.toStatus === "Ready for Submission" || params.toStatus === "Submitted") &&
    !params.consentAccepted
  ) {
    return {
      valid: false,
      reason: "Explicit customer consent is mandatory before marking Ready for Submission or Submitted.",
    };
  }

  if (params.toStatus === "Submitted") {
    const ack = (params.officialAckNo || "").trim();
    if (ack.length < 4) {
      return {
        valid: false,
        reason:
          "Cannot mark as Submitted without an official UTIITSL acknowledgement / reference number.",
      };
    }
  }

  if (params.toStatus === "Rejected" && !(params.rejectionReason || "").trim()) {
    return {
      valid: false,
      reason: "A rejection reason must be recorded when marking a PAN application Rejected.",
    };
  }

  return { valid: true };
}

export function getPanFormByCode(code: PanFormCode): PanFormSetting {
  return DEFAULT_PAN_FORMS.find((f) => f.form_code === code) || DEFAULT_PAN_FORMS[0];
}
