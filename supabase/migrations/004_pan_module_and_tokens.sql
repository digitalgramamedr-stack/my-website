-- ============================================================================
-- Migration 004: UTI PAN Card Module (Forms 93-96, CR-01/02) & Atomic Token Queue
-- DIGITAL GRAMAM PRIVATE LIMITED
-- ============================================================================

-- 1. Configurable PAN Form & Fee Rules (Updateable without code changes)
CREATE TABLE IF NOT EXISTS public.pan_fee_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  service_type text NOT NULL CHECK (service_type IN ('new_pan', 'correction', 'reprint', 'epan_assist')),
  form_code text NOT NULL CHECK (form_code IN ('FORM_93', 'FORM_94', 'FORM_95', 'FORM_96', 'CR_01', 'CR_02', 'EPAN')),
  form_title_en text NOT NULL,
  form_title_ml text NOT NULL,
  applicant_scope text NOT NULL,
  required_documents jsonb NOT NULL DEFAULT '[]'::jsonb,
  official_fee_amount numeric(12, 2) NOT NULL DEFAULT 0.00 CHECK (official_fee_amount >= 0),
  default_service_charge numeric(12, 2) NOT NULL DEFAULT 0.00 CHECK (default_service_charge >= 0),
  processing_notes text,
  effective_from date NOT NULL DEFAULT CURRENT_DATE,
  effective_to date,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, form_code)
);

-- Seed configurable PAN form rules (official_fee_amount & service_charge editable by HO)
DO $$
DECLARE
  v_org_id uuid;
BEGIN
  SELECT id INTO v_org_id FROM public.organizations WHERE slug = 'digital-gramam' LIMIT 1;
  IF v_org_id IS NOT NULL THEN
    INSERT INTO public.pan_fee_settings (
      organization_id, service_type, form_code, form_title_en, form_title_ml, applicant_scope,
      required_documents, official_fee_amount, default_service_charge, processing_notes
    ) VALUES
      (
        v_org_id, 'new_pan', 'FORM_93', 'Form 93 — Indian Individual (New PAN)',
        'ഫോം 93 — ഇന്ത്യൻ വ്യക്തി (പുതിയ പാൻ)', 'Indian Citizen Individual',
        '["Proof of Identity (Aadhaar/Passport/Voter ID/DL)", "Proof of Address", "Proof of Date of Birth", "2 Passport Size Photos", "Applicant Signature"]'::jsonb,
        107.00, 93.00, 'Submit through authorized UTIITSL PSA portal after verifying original documents and obtaining signed customer consent.'
      ),
      (
        v_org_id, 'new_pan', 'FORM_94', 'Form 94 — Indian Non-Individual Entity',
        'ഫോം 94 — സ്ഥാപനങ്ങൾ / കമ്പനികൾ (പുതിയ പാൻ)', 'Firm / Company / Trust / HUF / AOP / Society',
        '["Certificate of Registration / Incorporation / Partnership Deed / Trust Deed", "Office Address Proof", "Authorized Signatory Photo ID", "Entity Seal & Authorized Signature"]'::jsonb,
        107.00, 143.00, 'Verify entity registration certificate and authorized signatory credentials before PSA entry.'
      ),
      (
        v_org_id, 'new_pan', 'FORM_95', 'Form 95 — Foreign Individual (New PAN)',
        'ഫോം 95 — വിദേശ പൗരൻ (പുതിയ പാൻ)', 'Foreign Citizen Individual',
        '["Passport / OCI / PIO Card Copy", "Overseas or Indian Address Proof", "2 Passport Size Photos", "Applicant Signature"]'::jsonb,
        1017.00, 283.00, 'Verify apostilled/attested documents and international dispatch fee if physical card requested.'
      ),
      (
        v_org_id, 'new_pan', 'FORM_96', 'Form 96 — Foreign Entity (New PAN)',
        'ഫോം 96 — വിദേശ സ്ഥാപനം (പുതിയ പാൻ)', 'Foreign Company / Entity',
        '["Apostilled / Attested Registration Certificate", "Foreign / Indian Office Address Proof", "Authorized Representative ID & Board Resolution"]'::jsonb,
        1017.00, 483.00, 'Requires attested corporate documentation per current Income Tax / UTIITSL rules.'
      ),
      (
        v_org_id, 'correction', 'CR_01', 'CR-01 — Individual PAN Correction / Reprint',
        'CR-01 — വ്യക്തിഗത പാൻ തിരുത്തൽ / റീപ്രിന്റ്', 'Existing Individual PAN Holder',
        '["Copy of Existing PAN Card / Allotment Letter", "Supporting Proof for Change (Name / DOB / Father Name)", "Proof of Identity & Address", "2 Passport Size Photos"]'::jsonb,
        107.00, 93.00, 'Confirm exact fields to be corrected and collect Gazette/Affidavit where required for major name changes.'
      ),
      (
        v_org_id, 'correction', 'CR_02', 'CR-02 — Non-Individual PAN Correction / Reprint',
        'CR-02 — സ്ഥാപന പാൻ തിരുത്തൽ / റീപ്രിന്റ്', 'Existing Entity PAN Holder',
        '["Copy of Existing Entity PAN", "Amended Registration Certificate / Deed", "Authorized Signatory ID & Seal"]'::jsonb,
        107.00, 143.00, 'Verify revised registration certificate matching requested correction.'
      )
    ON CONFLICT (organization_id, form_code) DO NOTHING;
  END IF;
