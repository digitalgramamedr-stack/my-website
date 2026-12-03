-- ============================================================================
-- Migration 003: Customer CRM, Explicit Consents & 10-Stage Digital Services
-- DIGITAL GRAMAM PRIVATE LIMITED
-- ============================================================================

-- 1. Extend existing customers table safely (or create if fresh DB)
CREATE TABLE IF NOT EXISTS public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  center_id uuid,
  franchise_id uuid REFERENCES public.franchises(id) ON DELETE CASCADE,
  auth_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_code text,
  full_name text NOT NULL,
  phone text NOT NULL,
  whatsapp text,
  email text,
  dob date,
  gender text,
  address text,
  notes text,
  is_active boolean NOT NULL DEFAULT true,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS franchise_id uuid;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS auth_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS customer_code text;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS dob date;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS gender text;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE public.customers ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_customers_auth_user ON public.customers(auth_user_id);
CREATE INDEX IF NOT EXISTS idx_customers_code ON public.customers(customer_code);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON public.customers(phone);

-- 2. Customer Addresses
CREATE TABLE IF NOT EXISTS public.customer_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Primary',
  address_line1 text NOT NULL,
  address_line2 text,
  city text,
  district text,
  state text NOT NULL DEFAULT 'Kerala',
  pincode text,
  is_primary boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customer_addresses_customer ON public.customer_addresses(customer_id);

-- 3. Explicit Customer Consents (Append-Only for DPDP / PAN / Aadhaar Compliance)
CREATE TABLE IF NOT EXISTS public.customer_consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  consent_type text NOT NULL CHECK (consent_type IN ('pan_processing', 'digital_service', 'data_retention', 'notifications')),
  consent_version text NOT NULL DEFAULT 'v1.0',
  consent_text text NOT NULL,
  consent_text_hash text,
  accepted_by_customer boolean NOT NULL DEFAULT true,
  ip_address text,
  captured_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  captured_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customer_consents_customer ON public.customer_consents(customer_id, consent_type);

-- 4. Customer Notes
CREATE TABLE IF NOT EXISTS public.customer_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  author_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  note text NOT NULL,
  is_internal boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Service Categories (Includes Digital Services + Printing & Center Services)
CREATE TABLE IF NOT EXISTS public.service_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  code text NOT NULL,
  name_en text NOT NULL,
  name_ml text NOT NULL,
  icon text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, code)
);

-- Seed default categories including Printing & Digital Center categories
DO $$
DECLARE
  v_org_id uuid;
BEGIN
  SELECT id INTO v_org_id FROM public.organizations WHERE slug = 'digital-gramam' LIMIT 1;
  IF v_org_id IS NOT NULL THEN
    INSERT INTO public.service_categories (organization_id, code, name_en, name_ml, sort_order) VALUES
      (v_org_id, 'edistrict', 'e-District & Certificates', 'ഇ-ഡിസ്ട്രിക്ട് & സർട്ടിഫിക്കറ്റുകൾ', 1),
      (v_org_id, 'ksmart', 'K-SMART (LSGD)', 'കെ-സ്മാർട്ട് (പഞ്ചായത്ത് / മുനിസിപ്പാലിറ്റി)', 2),
      (v_org_id, 'revenue', 'Revenue & Registration', 'റവന്യൂ & രജിസ്ട്രേഷൻ', 3),
      (v_org_id, 'pan', 'UTI PAN Services', 'യു.ടി.ഐ പാൻ കാർഡ് സേവനങ്ങൾ', 4),
      (v_org_id, 'identity', 'Aadhaar, Passport & Voter ID', 'ആധാർ, പാസ്പോർട്ട് & വോട്ടർ ഐഡി', 5),
      (v_org_id, 'utility', 'Utility Bill Payments', 'യൂട്ടിലിറ്റി ബിൽ അടവുകൾ', 6),
      (v_org_id, 'printing_bw', 'Black & White Printing', 'ബ്ലാക്ക് & വൈറ്റ് പ്രിന്റിംഗ്', 7),
      (v_org_id, 'printing_color', 'Color Printing', 'കളർ പ്രിന്റിംഗ്', 8),
      (v_org_id, 'photocopy', 'Photocopy & Scanning', 'ഫോട്ടോസ്റ്റാറ്റ് & സ്കാനിംഗ്', 9),
      (v_org_id, 'photo_lamination', 'Photo Print & Lamination', 'ഫോട്ടോ പ്രിന്റ് & ലാമിനേഷൻ', 10),
      (v_org_id, 'id_cards', 'PVC & ID Card Printing', 'പി.വി.സി & ഐഡി കാർഡ് പ്രിന്റിംഗ്', 11),
      (v_org_id, 'online_forms', 'Document & Online Form Assistance', 'ഓൺലൈൻ ഫോം & ഡോക്യുമെന്റ് സേവനങ്ങൾ', 12)
    ON CONFLICT (organization_id, code) DO NOTHING;
  END IF;
END $$;

-- 6. Franchise-Wise Service Pricing & Enablement Overrides
CREATE TABLE IF NOT EXISTS public.service_pricing (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  service_id uuid NOT NULL,
  franchise_id uuid,
  is_enabled boolean NOT NULL DEFAULT true,
  official_fee numeric(12, 2) NOT NULL DEFAULT 0.00 CHECK (official_fee >= 0),
  service_charge numeric(12, 2) NOT NULL DEFAULT 0.00 CHECK (service_charge >= 0),
  franchise_charge numeric(12, 2) NOT NULL DEFAULT 0.00 CHECK (franchise_charge >= 0),
  effective_from date NOT NULL DEFAULT CURRENT_DATE,
  effective_to date,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_service_pricing_lookup ON public.service_pricing(service_id, franchise_id, effective_from);

-- 7. Extend existing service_applications safely for 10-stage workflow
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'service_applications') THEN
    ALTER TABLE public.service_applications ADD COLUMN IF NOT EXISTS organization_id uuid;
    ALTER TABLE public.service_applications ADD COLUMN IF NOT EXISTS application_no text;
    ALTER TABLE public.service_applications ADD COLUMN IF NOT EXISTS assigned_staff_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
    ALTER TABLE public.service_applications ADD COLUMN IF NOT EXISTS submitted_at timestamptz;
    ALTER TABLE public.service_applications ADD COLUMN IF NOT EXISTS completed_at timestamptz;
    ALTER TABLE public.service_applications ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
  END IF;
END $$;

-- 8. Application Documents (Private Storage References + Retention Expiry)
CREATE TABLE IF NOT EXISTS public.application_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  application_id uuid NOT NULL,
  doc_type text NOT NULL,
  file_name text NOT NULL,
  storage_path text NOT NULL,
  mime_type text,
  size_bytes integer,
  verified_status text NOT NULL DEFAULT 'pending' CHECK (verified_status IN ('pending', 'verified', 'rejected')),
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  retention_expires_at timestamptz,
  purged_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_app_docs_application ON public.application_documents(application_id);

-- 9. Application Status History (Append-Only Audit Trail)
CREATE TABLE IF NOT EXISTS public.application_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  application_id uuid NOT NULL,
  from_status text,
  to_status text NOT NULL,
  changed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  remarks text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_app_status_history_app ON public.application_status_history(application_id, created_at DESC);
