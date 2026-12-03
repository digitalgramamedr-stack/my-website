-- ============================================================================
-- Migration 002: Core Multi-Tenant Organizations, 8-Role RBAC & Franchises
-- DIGITAL GRAMAM PRIVATE LIMITED — Additive & Backward-Compatible Schema
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Organizations (Top-Level SaaS Tenant)
CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  legal_name text NOT NULL DEFAULT 'DIGITAL GRAMAM PRIVATE LIMITED',
  slug text NOT NULL UNIQUE,
  domain text,
  gstin text,
  cin text,
  logo_url text DEFAULT '/assets/dg-logo.png',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.organizations (name, legal_name, slug, domain)
VALUES ('Digital Gramam CSC', 'DIGITAL GRAMAM PRIVATE LIMITED', 'digital-gramam', 'digitalgramam.in')
ON CONFLICT (slug) DO NOTHING;

-- 2. Roles (8 Configurable SaaS Roles)
CREATE TABLE IF NOT EXISTS public.roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  code text NOT NULL CHECK (
    code IN (
      'super_admin',
      'ho_admin',
      'ho_staff',
      'franchise_owner',
      'franchise_manager',
      'franchise_staff',
      'accountant',
      'customer'
    )
  ),
  name text NOT NULL,
  description text,
  is_system boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, code)
);

-- 3. Granular Permissions
CREATE TABLE IF NOT EXISTS public.permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  module text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.role_permissions (
  role_id uuid NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_id uuid NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (role_id, permission_id)
);

-- 4. Franchises (Extends/Bridges existing centers table cleanly)
CREATE TABLE IF NOT EXISTS public.franchises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_code text NOT NULL,
  franchise_name text NOT NULL,
  owner_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  owner_name text,
  email text,
  phone text NOT NULL DEFAULT '',
  whatsapp text,
  address text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  district text NOT NULL DEFAULT 'Thrissur',
  state text NOT NULL DEFAULT 'Kerala',
  pincode text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('pending', 'active', 'suspended', 'expired', 'terminated')),
  agreement_signed_at date,
  renewal_date date,
  expiry_date date,
  wallet_balance numeric(12, 2) NOT NULL DEFAULT 0.00 CHECK (wallet_balance >= 0),
  is_active boolean NOT NULL DEFAULT true,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, franchise_code)
);

CREATE INDEX IF NOT EXISTS idx_franchises_org_status ON public.franchises(organization_id, status);
CREATE INDEX IF NOT EXISTS idx_franchises_district ON public.franchises(district);
CREATE INDEX IF NOT EXISTS idx_franchises_owner ON public.franchises(owner_user_id);

-- 5. Franchise Documents (Agreements, KYC, Shop Proofs — Private Storage Paths)
CREATE TABLE IF NOT EXISTS public.franchise_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL REFERENCES public.franchises(id) ON DELETE CASCADE,
  doc_type text NOT NULL CHECK (doc_type IN ('agreement', 'kyc', 'shop_proof', 'pan_auth', 'other')),
  file_name text NOT NULL,
  storage_path text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
  verified_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_franchise_docs_franchise ON public.franchise_documents(franchise_id);

-- 6. Franchise Settings (Settlement Model, Cash Rules, Modules, Token Prefix)
CREATE TABLE IF NOT EXISTS public.franchise_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid NOT NULL UNIQUE REFERENCES public.franchises(id) ON DELETE CASCADE,
  settlement_model text NOT NULL DEFAULT 'central_collection' CHECK (
    settlement_model IN ('central_collection', 'automatic_split', 'franchise_collection')
  ),
  allow_cash_collection boolean NOT NULL DEFAULT true,
  token_prefix text NOT NULL DEFAULT 'P',
  receipt_footer_en text DEFAULT 'Thank you for choosing DIGITAL GRAMAM CSC.',
  receipt_footer_ml text DEFAULT 'ഡിജിറ്റൽ ഗ്രാമം CSC തിരഞ്ഞെടുത്തതിന് നന്ദി.',
  enabled_modules jsonb NOT NULL DEFAULT '{"pan":true,"tokens":true,"online_services":true,"printing":true,"inventory":true}'::jsonb,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 7. Users & User Roles Mapping (Extends existing auth.users / profiles)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid REFERENCES public.franchises(id) ON DELETE CASCADE,
  assigned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role_id, franchise_id)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_franchise ON public.user_roles(franchise_id);

