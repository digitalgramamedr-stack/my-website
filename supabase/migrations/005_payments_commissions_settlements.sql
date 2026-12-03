-- ============================================================================
-- Migration 005: Payments, Official Fee Separation, Commission Rules & Settlements
-- DIGITAL GRAMAM PRIVATE LIMITED
-- ============================================================================

-- 1. Customer Payments (Strictly Separates Official Pass-Through Fee vs. Service Revenue)
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  payment_ref text NOT NULL,
  idempotency_key text NOT NULL UNIQUE,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  service_application_id uuid,
  pan_application_id uuid REFERENCES public.pan_applications(id) ON DELETE SET NULL,
  token_id uuid REFERENCES public.pan_tokens(id) ON DELETE SET NULL,
  payment_method text NOT NULL CHECK (payment_method IN ('upi', 'qr', 'razorpay', 'cash', 'bank', 'card')),
  customer_amount numeric(12, 2) NOT NULL CHECK (customer_amount > 0),
  official_fee_amount numeric(12, 2) NOT NULL DEFAULT 0.00 CHECK (official_fee_amount >= 0),
  service_charge_amount numeric(12, 2) NOT NULL DEFAULT 0.00 CHECK (service_charge_amount >= 0),
  gateway_charge_amount numeric(12, 2) NOT NULL DEFAULT 0.00 CHECK (gateway_charge_amount >= 0),
  status text NOT NULL DEFAULT 'Pending' CHECK (
    status IN ('Pending', 'Success', 'Failed', 'Refunded', 'Partially Refunded', 'Cancelled')
  ),
  collected_by_model text NOT NULL DEFAULT 'central_collection' CHECK (
    collected_by_model IN ('central_collection', 'automatic_split', 'franchise_collection')
  ),
  gateway_order_id text,
  gateway_payment_id text,
  utr_number text,
  verified_at timestamptz,
  verified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, payment_ref),
  CHECK (round(official_fee_amount + service_charge_amount, 2) = round(customer_amount, 2))
);

CREATE INDEX IF NOT EXISTS idx_payments_franchise_status ON public.payments(franchise_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payments_customer ON public.payments(customer_id);

-- 2. Payment Transactions Log
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  payment_id uuid NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  gateway_provider text NOT NULL DEFAULT 'razorpay',
  gateway_order_id text,
  gateway_payment_id text,
  gateway_signature text,
  utr_number text,
  amount numeric(12, 2) NOT NULL,
  status text NOT NULL,
  raw_response_redacted jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_tx_provider_id
  ON public.payment_transactions(gateway_provider, gateway_payment_id)
  WHERE gateway_payment_id IS NOT NULL;

-- 3. Payment Gateway Webhook Events (Replay Protection)
CREATE TABLE IF NOT EXISTS public.payment_gateway_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  event_id text NOT NULL,
  event_type text NOT NULL,
  signature_valid boolean NOT NULL DEFAULT false,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, event_id)
);

-- 4. Separate Official UTIITSL PAN Fee Remittance Record (Never Counted as DIGITAL GRAMAM Revenue)
CREATE TABLE IF NOT EXISTS public.pan_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  pan_application_id uuid NOT NULL REFERENCES public.pan_applications(id) ON DELETE CASCADE,
  customer_payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  official_fee_amount numeric(12, 2) NOT NULL CHECK (official_fee_amount >= 0),
  official_fee_status text NOT NULL DEFAULT 'pending' CHECK (official_fee_status IN ('pending', 'paid_via_psa', 'verified', 'refunded')),
  official_fee_ref text,
  official_fee_paid_at timestamptz,
  recorded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pan_payment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  pan_payment_id uuid NOT NULL REFERENCES public.pan_payments(id) ON DELETE CASCADE,
  payment_channel text NOT NULL,
  reference_no text,
  amount numeric(12, 2) NOT NULL,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Invoices & Customer Receipts
CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  invoice_no text NOT NULL,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  line_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  official_fee_total numeric(12, 2) NOT NULL DEFAULT 0.00,
  service_charge_total numeric(12, 2) NOT NULL DEFAULT 0.00,
  tax_total numeric(12, 2) NOT NULL DEFAULT 0.00,
  grand_total numeric(12, 2) NOT NULL DEFAULT 0.00,
  issued_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, invoice_no)
);

