// Complete Enterprise Multi-Tenant SaaS Domain Types
// DIGITAL GRAMAM PRIVATE LIMITED

export type SaaSRole =
  | "super_admin"
  | "ho_admin"
  | "ho_staff"
  | "franchise_owner"
  | "franchise_manager"
  | "franchise_staff"
  | "center_staff" // legacy alias mapped to franchise_staff
  | "accountant"
  | "customer";

export type CanonicalRole =
  | "super_admin"
  | "ho_admin"
  | "ho_staff"
  | "franchise_owner"
  | "franchise_manager"
  | "franchise_staff"
  | "accountant"
  | "customer";

export type PermissionCode =
  | "platform.settings"
  | "rbac.manage"
  | "audit.view"
  | "franchises.manage"
  | "franchises.view"
  | "services.manage"
  | "services.view"
  | "customers.manage"
  | "customers.view"
  | "applications.manage"
  | "pan.manage"
  | "pan.configure"
  | "tokens.manage"
  | "payments.collect"
  | "payments.refund"
  | "commissions.configure"
  | "commissions.view"
  | "settlements.request"
  | "settlements.approve"
  | "accounting.manage"
  | "staff.manage"
  | "staff.attendance"
  | "inventory.manage"
  | "support.manage"
  | "reports.view"
  | "portal.self";

export interface Tenant {
  id: string;
  name: string;
  legal_name?: string;
  slug?: string;
  domain?: string | null;
  created_at: string;
}

export interface Center {
  id: string;
  tenant_id?: string | null;
  organization_id?: string | null;
  center_code: string;
  center_name: string;
  district: string;
  location: string;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  owner_id?: string | null;
  owner_name?: string | null;
  renewal_date?: string | null;
  expiry_date?: string | null;
  wallet_balance?: number | null;
  status?: "pending" | "active" | "suspended" | "expired" | "terminated";
  is_active: boolean;
  created_at: string;
}

export interface SaaSProfile {
  id: string;
  tenant_id?: string | null;
  organization_id?: string | null;
  center_id: string | null;
  full_name: string | null;
  email?: string | null;
  phone: string | null;
  role: SaaSRole | string;
  preferred_language?: "en" | "ml";
  mfa_enabled?: boolean;
  created_at: string;
  centers?: Pick<
    Center,
    "id" | "center_code" | "center_name" | "district" | "location" | "wallet_balance"
  > | null;
}

export interface ServiceCatalogItem {
  id: string;
  tenant_id?: string | null;
  service_name: string;
  service_name_ml?: string | null;
  category: string;
  govt_fee: number;
  service_charge: number;
  hq_commission_percent: number;
  required_documents?: string[];
  processing_instructions?: string | null;
  is_active: boolean;
  created_at?: string;
}

export interface Customer {
  id: string;
  tenant_id?: string | null;
  organization_id?: string | null;
  center_id: string;
  franchise_id?: string | null;
  auth_user_id?: string | null;
  customer_code?: string | null;
  full_name: string;
  phone: string;
  whatsapp?: string | null;
  email?: string | null;
  dob?: string | null;
  gender?: string | null;
  address?: string | null;
  notes?: string | null;
  created_at: string;
}

// 10 standardized statuses + backward-compatible legacy statuses
export type WorkflowStatus =
  | "New"
  | "Documents Pending"
  | "Ready for Submission"
  | "Submitted"
  | "Processing"
  | "On Hold"
  | "Approved"
  | "Rejected"
  | "Completed"
  | "Cancelled";

export type ServiceAppStatus = WorkflowStatus | "Received" | "Delivered";
export type PaymentMode = "Cash" | "UPI" | "Card" | "Credit" | "Razorpay" | "Bank";