END $$;

-- 2. PAN Integration Settings (Mode 1 PSA Active; Mode 2 Direct API Hard-Disabled by Default)
CREATE TABLE IF NOT EXISTS public.pan_integration_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid,
  mode text NOT NULL DEFAULT 'psa_distributor' CHECK (mode IN ('psa_distributor', 'direct_api')),
  psa_portal_url text NOT NULL DEFAULT 'https://www.pan.utiitsl.com/',
  api_enabled boolean NOT NULL DEFAULT false,
  authorization_ref text,
  notes text DEFAULT 'Mode 1 (Authorized Distributor / PSA) active. Never store external UTIITSL passwords.',
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. PAN Applications (Full 16-Step Compliant Workflow)
CREATE TABLE IF NOT EXISTS public.pan_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  pan_app_no text NOT NULL,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  service_type text NOT NULL CHECK (service_type IN ('new_pan', 'correction', 'reprint', 'epan_assist')),
  form_code text NOT NULL CHECK (form_code IN ('FORM_93', 'FORM_94', 'FORM_95', 'FORM_96', 'CR_01', 'CR_02', 'EPAN')),
  applicant_name text NOT NULL,
  applicant_mobile text NOT NULL,
  masked_existing_pan text,
  consent_id uuid REFERENCES public.customer_consents(id) ON DELETE SET NULL,
  consent_accepted boolean NOT NULL DEFAULT false,
  document_checklist_state jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'New' CHECK (
    status IN (
      'New', 'Documents Pending', 'Ready for Submission', 'Submitted',
      'Processing', 'On Hold', 'Approved', 'Rejected', 'Completed', 'Cancelled'
    )
  ),
  integration_mode text NOT NULL DEFAULT 'psa_distributor' CHECK (integration_mode IN ('psa_distributor', 'direct_api')),
  official_ack_no text,
  official_portal_ref text,
  submitted_at timestamptz,
  official_fee numeric(12, 2) NOT NULL DEFAULT 0.00 CHECK (official_fee >= 0),
  service_charge numeric(12, 2) NOT NULL DEFAULT 0.00 CHECK (service_charge >= 0),
  customer_total numeric(12, 2) NOT NULL DEFAULT 0.00 CHECK (customer_total >= 0),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'refunded', 'partially_refunded')),
  assigned_staff_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  rejection_reason text,
  notes text,
  completed_at timestamptz,
  deleted_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, pan_app_no)
);

CREATE INDEX IF NOT EXISTS idx_pan_apps_franchise_status ON public.pan_applications(franchise_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pan_apps_customer ON public.pan_applications(customer_id);
CREATE INDEX IF NOT EXISTS idx_pan_apps_ack ON public.pan_applications(official_ack_no) WHERE official_ack_no IS NOT NULL;

-- 4. PAN Application Documents (Private Encrypted Storage + Scheduled Auto-Purge)
CREATE TABLE IF NOT EXISTS public.pan_application_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  pan_application_id uuid NOT NULL REFERENCES public.pan_applications(id) ON DELETE CASCADE,
  checklist_code text NOT NULL,
  file_name text NOT NULL,
  storage_path text NOT NULL,
  checksum_sha256 text,
  is_verified boolean NOT NULL DEFAULT false,
  verified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  retention_delete_at timestamptz DEFAULT (now() + interval '30 days'),
  purged_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. PAN Application Status History
CREATE TABLE IF NOT EXISTS public.pan_application_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  pan_application_id uuid NOT NULL REFERENCES public.pan_applications(id) ON DELETE CASCADE,
  from_status text,
  to_status text NOT NULL,
  changed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  remarks text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. PAN Service Counters (Per Franchise)
CREATE TABLE IF NOT EXISTS public.pan_service_counters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  counter_code text NOT NULL,
  counter_name text NOT NULL,
  assigned_staff_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (franchise_id, counter_code)
);

