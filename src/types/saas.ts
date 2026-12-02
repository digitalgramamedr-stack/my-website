// Multi-Tenant SaaS Platform Types for Digital Gramam (ഡിജിറ്റൽ ഗ്രാമം)

export type SaaSRole =
  | "super_admin"
  | "ho_staff"
  | "franchise_owner"
  | "center_staff"
  | "accountant";

export interface Tenant {
  id: string;
  name: string;
  slug?: string;
  domain?: string | null;
  created_at: string;
}

export interface Center {
  id: string;
  tenant_id?: string | null;
  center_code: string;
  center_name: string;
  district: string;
  location: string;
  address?: string | null;
  phone?: string | null;
  owner_id?: string | null;
  renewal_date?: string | null;
  wallet_balance?: number | null;
  is_active: boolean;
  created_at: string;
}

export interface SaaSProfile {
  id: string;
  tenant_id?: string | null;
  center_id: string | null;
  full_name: string | null;
  email?: string | null;
  phone: string | null;
  role: SaaSRole | string;
  created_at: string;
  centers?: Pick<Center, "id" | "center_code" | "center_name" | "district" | "location" | "wallet_balance"> | null;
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
  is_active: boolean;
  created_at?: string;
}

export interface Customer {
  id: string;
  tenant_id?: string | null;
  center_id: string;
  full_name: string;
  phone: string;
  whatsapp?: string | null;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
  created_at: string;
}

export type ServiceAppStatus = "Received" | "Processing" | "Completed" | "Delivered";
export type PaymentMode = "Cash" | "UPI" | "Card" | "Credit";

export interface ServiceApplication {
  id: string;
  tenant_id?: string | null;
  center_id: string;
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
  services_catalog?: Pick<ServiceCatalogItem, "id" | "service_name" | "service_name_ml" | "category" | "hq_commission_percent"> | null;
  centers?: Pick<Center, "id" | "center_code" | "center_name" | "district"> | null;
}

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