export interface ServiceApplication {
  id: string;
  tenant_id?: string | null;
  center_id: string;
  application_no?: string | null;
  customer_id: string;
  service_id?: string | null;
  service_name?: string | null;
  govt_ack_no?: string | null;
  govt_fee: number;
  service_charge: number;
  total_amount: number;
  hq_commission_amount?: number | null;
  payment_mode: PaymentMode;
  payment_status?: string | null;
  status: ServiceAppStatus;
  notes?: string | null;
  created_by?: string | null;
  created_at: string;
  updated_at?: string;
  customers?: Pick<Customer, "id" | "full_name" | "phone" | "whatsapp" | "address"> | null;
  services_catalog?: Pick<
    ServiceCatalogItem,
    "id" | "service_name" | "service_name_ml" | "category" | "hq_commission_percent"
  > | null;
  centers?: Pick<Center, "id" | "center_code" | "center_name" | "district"> | null;
}

// UTI PAN Module Types
export type PanServiceType = "new_pan" | "correction" | "reprint" | "epan_assist";
export type PanFormCode = "FORM_93" | "FORM_94" | "FORM_95" | "FORM_96" | "CR_01" | "CR_02" | "EPAN";

export interface PanFormSetting {
  id: string;
  service_type: PanServiceType;
  form_code: PanFormCode;
  form_title_en: string;
  form_title_ml: string;
  applicant_scope: string;
  required_documents: string[];
  official_fee_amount: number;
  default_service_charge: number;
  processing_notes?: string | null;
  is_active: boolean;
}

export interface PanApplication {
  id: string;
  organization_id?: string | null;
  franchise_id: string;
  pan_app_no: string;
  customer_id: string;
  service_type: PanServiceType;
  form_code: PanFormCode;
  applicant_name: string;
  applicant_mobile: string;
  masked_existing_pan?: string | null;
  consent_id?: string | null;
  consent_accepted: boolean;
  document_checklist_state: Record<string, boolean>;
  status: WorkflowStatus;
  integration_mode: "psa_distributor" | "direct_api";
  official_ack_no?: string | null;
  official_portal_ref?: string | null;
  submitted_at?: string | null;
  official_fee: number;
  service_charge: number;
  customer_total: number;
  payment_status: "pending" | "paid" | "refunded" | "partially_refunded";
  rejection_reason?: string | null;
  notes?: string | null;
  completed_at?: string | null;
  created_at: string;
  updated_at?: string;
  customers?: Pick<Customer, "id" | "full_name" | "phone" | "customer_code"> | null;
}

// Token Queue Types
export type TokenStatus =
  | "Waiting"
  | "Called"
  | "Processing"
  | "Completed"
  | "Cancelled"
  | "No Show"
  | "Skipped";

export interface PanToken {
  id: string;
  franchise_id: string;
  token_date: string;
  sequence_no: number;
  token_number: string;
  customer_id?: string | null;
  customer_name: string;
  customer_mobile?: string | null;
  pan_service_type: string;
  pan_application_id?: string | null;
  counter_code: string;
  status: TokenStatus;
  recall_count: number;
  called_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  created_at: string;
}

export interface PublicTokenDisplayItem {
  id: string;
  token_number: string;
  counter_code: string;
  status: TokenStatus;
  called_at?: string | null;
  updated_at?: string | null;
}

// Payment, Commission & Settlement Types
export type PaymentStatus =
  | "Pending"
  | "Success"
  | "Failed"
  | "Refunded"
  | "Partially Refunded"
  | "Cancelled";

export type SettlementModel =
  | "central_collection"
  | "automatic_split"
  | "franchise_collection";

export interface PaymentRecord {
  id: string;
  franchise_id: string;
  payment_ref: string;
  idempotency_key: string;
  customer_id?: string | null;
  service_application_id?: string | null;
  pan_application_id?: string | null;
  token_id?: string | null;
  payment_method: "upi" | "qr" | "razorpay" | "cash" | "bank" | "card";
  customer_amount: number;
  official_fee_amount: number;
  service_charge_amount: number;
  gateway_charge_amount: number;
  status: PaymentStatus;
  collected_by_model: SettlementModel;
  gateway_order_id?: string | null;
  gateway_payment_id?: string | null;
  utr_number?: string | null;
  verified_at?: string | null;
  created_at: string;
}