-- 7. Atomic Daily Token Sequence Counter (Per Franchise & Date)
CREATE TABLE IF NOT EXISTS public.pan_token_counters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  token_date date NOT NULL DEFAULT CURRENT_DATE,
  prefix text NOT NULL DEFAULT 'P',
  last_sequence integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (franchise_id, token_date, prefix)
);

-- 8. PAN & Service Tokens
CREATE TABLE IF NOT EXISTS public.pan_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  token_date date NOT NULL DEFAULT CURRENT_DATE,
  sequence_no integer NOT NULL,
  token_number text NOT NULL,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  customer_mobile text,
  pan_service_type text NOT NULL DEFAULT 'New PAN',
  pan_application_id uuid REFERENCES public.pan_applications(id) ON DELETE SET NULL,
  counter_id uuid REFERENCES public.pan_service_counters(id) ON DELETE SET NULL,
  counter_code text DEFAULT 'C1',
  assigned_staff_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'Waiting' CHECK (
    status IN ('Waiting', 'Called', 'Processing', 'Completed', 'Cancelled', 'No Show', 'Skipped')
  ),
  recall_count integer NOT NULL DEFAULT 0,
  called_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (franchise_id, token_date, token_number)
);

CREATE INDEX IF NOT EXISTS idx_pan_tokens_queue ON public.pan_tokens(franchise_id, token_date, status, sequence_no);

-- 9. PAN Token History
CREATE TABLE IF NOT EXISTS public.pan_token_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  token_id uuid NOT NULL REFERENCES public.pan_tokens(id) ON DELETE CASCADE,
  action text NOT NULL,
  from_status text,
  to_status text NOT NULL,
  counter_code text,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 10. PAN Audit Logs (Append-Only)
CREATE TABLE IF NOT EXISTS public.pan_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL,
  pan_application_id uuid REFERENCES public.pan_applications(id) ON DELETE SET NULL,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 11. Atomic PostgreSQL RPC: Generate Daily Franchise-Scoped Token
CREATE OR REPLACE FUNCTION public.generate_pan_token(
  p_organization_id uuid,
  p_franchise_id uuid,
  p_customer_id uuid,
  p_customer_name text,
  p_customer_mobile text,
  p_service_type text,
  p_pan_application_id uuid DEFAULT NULL,
  p_counter_code text DEFAULT 'C1',
  p_prefix text DEFAULT 'P'
)
RETURNS public.pan_tokens
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today date := CURRENT_DATE;
  v_seq integer;
  v_token_no text;
  v_token public.pan_tokens%rowtype;
BEGIN
  INSERT INTO public.pan_token_counters (organization_id, franchise_id, token_date, prefix, last_sequence)
  VALUES (p_organization_id, p_franchise_id, v_today, p_prefix, 1)
  ON CONFLICT (franchise_id, token_date, prefix)
  DO UPDATE SET
    last_sequence = public.pan_token_counters.last_sequence + 1,
    updated_at = now()
  RETURNING last_sequence INTO v_seq;

  v_token_no := p_prefix || '-' || lpad(v_seq::text, 3, '0');

  INSERT INTO public.pan_tokens (
    organization_id, franchise_id, token_date, sequence_no, token_number,
    customer_id, customer_name, customer_mobile, pan_service_type,
    pan_application_id, counter_code, status
  )
  VALUES (
    p_organization_id, p_franchise_id, v_today, v_seq, v_token_no,
    p_customer_id, p_customer_name, p_customer_mobile, p_service_type,
    p_pan_application_id, coalesce(p_counter_code, 'C1'), 'Waiting'
  )
  RETURNING * INTO v_token;

  INSERT INTO public.pan_token_history (
    organization_id, franchise_id, token_id, action, from_status, to_status, counter_code, actor_id
  )
  VALUES (
    p_organization_id, p_franchise_id, v_token.id, 'GENERATED', NULL, 'Waiting', v_token.counter_code, auth.uid()
  );

  RETURN v_token;
END;
$$;
