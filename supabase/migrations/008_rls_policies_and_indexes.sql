-- ============================================================================
-- Migration 008: Strict Multi-Tenant & Franchise Isolation RLS Policies
-- DIGITAL GRAMAM PRIVATE LIMITED
-- ============================================================================

-- Helper functions (SECURITY DEFINER avoids infinite RLS recursion)
CREATE OR REPLACE FUNCTION public.current_saas_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT
      CASE role
        WHEN 'admin' THEN 'super_admin'
        WHEN 'partner' THEN 'franchise_owner'
        WHEN 'center_staff' THEN 'franchise_staff'
        ELSE role
      END
     FROM public.profiles
     WHERE id = auth.uid()),
    'customer'
  );
$$;

CREATE OR REPLACE FUNCTION public.current_franchise_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT center_id FROM public.profiles WHERE id = auth.uid()),
    (SELECT id FROM public.franchises WHERE owner_user_id = auth.uid() LIMIT 1)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_ho_privileged()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.current_saas_role() IN ('super_admin', 'ho_admin', 'ho_staff', 'accountant');
$$;

-- Enable RLS across all new multi-tenant tables
DO $$
DECLARE
  t text;
  tables text[] := ARRAY[
    'organizations', 'roles', 'permissions', 'role_permissions', 'user_roles',
    'franchises', 'franchise_documents', 'franchise_settings',
    'customer_addresses', 'customer_consents', 'customer_notes',
    'service_categories', 'service_pricing', 'application_documents', 'application_status_history',
    'pan_fee_settings', 'pan_integration_settings', 'pan_applications', 'pan_application_documents',
    'pan_application_status_history', 'pan_service_counters', 'pan_token_counters',
    'pan_tokens', 'pan_token_history', 'pan_audit_logs',
    'payments', 'payment_transactions', 'payment_gateway_events', 'pan_payments',
    'pan_payment_transactions', 'invoices', 'receipts', 'pan_refunds',
    'pan_commission_rules', 'pan_commission_ledger', 'settlement_records',
    'expense_categories', 'income_entries', 'expense_entries', 'financial_audit_logs',
    'staff', 'staff_attendance', 'staff_leaves', 'staff_activity_logs',
    'product_categories', 'suppliers', 'products', 'stock_movements', 'orders', 'order_items', 'deliveries',
    'notification_templates', 'notifications', 'support_tickets', 'support_messages',
    'system_settings', 'integration_settings', 'backup_logs'
  ];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
  END LOOP;
END $$;

-- Read-only catalog / configuration access for authenticated users
DROP POLICY IF EXISTS "auth_read_pan_fee_settings" ON public.pan_fee_settings;
CREATE POLICY "auth_read_pan_fee_settings" ON public.pan_fee_settings
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "ho_manage_pan_fee_settings" ON public.pan_fee_settings;
CREATE POLICY "ho_manage_pan_fee_settings" ON public.pan_fee_settings
  FOR ALL TO authenticated
  USING (public.current_saas_role() IN ('super_admin', 'ho_admin'))
  WITH CHECK (public.current_saas_role() IN ('super_admin', 'ho_admin'));

DROP POLICY IF EXISTS "auth_read_service_categories" ON public.service_categories;
CREATE POLICY "auth_read_service_categories" ON public.service_categories
  FOR SELECT TO authenticated USING (true);

-- Strict Franchise Isolation: PAN Applications
DROP POLICY IF EXISTS "franchise_iso_pan_apps" ON public.pan_applications;
CREATE POLICY "franchise_iso_pan_apps" ON public.pan_applications
  FOR ALL TO authenticated
  USING (
    public.is_ho_privileged()
    OR franchise_id = public.current_franchise_id()
    OR customer_id IN (SELECT id FROM public.customers WHERE auth_user_id = auth.uid())
  )
  WITH CHECK (
    public.current_saas_role() IN ('super_admin', 'ho_admin', 'ho_staff')
    OR franchise_id = public.current_franchise_id()
  );

-- Strict Franchise Isolation: PAN Tokens
DROP POLICY IF EXISTS "franchise_iso_pan_tokens" ON public.pan_tokens;
CREATE POLICY "franchise_iso_pan_tokens" ON public.pan_tokens
  FOR ALL TO authenticated
  USING (
    public.is_ho_privileged()
    OR franchise_id = public.current_franchise_id()
    OR customer_id IN (SELECT id FROM public.customers WHERE auth_user_id = auth.uid())
  )
  WITH CHECK (
    public.current_saas_role() IN ('super_admin', 'ho_admin', 'ho_staff')
    OR franchise_id = public.current_franchise_id()
  );

-- Strict Franchise Isolation: Payments & Receipts (Customer sees own only)
DROP POLICY IF EXISTS "franchise_iso_payments" ON public.payments;
CREATE POLICY "franchise_iso_payments" ON public.payments
  FOR ALL TO authenticated
  USING (
    public.is_ho_privileged()
    OR franchise_id = public.current_franchise_id()
    OR customer_id IN (SELECT id FROM public.customers WHERE auth_user_id = auth.uid())
  )
  WITH CHECK (
    public.current_saas_role() IN ('super_admin', 'ho_admin', 'accountant')
    OR franchise_id = public.current_franchise_id()
  );

