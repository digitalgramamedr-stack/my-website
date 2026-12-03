# DIGITAL GRAMAM — Deployment, Backup & Disaster Recovery Guide

**Owner:** DIGITAL GRAMAM PRIVATE LIMITED

## 1. Environment Variables (Vercel / Hosting Secrets)
Never commit `.env` or `.env.local` to GitHub. Configure separately for **Staging/Sandbox** and **Production**:
- `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Public)
- `SUPABASE_SERVICE_ROLE_KEY` (Server-only — webhook & public display lookup)
- `NEXT_PUBLIC_RAZORPAY_KEY_ID` (Sandbox `rzp_test_*` for staging; `rzp_live_*` for prod)
- `RAZORPAY_KEY_SECRET` & `RAZORPAY_WEBHOOK_SECRET` (Server-only)
- `GEMINI_API_KEY` (Server-only — AI assistant)
- Optional Notification Adapters: `EMAIL_PROVIDER_API_KEY`, `SMS_PROVIDER_API_KEY`, `SMS_DLT_SENDER_ID`, `WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`
- Future Mode 2 PAN Direct API (keep `false` until written UTIITSL authorization): `PAN_DIRECT_API_ENABLED=false`

## 2. Database Migration Order (Supabase SQL Editor)
Execute migrations in exact order (`supabase/migrations/`):
1. `001_franchise_b2b_network.sql` *(baseline)*
2. `002_core_saas_rbac_organizations.sql`
3. `003_crm_and_digital_services.sql`
4. `004_pan_module_and_tokens.sql`
5. `005_payments_commissions_settlements.sql`
6. `006_accounting_staff_inventory.sql`
7. `007_notifications_support_audit.sql`
8. `008_rls_policies_and_indexes.sql`

## 3. Backup & Disaster Recovery Procedure
1. **Automated Backups:** Enable Supabase Pro daily snapshots + Point-in-Time Recovery (PITR).
2. **Logical Archive:** Run monthly encrypted `pg_dump` stored in private off-site vault and log entry in `public.backup_logs`.
3. **Restore Drill (Quarterly):** Restore latest snapshot to an isolated staging Supabase project, verify `COUNT(*)` on `franchises`, `pan_applications`, `payments`, `pan_commission_ledger`, and run `npm test` against staging.

## 4. Third-Party Open-Source Licenses
- `next`, `react`, `react-dom`, `tailwindcss`, `zod`, `vitest`, `lucide-react`, `@supabase/supabase-js`, `@supabase/ssr`: MIT License.
- `typescript`, `@google/genai`: Apache-2.0 License.
- All custom source code, migrations, UI designs, and documentation remain exclusively owned by **DIGITAL GRAMAM PRIVATE LIMITED**.