CREATE TABLE IF NOT EXISTS public.receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  payment_id uuid NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  receipt_no text NOT NULL,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  customer_name text,
  line_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  official_fee_amount numeric(12, 2) NOT NULL DEFAULT 0.00,
  service_charge_amount numeric(12, 2) NOT NULL DEFAULT 0.00,
  total_amount numeric(12, 2) NOT NULL,
  payment_method text NOT NULL,
  transaction_ref text,
  issued_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, receipt_no)
);

-- 6. Refunds (Full & Partial — Triggers Automatic Commission Reversal)
CREATE TABLE IF NOT EXISTS public.pan_refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  payment_id uuid NOT NULL REFERENCES public.payments(id) ON DELETE RESTRICT,
  refund_ref text NOT NULL,
  idempotency_key text NOT NULL UNIQUE,
  refund_amount numeric(12, 2) NOT NULL CHECK (refund_amount > 0),
  refund_type text NOT NULL CHECK (refund_type IN ('full', 'partial')),
  reason text NOT NULL,
  gateway_refund_id text,
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'processed', 'rejected')),
  approved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 7. Head Office Configurable Commission Rules (Zero Hardcoded Percentages)
CREATE TABLE IF NOT EXISTS public.pan_commission_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  rule_name text NOT NULL,
  service_id uuid,
  pan_service_type text,
  franchise_id uuid,
  rule_type text NOT NULL CHECK (rule_type IN ('fixed', 'percentage', 'hybrid')),
  franchise_value numeric(10, 2) NOT NULL DEFAULT 0.00,
  ho_value numeric(10, 2) NOT NULL DEFAULT 0.00,
  staff_incentive_value numeric(10, 2) NOT NULL DEFAULT 0.00,
  is_promotional boolean NOT NULL DEFAULT false,
  priority integer NOT NULL DEFAULT 10,
  effective_from date NOT NULL DEFAULT CURRENT_DATE,
  effective_to date,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_commission_rules_active ON public.pan_commission_rules(organization_id, is_active, effective_from);

-- 8. Settlement Records (3 Configurable Models)
CREATE TABLE IF NOT EXISTS public.settlement_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  settlement_no text NOT NULL,
  settlement_model text NOT NULL DEFAULT 'central_collection' CHECK (
    settlement_model IN ('central_collection', 'automatic_split', 'franchise_collection')
  ),
  direction text NOT NULL DEFAULT 'ho_to_franchise' CHECK (direction IN ('ho_to_franchise', 'franchise_to_ho')),
  period_from date NOT NULL,
  period_to date NOT NULL,
  gross_commission numeric(12, 2) NOT NULL DEFAULT 0.00,
  refund_deductions numeric(12, 2) NOT NULL DEFAULT 0.00,
  gateway_deductions numeric(12, 2) NOT NULL DEFAULT 0.00,
  net_settlement_amount numeric(12, 2) NOT NULL DEFAULT 0.00,
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'paid', 'rejected')),
  payout_reference text,
  payout_date date,
  requested_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, settlement_no)
);

-- 9. Auditable, Idempotent Commission Ledger
CREATE TABLE IF NOT EXISTS public.pan_commission_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  payment_id uuid NOT NULL REFERENCES public.payments(id) ON DELETE RESTRICT,
  rule_id uuid REFERENCES public.pan_commission_rules(id) ON DELETE SET NULL,
  entry_kind text NOT NULL DEFAULT 'credit' CHECK (entry_kind IN ('credit', 'refund_reversal', 'adjustment')),
  customer_amount numeric(12, 2) NOT NULL,
  official_fee numeric(12, 2) NOT NULL DEFAULT 0.00,
  service_charge numeric(12, 2) NOT NULL DEFAULT 0.00,
  gateway_charge numeric(12, 2) NOT NULL DEFAULT 0.00,
  franchise_share numeric(12, 2) NOT NULL DEFAULT 0.00,
  ho_share numeric(12, 2) NOT NULL DEFAULT 0.00,
  staff_incentive numeric(12, 2) NOT NULL DEFAULT 0.00,
  net_payable numeric(12, 2) NOT NULL DEFAULT 0.00,
  settlement_id uuid REFERENCES public.settlement_records(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'accrued' CHECK (status IN ('accrued', 'approved', 'settled', 'reversed')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Strictly prevent duplicate commission credit for the same verified payment
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_commission_credit_per_payment
  ON public.pan_commission_ledger(payment_id)
  WHERE entry_kind = 'credit';

CREATE INDEX IF NOT EXISTS idx_commission_ledger_franchise ON public.pan_commission_ledger(franchise_id, status, created_at DESC);
