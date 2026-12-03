# DIGITAL GRAMAM — Database Design & Entity-Relationship Specification

**Engine:** PostgreSQL 15+ (Managed via Supabase)  
**Isolation Model:** Shared Database, Shared Schema, Strict Multi-Tenant (`organization_id` + `franchise_id`) with PostgreSQL Row Level Security (RLS)  
**Financial Precision:** `NUMERIC(12, 2)` for all currency values (never floating-point `float`/`real`)

---

## 1. Migration & Compatibility Strategy with Existing Database

Our inspection confirmed live tables in the current Supabase project (`tenants`, `centers`, `profiles`, `services_catalog`, `customers`, `service_applications`, `account_entries`, `audit_logs`, `franchise_applications`, `branches`, `b2b_orders`, `wallet_transactions`).

To satisfy **Development Rule #2 & #3** (*do not overwrite existing files unnecessarily; do not delete working features*):
- New migrations (`002_*` through `008_*`) will be **purely additive and backward-compatible**.
- Existing `centers` records will map directly to `franchises` (either extending `centers` with compatibility views or migrating `centers` → `franchises` with a `centers` SQL view/sync trigger so existing pages never break during phased rollout).
- Existing `profiles` records will sync cleanly with `users`, `roles`, and `user_roles`.
- All new tables enforce `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`, `created_at timestamptz NOT NULL DEFAULT now()`, `updated_at timestamptz NOT NULL DEFAULT now()`, and `deleted_at timestamptz` (soft delete where appropriate).

---