-- Extend existing profiles table safely with language, MFA flag, and organization_id
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'profiles') THEN
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL;
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS preferred_language text NOT NULL DEFAULT 'ml';
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS mfa_enabled boolean NOT NULL DEFAULT false;
    ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_login_at timestamptz;
  END IF;
END $$;

-- Seed Default Roles & Permissions for Digital Gramam Organization
DO $$
DECLARE
  v_org_id uuid;
BEGIN
  SELECT id INTO v_org_id FROM public.organizations WHERE slug = 'digital-gramam' LIMIT 1;
  IF v_org_id IS NOT NULL THEN
    INSERT INTO public.roles (organization_id, code, name, description) VALUES
      (v_org_id, 'super_admin', 'Super Admin', 'Full platform control and security administration'),
      (v_org_id, 'ho_admin', 'Head Office Admin', 'Head office operations, approvals, pricing and settlements'),
      (v_org_id, 'ho_staff', 'Head Office Staff', 'Head office operations and support staff'),
      (v_org_id, 'franchise_owner', 'Franchise Owner', 'Full control over own franchise center'),
      (v_org_id, 'franchise_manager', 'Franchise Manager', 'Operational supervision of own franchise center'),
      (v_org_id, 'franchise_staff', 'Franchise Staff', 'Front-desk customer, token and service operator'),
      (v_org_id, 'accountant', 'Accountant', 'Financial reconciliation, commissions and settlements'),
      (v_org_id, 'customer', 'Customer', 'Self-service customer portal access to own records')
    ON CONFLICT (organization_id, code) DO NOTHING;
  END IF;
END $$;

INSERT INTO public.permissions (code, module, description) VALUES
  ('platform.settings', 'system', 'Configure global platform settings and integrations'),
  ('rbac.manage', 'system', 'Manage user roles and permissions'),
  ('audit.view', 'system', 'View security and system audit logs'),
  ('franchises.manage', 'franchises', 'Create, approve, suspend, renew franchises'),
  ('franchises.view', 'franchises', 'View franchise profiles'),
  ('services.manage', 'services', 'Configure master services, pricing and commissions'),
  ('services.view', 'services', 'View active services'),
  ('customers.manage', 'crm', 'Create and update customer records and consents'),
  ('customers.view', 'crm', 'View customer records'),
  ('applications.manage', 'applications', 'Create and update digital service applications'),
  ('pan.manage', 'pan', 'Create, process and track PAN applications'),
  ('pan.configure', 'pan', 'Configure PAN form rules, fees and integration settings'),
  ('tokens.manage', 'tokens', 'Generate, call, skip and complete queue tokens'),
  ('payments.collect', 'payments', 'Collect customer payments and generate receipts'),
  ('payments.refund', 'payments', 'Approve and process full or partial refunds'),
  ('commissions.configure', 'commissions', 'Configure commission rules'),
  ('commissions.view', 'commissions', 'View commission ledger'),
  ('settlements.request', 'settlements', 'Request franchise settlement'),
  ('settlements.approve', 'settlements', 'Approve and mark settlements paid'),
  ('accounting.manage', 'accounting', 'View and record income, expense, cash/bank book and P&L'),
  ('staff.manage', 'staff', 'Manage staff roster, salary, attendance and leaves'),
  ('staff.attendance', 'staff', 'Check-in/check-out and view attendance'),
  ('inventory.manage', 'inventory', 'Manage products, stock movements and orders'),
  ('support.manage', 'support', 'Manage support tickets'),
  ('reports.view', 'reports', 'View and export analytics reports'),
  ('portal.self', 'portal', 'Access own customer applications, receipts and tickets')
ON CONFLICT (code) DO NOTHING;