DROP POLICY IF EXISTS "franchise_iso_receipts" ON public.receipts;
CREATE POLICY "franchise_iso_receipts" ON public.receipts
  FOR SELECT TO authenticated
  USING (
    public.is_ho_privileged()
    OR franchise_id = public.current_franchise_id()
    OR customer_id IN (SELECT id FROM public.customers WHERE auth_user_id = auth.uid())
  );

-- Strict Financial Isolation: Commission Ledger & Settlements (NO franchise_staff / customer)
DROP POLICY IF EXISTS "finance_iso_commissions" ON public.pan_commission_ledger;
CREATE POLICY "finance_iso_commissions" ON public.pan_commission_ledger
  FOR SELECT TO authenticated
  USING (
    public.current_saas_role() IN ('super_admin', 'ho_admin', 'accountant')
    OR (public.current_saas_role() = 'franchise_owner' AND franchise_id = public.current_franchise_id())
  );

DROP POLICY IF EXISTS "finance_iso_settlements" ON public.settlement_records;
CREATE POLICY "finance_iso_settlements" ON public.settlement_records
  FOR ALL TO authenticated
  USING (
    public.current_saas_role() IN ('super_admin', 'ho_admin', 'accountant')
    OR (public.current_saas_role() = 'franchise_owner' AND franchise_id = public.current_franchise_id())
  )
  WITH CHECK (
    public.current_saas_role() IN ('super_admin', 'ho_admin', 'accountant')
    OR (public.current_saas_role() = 'franchise_owner' AND franchise_id = public.current_franchise_id())
  );

-- Staff & Attendance Isolation (Franchise Owner manages own staff only)
DROP POLICY IF EXISTS "franchise_iso_staff" ON public.staff;
CREATE POLICY "franchise_iso_staff" ON public.staff
  FOR ALL TO authenticated
  USING (
    public.current_saas_role() IN ('super_admin', 'ho_admin', 'ho_staff', 'accountant')
    OR franchise_id = public.current_franchise_id()
  )
  WITH CHECK (
    public.current_saas_role() IN ('super_admin', 'ho_admin')
    OR (public.current_saas_role() IN ('franchise_owner', 'franchise_manager') AND franchise_id = public.current_franchise_id())
  );

DROP POLICY IF EXISTS "franchise_iso_attendance" ON public.staff_attendance;
CREATE POLICY "franchise_iso_attendance" ON public.staff_attendance
  FOR ALL TO authenticated
  USING (
    public.is_ho_privileged()
    OR franchise_id = public.current_franchise_id()
  )
  WITH CHECK (
    public.is_ho_privileged()
    OR franchise_id = public.current_franchise_id()
  );

-- Support Tickets & Notifications (Strict self/franchise scoping)
DROP POLICY IF EXISTS "scoped_support_tickets" ON public.support_tickets;
CREATE POLICY "scoped_support_tickets" ON public.support_tickets
  FOR ALL TO authenticated
  USING (
    public.is_ho_privileged()
    OR franchise_id = public.current_franchise_id()
    OR raised_by_user_id = auth.uid()
  )
  WITH CHECK (
    public.is_ho_privileged()
    OR franchise_id = public.current_franchise_id()
    OR raised_by_user_id = auth.uid()
  );

DROP POLICY IF EXISTS "own_notifications" ON public.notifications;
CREATE POLICY "own_notifications" ON public.notifications
  FOR ALL TO authenticated
  USING (recipient_user_id = auth.uid() OR public.current_saas_role() IN ('super_admin', 'ho_admin'))
  WITH CHECK (recipient_user_id = auth.uid() OR public.is_ho_privileged());

-- Inventory & Products
DROP POLICY IF EXISTS "auth_products_access" ON public.products;
CREATE POLICY "auth_products_access" ON public.products
  FOR ALL TO authenticated
  USING (
    public.is_ho_privileged()
    OR franchise_id IS NULL
    OR franchise_id = public.current_franchise_id()
  )
  WITH CHECK (
    public.current_saas_role() IN ('super_admin', 'ho_admin', 'ho_staff')
    OR (public.current_saas_role() IN ('franchise_owner', 'franchise_manager') AND franchise_id = public.current_franchise_id())
  );

DROP POLICY IF EXISTS "scoped_orders" ON public.orders;
CREATE POLICY "scoped_orders" ON public.orders
  FOR ALL TO authenticated
  USING (
    public.is_ho_privileged()
    OR franchise_id = public.current_franchise_id()
    OR customer_id IN (SELECT id FROM public.customers WHERE auth_user_id = auth.uid())
  )
  WITH CHECK (
    public.is_ho_privileged()
    OR franchise_id = public.current_franchise_id()
  );
