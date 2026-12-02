export type UserRole = "admin" | "partner" | "customer";

export type FranchisePlan =
  | "Basic Partner Plan - ₹6999"
  | "Complete Startup Plan - ₹14999";

export type ApplicationStatus = "pending" | "approved" | "rejected";

export type B2BServiceType =
  | "PVC ID Card"
  | "School ID Card"
  | "Rubber Stamp"
  | "Bulk DTP/Print"
  | "PAN Coupon Topup";

export type B2BOrderStatus = "pending" | "printing" | "dispatched" | "delivered";

export type WalletTxType = "credit" | "debit";
export type WalletTxStatus = "pending" | "approved" | "rejected";

export interface Profile {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: UserRole;
  branch_id: string | null;
  created_at: string;
  updated_at?: string;
}

export interface FranchiseApplication {
  id: string;
  applicant_name: string;
  phone: string;
  whatsapp: string;
  district: string;
  location_city: string;
  plan_selected: FranchisePlan;
  has_shop: boolean;
  status: ApplicationStatus;
  created_at: string;
}

export interface Branch {
  id: string;
  owner_id: string | null;
  branch_code: string;
  branch_name: string;
  district: string;
  location: string;
  address: string;
  phone: string;
  wallet_balance: number;
  is_active: boolean;
  created_at: string;
}

export interface B2BOrder {
  id: string;
  branch_id: string;
  service_type: B2BServiceType;
  quantity: number;
  unit_price: number;
  total_amount: number;
  design_file_url: string | null;
  notes: string | null;
  status: B2BOrderStatus;
  courier_tracking: string | null;
  created_at: string;
  updated_at?: string;
  branches?: Pick<Branch, "branch_code" | "branch_name" | "district" | "location" | "phone"> | null;
}

export interface WalletTransaction {
  id: string;
  branch_id: string;
  type: WalletTxType;
  amount: number;
  description: string;
  reference_id: string | null;
  status: WalletTxStatus;
  created_at: string;
  branches?: Pick<Branch, "branch_code" | "branch_name" | "district" | "phone"> | null;
}