## 2. High-Level Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    organizations ||--o{ franchises : owns
    organizations ||--o{ users : contains
    organizations ||--o{ services : defines
    organizations ||--o{ pan_commission_rules : configures

    roles ||--o{ role_permissions : grants
    permissions ||--o{ role_permissions : mapped_to
    users ||--o{ user_roles : assigned
    roles ||--o{ user_roles : typed_as

    franchises ||--o{ franchise_documents : stores
    franchises ||--|| franchise_settings : has
    franchises ||--o{ staff : employs
    franchises ||--o{ customers : serves
    franchises ||--o{ service_applications : processes
    franchises ||--o{ pan_applications : processes
    franchises ||--o{ pan_tokens : issues
    franchises ||--o{ pan_service_counters : operates
    franchises ||--o{ payments : collects
    franchises ||--o{ settlement_records : settles

    customers ||--o{ customer_addresses : has
    customers ||--o{ customer_consents : signs
    customers ||--o{ customer_notes : has
    customers ||--o{ service_applications : submits
    customers ||--o{ pan_applications : submits

    service_categories ||--o{ services : groups
    services ||--o{ service_pricing : overrides
    services ||--o{ service_applications : instantiated_as
    service_applications ||--o{ application_documents : attaches
    service_applications ||--o{ application_status_history : tracks

    pan_applications ||--o{ pan_application_documents : attaches
    pan_applications ||--o{ pan_application_status_history : tracks
    pan_applications ||--o{ pan_tokens : queues
    pan_applications ||--o{ pan_payments : billed_via
    pan_applications ||--o{ pan_commission_ledger : earns

    pan_tokens ||--o{ pan_token_history : logs
    pan_service_counters ||--o{ pan_tokens : serves

    payments ||--o{ payment_transactions : records
    payments ||--o{ payment_gateway_events : webhooks
    payments ||--o| invoices : generates
    payments ||--o| receipts : issues
    payments ||--o{ pan_refunds : refunds

    settlement_records ||--o{ pan_commission_ledger : settles
    staff ||--o{ staff_attendance : logs
    staff ||--o{ staff_leaves : requests

    product_categories ||--o{ products : classifies
    suppliers ||--o{ products : supplies
    products ||--o{ stock_movements : adjusts
    orders ||--o{ order_items : contains
    orders ||--o| deliveries : ships

    users ||--o{ notifications : receives
    franchises ||--o{ support_tickets : raises
    support_tickets ||--o{ support_messages : threads
```

---

## 3. Complete Normalized PostgreSQL Schema Specification

### 3.1 Core & Multi-Tenant Tables (`002_core_saas_rbac_organizations.sql`)

| Table | Key Columns | Constraints & Indexes |
| :--- | :--- | :--- |
| `organizations` | `id`, `name`, `legal_name`, `slug`, `domain`, `gstin`, `cin`, `logo_url`, `status`, `created_at`, `updated_at` | `UNIQUE(slug)`, default row for `DIGITAL GRAMAM PRIVATE LIMITED` |
| `users` | `id` (FK `auth.users`), `organization_id`, `franchise_id`, `full_name`, `email`, `phone`, `preferred_language` (`en`/`ml`), `mfa_enabled`, `is_active`, `last_login_at`, `deleted_at` | `INDEX(organization_id, franchise_id)`, `UNIQUE(email)` |
| `roles` | `id`, `organization_id`, `code` (`super_admin`, `ho_admin`, `ho_staff`, `franchise_owner`, `franchise_manager`, `franchise_staff`, `accountant`, `customer`), `name`, `is_system` | `UNIQUE(organization_id, code)` |
| `permissions` | `id`, `code` (e.g., `pan.create`, `finance.view`, `settlement.approve`), `module`, `description` | `UNIQUE(code)` |
| `role_permissions` | `role_id`, `permission_id` | Composite PK `(role_id, permission_id)` |
| `user_roles` | `id`, `user_id`, `role_id`, `organization_id`, `franchise_id`, `assigned_by`, `created_at` | `UNIQUE(user_id, role_id, franchise_id)` |
| `franchises` | `id`, `organization_id`, `franchise_code`, `franchise_name`, `owner_user_id`, `owner_name`, `email`, `phone`, `whatsapp`, `address`, `location`, `district`, `state`, `pincode`, `status` (`pending`/`active`/`suspended`/`expired`/`terminated`), `agreement_signed_at`, `renewal_date`, `expiry_date`, `wallet_balance NUMERIC(12,2)`, `deleted_at` | `UNIQUE(organization_id, franchise_code)`, `CHECK(wallet_balance >= 0)`, `INDEX(organization_id, status, district)` |
| `franchise_documents` | `id`, `organization_id`, `franchise_id`, `doc_type` (`agreement`/`kyc`/`shop_proof`/`pan_auth`), `storage_path`, `verified_by`, `verified_at`, `status` | `INDEX(franchise_id, doc_type)` |
| `franchise_settings` | `id`, `organization_id`, `franchise_id`, `settlement_model` (`central_collection`/`automatic_split`/`franchise_collection`), `allow_cash_collection`, `token_prefix`, `receipt_footer_ml`, `receipt_footer_en`, `enabled_modules JSONB` | `UNIQUE(franchise_id)` |

---

### 3.2 Customer Management / CRM Tables (`003_crm_and_digital_services.sql`)

| Table | Key Columns | Constraints & Indexes |
| :--- | :--- | :--- |
| `customers` | `id`, `organization_id`, `franchise_id`, `auth_user_id` (nullable FK `users` for Customer Portal), `customer_code`, `full_name`, `mobile`, `whatsapp`, `email`, `dob` (nullable, only where required), `gender`, `is_active`, `deleted_at` | `UNIQUE(organization_id, customer_code)`, `INDEX(franchise_id, mobile)`, `INDEX(auth_user_id)` |
| `customer_addresses` | `id`, `organization_id`, `franchise_id`, `customer_id`, `label`, `address_line1`, `address_line2`, `city`, `district`, `state`, `pincode`, `is_primary` | `INDEX(customer_id)` |
| `customer_consents` | `id`, `organization_id`, `franchise_id`, `customer_id`, `consent_type` (`pan_processing`/`digital_service`/`data_retention`), `consent_version`, `consent_text_hash`, `accepted_by_customer`, `ip_address`, `captured_by`, `captured_at` | Append-only (`NO UPDATE/DELETE`), `INDEX(customer_id, consent_type)` |
| `customer_notes` | `id`, `organization_id`, `franchise_id`, `customer_id`, `author_id`, `note`, `is_internal`, `created_at` | `INDEX(customer_id, created_at DESC)` |

---

### 3.3 Digital Service Management Tables (`003_crm_and_digital_services.sql`)

| Table | Key Columns | Constraints & Indexes |
| :--- | :--- | :--- |
| `service_categories` | `id`, `organization_id`, `code`, `name_en`, `name_ml`, `icon`, `sort_order`, `is_active` | `UNIQUE(organization_id, code)` |
| `services` | `id`, `organization_id`, `category_id`, `service_code`, `name_en`, `name_ml`, `description_en`, `description_ml`, `official_fee NUMERIC(12,2)`, `default_service_charge NUMERIC(12,2)`, `default_franchise_charge NUMERIC(12,2)`, `required_documents JSONB`, `processing_instructions TEXT`, `portal_url`, `is_active` | `UNIQUE(organization_id, service_code)`, `CHECK(official_fee >= 0)` |
| `service_pricing` | `id`, `organization_id`, `service_id`, `franchise_id` (null = default), `is_enabled`, `official_fee`, `service_charge`, `franchise_share_type` (`fixed`/`percent`), `franchise_share_value`, `effective_from`, `effective_to` | `INDEX(service_id, franchise_id, effective_from)` |
| `service_applications` | `id`, `organization_id`, `franchise_id`, `application_no`, `customer_id`, `service_id`, `service_name_snapshot`, `status` (`New`, `Documents Pending`, `Ready for Submission`, `Submitted`, `Processing`, `On Hold`, `Approved`, `Rejected`, `Completed`, `Cancelled`), `official_ack_no`, `official_fee`, `service_charge`, `total_amount`, `payment_status`, `assigned_staff_id`, `submitted_at`, `completed_at`, `notes`, `deleted_at` | `UNIQUE(organization_id, application_no)`, `INDEX(franchise_id, status, created_at DESC)` |
| `application_documents` | `id`, `organization_id`, `franchise_id`, `application_id`, `doc_type`, `storage_path`, `mime_type`, `size_bytes`, `uploaded_by`, `retention_expires_at`, `verified_status` | Private bucket path only; `INDEX(application_id)` |
| `application_status_history` | `id`, `organization_id`, `franchise_id`, `application_id`, `from_status`, `to_status`, `changed_by`, `remarks`, `created_at` | Append-only, `INDEX(application_id, created_at DESC)` |

---

### 3.4 UTI PAN Card & Token Queue Tables (`004_pan_module_and_tokens.sql`)

| Table | Key Columns | Constraints & Indexes |
| :--- | :--- | :--- |
| `pan_fee_settings` | `id`, `organization_id`, `service_type` (`new_pan`/`correction`/`reprint`/`epan_assist`), `form_code` (`FORM_93`/`FORM_94`/`FORM_95`/`FORM_96`/`CR_01`/`CR_02`), `form_title`, `required_docs JSONB`, `official_fee_amount NUMERIC(12,2)`, `default_service_charge NUMERIC(12,2)`, `effective_from`, `effective_to`, `is_active` | Configurable without code deploy; `INDEX(organization_id, form_code, is_active)` |
| `pan_applications` | `id`, `organization_id`, `franchise_id`, `pan_app_no`, `customer_id`, `service_type`, `form_code`, `applicant_category`, `applicant_name`, `masked_existing_pan` (only last 4 visible where needed), `consent_id` (FK `customer_consents`), `status` (10 statuses), `integration_mode` (`psa_distributor`/`direct_api`), `official_ack_no`, `official_portal_ref`, `submitted_at`, `official_fee NUMERIC(12,2)`, `service_charge NUMERIC(12,2)`, `customer_total NUMERIC(12,2)`, `payment_status`, `assigned_staff_id`, `rejection_reason`, `completed_at`, `deleted_at` | `UNIQUE(organization_id, pan_app_no)`, `UNIQUE(organization_id, official_ack_no)` WHERE NOT NULL, `INDEX(franchise_id, status, created_at DESC)` |
| `pan_application_documents` | `id`, `organization_id`, `franchise_id`, `pan_application_id`, `checklist_code` (`poi`/`poa`/`dob`/`photo`/`signature`/`existing_pan`), `storage_path`, `checksum_sha256`, `is_verified`, `verified_by`, `retention_delete_at`, `purged_at` | Private encrypted bucket; auto-retention tracking |
| `pan_application_status_history` | `id`, `organization_id`, `franchise_id`, `pan_application_id`, `from_status`, `to_status`, `changed_by`, `remarks`, `created_at` | Append-only |
| `pan_service_counters` | `id`, `organization_id`, `franchise_id`, `counter_code` (e.g., `C1`, `C2`), `counter_name`, `assigned_staff_id`, `is_active` | `UNIQUE(franchise_id, counter_code)` |
| `pan_token_counters` | `id`, `organization_id`, `franchise_id`, `token_date DATE`, `prefix` (`P`/`S`), `last_sequence INTEGER NOT NULL DEFAULT 0` | `UNIQUE(franchise_id, token_date, prefix)` — locked with `FOR UPDATE` during atomic generation |
| `pan_tokens` | `id`, `organization_id`, `franchise_id`, `token_date DATE`, `sequence_no INTEGER`, `token_number` (e.g., `P-001`), `customer_id`, `customer_display_name` (used only on slip, NOT public TV), `pan_service_type`, `pan_application_id`, `counter_id`, `assigned_staff_id`, `status` (`Waiting`, `Called`, `Processing`, `Completed`, `Cancelled`, `No Show`, `Skipped`), `called_at`, `started_at`, `completed_at`, `recall_count` | `UNIQUE(franchise_id, token_date, token_number)`, `INDEX(franchise_id, token_date, status)` |
| `pan_token_history` | `id`, `organization_id`, `franchise_id`, `token_id`, `action`, `from_status`, `to_status`, `counter_id`, `actor_id`, `created_at` | Append-only |
| `pan_integration_settings` | `id`, `organization_id`, `franchise_id` (null = org default), `mode` (`psa_distributor`/`direct_api`), `psa_portal_url`, `api_enabled BOOLEAN DEFAULT false`, `authorization_ref`, `updated_by` | Never stores external portal passwords! |
| `pan_audit_logs` | `id`, `organization_id`, `franchise_id`, `pan_application_id`, `actor_id`, `action`, `metadata JSONB`, `ip_address`, `created_at` | Append-only |

---

### 3.5 Payments, Commissions & Settlements (`005_payments_commissions_settlements.sql`)

| Table | Key Columns | Constraints & Indexes |
| :--- | :--- | :--- |
| `payments` | `id`, `organization_id`, `franchise_id`, `payment_ref`, `idempotency_key`, `customer_id`, `service_application_id`, `pan_application_id`, `token_id`, `payment_method` (`upi`/`qr`/`razorpay`/`cash`/`bank`), `customer_amount NUMERIC(12,2)`, `official_fee_amount NUMERIC(12,2)`, `service_charge_amount NUMERIC(12,2)`, `gateway_charge_amount NUMERIC(12,2)`, `status` (`Pending`, `Success`, `Failed`, `Refunded`, `Partially Refunded`, `Cancelled`), `collected_by_model` (`central`/`franchise`), `verified_at`, `verified_by` | `UNIQUE(idempotency_key)`, `UNIQUE(organization_id, payment_ref)`, `CHECK(customer_amount = official_fee_amount + service_charge_amount)` |
| `payment_transactions` | `id`, `organization_id`, `franchise_id`, `payment_id`, `gateway_provider` (`razorpay`/`upi_manual`/`cash`), `gateway_order_id`, `gateway_payment_id`, `gateway_signature`, `utr_number`, `amount`, `status`, `raw_response_redacted JSONB`, `created_at` | `UNIQUE(gateway_provider, gateway_payment_id)` WHERE NOT NULL |
| `payment_gateway_events` | `id`, `provider`, `event_id`, `event_type`, `signature_valid BOOLEAN`, `payload JSONB`, `processed_at`, `created_at` | `UNIQUE(provider, event_id)` (webhook replay protection) |
| `pan_payments` | `id`, `organization_id`, `franchise_id`, `pan_application_id`, `customer_payment_id` (FK `payments`), `official_fee_amount NUMERIC(12,2)`, `official_fee_status` (`pending`/`paid_via_psa`/`verified`), `official_fee_ref`, `official_fee_paid_at`, `recorded_by` | Explicitly separates official UTIITSL fee remittance from customer revenue |
| `pan_payment_transactions` | `id`, `organization_id`, `franchise_id`, `pan_payment_id`, `payment_channel`, `reference_no`, `amount`, `status`, `created_at` | `INDEX(pan_payment_id)` |
| `invoices` & `receipts` | `id`, `organization_id`, `franchise_id`, `payment_id`, `receipt_no`, `customer_id`, `line_items JSONB` (separating Official Fee vs. Service Charge), `total_amount`, `issued_at`, `pdf_storage_path` | `UNIQUE(organization_id, receipt_no)` |
| `pan_refunds` | `id`, `organization_id`, `franchise_id`, `payment_id`, `refund_ref`, `idempotency_key`, `refund_amount`, `refund_type` (`full`/`partial`), `reason`, `gateway_refund_id`, `status`, `approved_by`, `processed_at` | `UNIQUE(idempotency_key)`, triggers automatic commission reversal |
| `pan_commission_rules` | `id`, `organization_id`, `service_id`, `pan_service_type`, `franchise_id` (null = all), `rule_type` (`fixed`/`percentage`/`hybrid`), `franchise_value`, `ho_value`, `staff_incentive_value`, `is_promotional`, `priority`, `effective_from`, `effective_to`, `is_active` | Zero hardcoded split %; effective-date resolution |
| `pan_commission_ledger` / `commission_entries` | `id`, `organization_id`, `franchise_id`, `payment_id`, `rule_id`, `entry_kind` (`credit`/`refund_reversal`/`adjustment`), `customer_amount`, `official_fee`, `service_charge`, `gateway_charge`, `franchise_share`, `ho_share`, `staff_incentive`, `net_payable`, `settlement_id`, `status` (`accrued`/`approved`/`settled`/`reversed`) | `UNIQUE(payment_id, entry_kind)` for `credit` — prevents duplicate commission generation! |
| `pan_settlements` / `settlement_records` | `id`, `organization_id`, `franchise_id`, `settlement_no`, `settlement_model`, `period_from`, `period_to`, `gross_commission`, `deductions`, `net_settlement_amount`, `direction` (`ho_to_franchise`/`franchise_to_ho`), `status` (`requested`/`approved`/`paid`/`rejected`), `payout_reference`, `payout_date`, `approved_by` | `UNIQUE(organization_id, settlement_no)`, `INDEX(franchise_id, status)` |

---

### 3.6 Accounting, Staff, Inventory, Notifications, Support & System (`006_*`, `007_*`)

| Domain | Tables | Highlights |
| :--- | :--- | :--- |
| **Accounting** | `expense_categories`, `income_entries`, `expense_entries`, `financial_audit_logs` | Cash book (`mode = cash`), bank book (`mode IN ('upi','bank','razorpay')`), append-only reversal model (no silent edits/deletes), official fees excluded from revenue |
| **Staff** | `staff`, `staff_attendance`, `staff_leaves`, `staff_activity_logs` | Unique `staff_code` per franchise, daily `UNIQUE(staff_id, attendance_date)` check-in/out, leave approval workflow, salary metadata restricted to owner/HO |
| **Inventory & E-Commerce** | `product_categories`, `suppliers`, `products`, `stock_movements`, `orders`, `order_items`, `deliveries` | SKU & barcode unique per org, `min_stock_level` alerts, supports both B2B franchise orders and B2C customer orders |
| **Communication & Support** | `notification_templates`, `notifications`, `support_tickets`, `support_messages` | Bilingual templates (`en`/`ml`), channel delivery logs (`in_app`/`email`/`sms`/`whatsapp`), unique `ticket_no`, priority & SLA tracking |
| **System & Governance** | `audit_logs`, `system_settings`, `integration_settings`, `backup_logs` | Immutable audit trail of all auth, RBAC, franchise, PAN, payment, and export events; backup verification log |

---

## 4. Row Level Security (RLS) Policy Pattern

Every tenant-scoped table enables `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` and uses `SECURITY DEFINER` helper functions (`public.current_org_id()`, `public.current_franchise_id()`, `public.has_role(...)`) to prevent recursive policy errors:

```sql
-- Standard Franchise Isolation Policy Template
CREATE POLICY "tenant_franchise_isolation_select" ON public.pan_applications
  FOR SELECT TO authenticated
  USING (
    organization_id = public.current_org_id()
    AND deleted_at IS NULL
    AND (
      public.has_any_role(ARRAY['super_admin', 'ho_admin', 'ho_staff', 'accountant'])
      OR franchise_id = public.current_franchise_id()
      OR customer_id IN (SELECT id FROM public.customers WHERE auth_user_id = auth.uid())
    )
  );
```
- **Zero-trust financial writes:** Sensitive financial tables (`payments`, `pan_commission_ledger`, `settlement_records`, `financial_audit_logs`) forbid direct client `INSERT`/`UPDATE`/`DELETE` — writes occur ONLY via authenticated server-side API routes & atomic PostgreSQL RPC transactions.
