-- ============================================================================
-- Migration 007: Notifications, Support Tickets, System Settings & Backup Logs
-- DIGITAL GRAMAM PRIVATE LIMITED
-- ============================================================================

-- 1. Notification Templates (Bilingual English & Malayalam)
CREATE TABLE IF NOT EXISTS public.notification_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_code text NOT NULL,
  channel text NOT NULL CHECK (channel IN ('in_app', 'email', 'sms', 'whatsapp')),
  title_en text NOT NULL,
  title_ml text NOT NULL,
  body_en text NOT NULL,
  body_ml text NOT NULL,
  dlt_template_id text,
  is_active boolean NOT NULL DEFAULT true,
  UNIQUE (organization_id, event_code, channel)
);

-- 2. Notifications Log & In-App Inbox
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid,
  recipient_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_contact text,
  event_code text NOT NULL,
  channel text NOT NULL DEFAULT 'in_app' CHECK (channel IN ('in_app', 'email', 'sms', 'whatsapp')),
  title text NOT NULL,
  message text NOT NULL,
  link_url text,
  status text NOT NULL DEFAULT 'sent' CHECK (status IN ('queued', 'sent', 'failed', 'read')),
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON public.notifications(recipient_user_id, read_at, created_at DESC);

-- 3. Support & Complaint Tickets
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  franchise_id uuid,
  ticket_no text NOT NULL,
  raised_by_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  ticket_source text NOT NULL DEFAULT 'franchise' CHECK (ticket_source IN ('customer', 'franchise', 'internal')),
  subject text NOT NULL,
  category text NOT NULL DEFAULT 'General',
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status text NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Assigned', 'In Progress', 'Resolved', 'Closed')),
  assigned_to uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  resolution_details text,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, ticket_no)
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON public.support_tickets(franchise_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.support_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  sender_name text,
  message text NOT NULL,
  is_internal_note boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. System Settings, Integration Settings & Backup Logs
CREATE TABLE IF NOT EXISTS public.system_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  setting_key text NOT NULL,
  setting_value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, setting_key)
);

CREATE TABLE IF NOT EXISTS public.integration_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  provider text NOT NULL,
  mode text NOT NULL DEFAULT 'sandbox' CHECK (mode IN ('sandbox', 'live', 'disabled')),
  is_enabled boolean NOT NULL DEFAULT false,
  public_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, provider)
);

CREATE TABLE IF NOT EXISTS public.backup_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE,
  backup_type text NOT NULL CHECK (backup_type IN ('automated_daily', 'manual_snapshot', 'storage_archive', 'restore_drill')),
  status text NOT NULL CHECK (status IN ('started', 'completed', 'failed', 'verified')),
  storage_location text,
  size_mb numeric(10, 2),
  initiated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