export interface CommissionRule {
  id: string;
  rule_name: string;
  service_id?: string | null;
  pan_service_type?: string | null;
  franchise_id?: string | null;
  rule_type: "fixed" | "percentage" | "hybrid";
  franchise_value: number;
  ho_value: number;
  staff_incentive_value: number;
  is_promotional: boolean;
  priority: number;
  effective_from: string;
  effective_to?: string | null;
  is_active: boolean;
}

export interface CommissionLedgerEntry {
  id: string;
  franchise_id: string;
  payment_id: string;
  rule_id?: string | null;
  entry_kind: "credit" | "refund_reversal" | "adjustment";
  customer_amount: number;
  official_fee: number;
  service_charge: number;
  gateway_charge: number;
  franchise_share: number;
  ho_share: number;
  staff_incentive: number;
  net_payable: number;
  settlement_id?: string | null;
  status: "accrued" | "approved" | "settled" | "reversed";
  notes?: string | null;
  created_at: string;
}

export interface SettlementRecord {
  id: string;
  franchise_id: string;
  settlement_no: string;
  settlement_model: SettlementModel;
  direction: "ho_to_franchise" | "franchise_to_ho";
  period_from: string;
  period_to: string;
  gross_commission: number;
  refund_deductions: number;
  gateway_deductions: number;
  net_settlement_amount: number;
  status: "requested" | "approved" | "paid" | "rejected";
  payout_reference?: string | null;
  payout_date?: string | null;
  notes?: string | null;
  created_at: string;
}

// Accounting, Staff, Inventory, Support & Notifications
export type AccountEntryType = "income" | "expense";

export interface AccountEntry {
  id: string;
  tenant_id?: string | null;
  center_id: string;
  entry_type: AccountEntryType;
  category: string;
  description: string;
  amount: number;
  hq_commission?: number | null;
  payment_mode: PaymentMode | "Bank";
  application_id?: string | null;
  entry_date: string;
  created_by?: string | null;
  created_at: string;
  centers?: Pick<Center, "id" | "center_code" | "center_name" | "district"> | null;
}

export interface StaffMember {
  id: string;
  franchise_id: string;
  auth_user_id?: string | null;
  staff_code: string;
  full_name: string;
  phone: string;
  email?: string | null;
  designation: string;
  role_code: string;
  monthly_salary: number;
  joined_date: string;
  is_active: boolean;
}

export interface StaffAttendance {
  id: string;
  franchise_id: string;
  staff_id: string;
  attendance_date: string;
  check_in_at?: string | null;
  check_out_at?: string | null;
  status: "present" | "half_day" | "absent" | "leave" | "late";
  notes?: string | null;
}

export interface ProductItem {
  id: string;
  franchise_id?: string | null;
  sku: string;
  barcode?: string | null;
  product_name: string;
  category_name: string;
  image_url?: string | null;
  purchase_price: number;
  selling_price: number;
  stock_quantity: number;
  min_stock_alert: number;
  is_active: boolean;
}

export interface SupportTicket {
  id: string;
  franchise_id?: string | null;
  ticket_no: string;
  ticket_source: "customer" | "franchise" | "internal";
  subject: string;
  category: string;
  priority: "low" | "medium" | "high" | "urgent";
  status: "Open" | "Assigned" | "In Progress" | "Resolved" | "Closed";
  resolution_details?: string | null;
  created_at: string;
}

export interface AppNotification {
  id: string;
  event_code: string;
  channel: "in_app" | "email" | "sms" | "whatsapp";
  title: string;
  message: string;
  link_url?: string | null;
  status: "queued" | "sent" | "failed" | "read";
  read_at?: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  tenant_id?: string | null;
  center_id?: string | null;
  actor_id?: string | null;
  actor_name?: string | null;
  actor_role?: string | null;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  details?: Record<string, unknown> | null;
  created_at: string;
}
