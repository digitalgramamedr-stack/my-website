import { z } from "zod";

export const PanServiceTypeSchema = z.enum(["new_pan", "correction", "reprint", "epan_assist"]);
export const PanFormCodeSchema = z.enum([
  "FORM_93",
  "FORM_94",
  "FORM_95",
  "FORM_96",
  "CR_01",
  "CR_02",
  "EPAN",
]);

export const WorkflowStatusSchema = z.enum([
  "New",
  "Documents Pending",
  "Ready for Submission",
  "Submitted",
  "Processing",
  "On Hold",
  "Approved",
  "Rejected",
  "Completed",
  "Cancelled",
]);

export const CreatePanApplicationSchema = z.object({
  franchiseId: z.string().uuid().optional(),
  customerId: z.string().uuid(),
  serviceType: PanServiceTypeSchema,
  formCode: PanFormCodeSchema,
  applicantName: z.string().trim().min(2).max(160),
  applicantMobile: z.string().trim().min(10).max(15),
  existingPan: z.string().trim().max(16).optional().nullable(),
  consentAccepted: z.boolean(),
  documentChecklistState: z.record(z.string(), z.boolean()).default({}),
  officialFee: z.number().min(0),
  serviceCharge: z.number().min(0),
  generateToken: z.boolean().default(true),
  counterCode: z.string().trim().max(12).default("C1"),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const UpdatePanStatusSchema = z.object({
  toStatus: WorkflowStatusSchema,
  officialAckNo: z.string().trim().min(4).max(64).optional().nullable(),
  officialPortalRef: z.string().trim().max(64).optional().nullable(),
  rejectionReason: z.string().trim().max(500).optional().nullable(),
  remarks: z.string().trim().max(500).optional().nullable(),
});

export const GenerateTokenSchema = z.object({
  franchiseId: z.string().uuid().optional(),
  customerId: z.string().uuid().optional().nullable(),
  customerName: z.string().trim().min(2).max(120),
  customerMobile: z.string().trim().max(15).optional().nullable(),
  serviceType: z.string().trim().min(2).max(80).default("New PAN"),
  panApplicationId: z.string().uuid().optional().nullable(),
  counterCode: z.string().trim().max(12).default("C1"),
  prefix: z.enum(["P", "S"]).default("P"),
});

export const TokenActionSchema = z.object({
  action: z.enum(["call", "recall", "skip", "start", "complete", "cancel", "no_show"]),
  counterCode: z.string().trim().max(12).optional(),
});

export const CreatePaymentOrderSchema = z.object({
  franchiseId: z.string().uuid().optional(),
  customerId: z.string().uuid().optional().nullable(),
  serviceApplicationId: z.string().uuid().optional().nullable(),
  panApplicationId: z.string().uuid().optional().nullable(),
  tokenId: z.string().uuid().optional().nullable(),
  paymentMethod: z.enum(["upi", "qr", "razorpay", "cash", "bank", "card"]),
  officialFeeAmount: z.number().min(0),
  serviceChargeAmount: z.number().min(0),
  gatewayChargeAmount: z.number().min(0).default(0),
  idempotencyKey: z.string().trim().min(8).max(128),
  utrNumber: z.string().trim().max(64).optional().nullable(),
});

export const VerifyPaymentSchema = z.object({
  paymentId: z.string().uuid(),
  razorpayOrderId: z.string().trim().min(5),
  razorpayPaymentId: z.string().trim().min(5),
  razorpaySignature: z.string().trim().min(10),
});

export const RefundRequestSchema = z.object({
  paymentId: z.string().uuid(),
  refundAmount: z.number().positive(),
  refundType: z.enum(["full", "partial"]),
  reason: z.string().trim().min(5).max(500),
  idempotencyKey: z.string().trim().min(8).max(128),
});

export const CommissionRuleSchema = z.object({
  ruleName: z.string().trim().min(3).max(140),
  serviceId: z.string().uuid().optional().nullable(),
  panServiceType: z.string().trim().max(40).optional().nullable(),
  franchiseId: z.string().uuid().optional().nullable(),
  ruleType: z.enum(["fixed", "percentage", "hybrid"]),
  franchiseValue: z.number().min(0),
  hoValue: z.number().min(0).default(0),
  staffIncentiveValue: z.number().min(0).default(0),
  isPromotional: z.boolean().default(false),
  priority: z.number().int().min(1).max(1000).default(10),
  effectiveFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  effectiveTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  isActive: z.boolean().default(true),
});

export const SupportTicketSchema = z.object({
  subject: z.string().trim().min(4).max(180),
  category: z.string().trim().min(2).max(60).default("General"),
  priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
  message: z.string().trim().min(5).max(2000),
});
