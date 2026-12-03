# DIGITAL GRAMAM — 12-Phase Implementation Roadmap, External Dependencies & Estimates

**Company:** DIGITAL GRAMAM PRIVATE LIMITED  
**Execution Rule:** Each phase must pass automated tests, RBAC/isolation checks, and `next build` verification before moving to the next phase. Zero existing working features will be broken.

---

## 1. Phase-by-Phase Implementation Plan

### PHASE 1: Project Foundation, Architecture, Auth, Database, RBAC & Multi-Tenant Security
- **Deliverables:**
  - Migration `002_core_saas_rbac_organizations.sql` (Organizations, 8 Roles, Permissions, Role-Permissions, Users, Franchises, Franchise Documents/Settings + compatibility bridge with existing `centers`/`profiles`).
  - Migration `008_rls_policies_and_indexes.sql` (foundation RLS helper functions `current_org_id()`, `current_franchise_id()`, `has_role()`).
  - Server-side Auth & Authorization core (`src/server/auth/session.ts`, `authorize.ts`, `rate-limit.ts`), Zod validator utilities, standardized `/api/v1/*` envelope.
  - Bilingual `LanguageProvider` (`en` / `ml`) and reusable UI primitives (`src/components/ui/*`).
  - Admin 2FA (Supabase TOTP MFA) enrollment UI + Login activity logging.
- **Verification Gate:** Unit tests for 8-role RBAC matrix, API authorization tests, cross-tenant RLS isolation tests.

### PHASE 2: Head Office Dashboard, Multi-Franchise Management & Franchise Dashboard
- **Deliverables:**
  - Full Franchise Management APIs & UI (`/dashboard/hq/franchises`): registration approval, unique code, profile, owner details, agreement/document upload (private bucket), activation/suspension, renewal/expiry tracking, franchise-wise service & pricing overrides.
  - Enhanced Head Office Dashboard (`/dashboard/hq`) with date filters (`Today`, `Yesterday`, `This Week`, `This Month`, `Last Month`, `Custom`) and KPI cards + interactive revenue/franchise/service charts.
  - Enhanced Franchise Dashboard (`/dashboard/center`) with full operational KPIs and quick-action bar (`Add Customer`, `Generate Token`, `New PAN`, `New Service`, `Collect Payment`, `Print Receipt`, `Add Expense`).
- **Verification Gate:** Franchise onboarding lifecycle test, renewal alert check, cross-franchise isolation verification.

### PHASE 3: Customer CRM, Digital Services & 10-Stage Application Workflow
- **Deliverables:**
  - Migration `003_crm_and_digital_services.sql` (`customers`, `customer_addresses`, `customer_consents`, `customer_notes`, `service_categories`, `services`, `service_pricing`, `service_applications`, `application_documents`, `application_status_history`).
  - CRM module with auto `customer_code`, search, full application/payment history, consent records, document checklist.
  - Master Service Catalog (including Printing & Digital Center services: B&W/Color print, photocopy, scan, photo, lamination, ID cards, online form assistance) + franchise-wise pricing overrides.
  - 10-stage Application Workflow (`New` → `Completed`/`Cancelled`) with private signed-URL document uploads & status timeline.
- **Verification Gate:** CRM isolation tests, 10-status state transition tests, signed URL expiry tests.

### PHASE 4: UTI PAN Card Service Module & Authorized PSA Workflow
- **Deliverables:**
  - Migration `004_pan_module_and_tokens.sql` (PAN tables: `pan_fee_settings`, `pan_applications`, `pan_application_documents`, `pan_application_status_history`, `pan_integration_settings`, `pan_audit_logs`).
  - Configurable Form Rules Admin UI (Form 93, 94, 95, 96, CR-01, CR-02 + e-PAN).
  - Guided 16-Step PAN Intake Wizard (`/dashboard/center/pan/new`) with dynamic checklist, private encrypted upload, mandatory customer consent capture, official UTIITSL PSA link, and official acknowledgement recording.
  - HQ & Franchise PAN Dashboards + `IPanSubmissionAdapter` (Mode 1 PSA active; Mode 2 Direct API stubbed & hard-disabled pending written authorization).
- **Verification Gate:** PAN workflow state-machine tests (blocking `Submitted` without consent & acknowledgement), document retention scheduling tests, zero password storage audit.

### PHASE 5: PAN Token Management & Live TV Queue Display
- **Deliverables:**
  - Atomic daily per-franchise token generator RPC (`generate_pan_token`) + Counter Management (`/dashboard/center/tokens`).
  - Staff Queue Console (`Generate`, `Call Next`, `Recall`, `Skip`, `Start Processing`, `Complete`, `Cancel`, `No Show`).
  - Printable Thermal/A4 Token Slip component with logo, franchise name, token number, customer name, service type, counter, timestamp, and wait estimate.
  - Dedicated Full-Screen TV Live Display (`/display/[franchiseCode]`) powered by Supabase Realtime + optional audio chime + strict public PII redaction.
- **Verification Gate:** Concurrency tests on daily token sequence generation across two franchises, privacy audit confirming zero PII in `/api/v1/pan/tokens/display/[code]`.

### PHASE 6: Payment Gateway, Receipts, Commission Engine & Settlement Management
- **Deliverables:**
  - Migration `005_payments_commissions_settlements.sql`.
  - Razorpay Sandbox/Live Adapter (`create-order`, server `verify`, HMAC-verified `webhook`) + UPI/QR + Authorized Cash collection + Separate `pan_payments` official fee recording.
  - Automatic Receipt & Invoice generator (separating Official Fee vs. Service Charge).
  - Automated Commission Rules Engine (`fixed`, `percentage`, `hybrid`, service-wise, franchise-wise, staff incentive, promotional, effective dates) + idempotent `pan_commission_ledger` + automatic refund commission reversals.
  - Settlement Management module supporting all 3 HO-configurable models (`central_collection`, `automatic_split`, `franchise_collection`).
- **Verification Gate:** Razorpay sandbox payment & webhook tests, duplicate-payment & duplicate-commission prevention tests, full & partial refund reversal unit tests, settlement math tests.

### PHASE 7: Accounting, Cash/Bank Book & Financial Reports
- **Deliverables:**
  - Migration `006_accounting_staff_inventory.sql` (Accounting tables).
  - Immutable `income_entries`, `expense_entries`, `expense_categories`, `financial_audit_logs`.
  - Cash Book, Bank Book, Daily/Monthly Collection Report, P&L Report (strictly excluding official pass-through fees), Outstanding Payment Report, Franchise Settlement Report.
  - Downloadable CSV, Excel (`.xlsx`), and printable PDF financial statements.
- **Verification Gate:** Double-entry/reconciliation accuracy tests, immutability check (confirming unauthorized edits/deletes are blocked), `franchise_staff` denial test.

### PHASE 8: Staff Management, Attendance & Notification System
- **Deliverables:**
  - Staff roster with Staff IDs, role links, salary metadata (restricted access), daily Check-in/Check-out attendance, Leave requests/approvals, performance & activity logs.
  - Migration `007_notifications_support_audit.sql` (Notifications).
  - Event-driven Notification Dispatcher (In-App + pluggable Email, SMS, Official WhatsApp Business API adapters) for token, payment, document, application, PAN, renewal, and settlement events.
- **Verification Gate:** Franchise staff isolation tests, attendance uniqueness tests, notification template rendering tests (English & Malayalam).

### PHASE 9: Inventory, Products & E-Commerce Distribution
- **Deliverables:**
  - Product Catalog (SKU, barcode, category, images, purchase/selling price, stock qty, min-stock alert, supplier), Stock Movements ledger.
  - Customer & Franchise B2B Order Management, delivery/courier tracking, invoicing, return & refund handling.
- **Verification Gate:** Atomic stock deduction tests, low-stock alert tests, B2B/B2C order lifecycle tests.

### PHASE 10: Customer Portal, Public Website & Support Ticketing
- **Deliverables:**
  - Secure Customer Portal (`/portal/*`) + `/customer-login` (view own applications, PAN status, live token, download receipts, notifications, raise tickets).
  - Support & Complaint Management Desk (`Open`, `Assigned`, `In Progress`, `Resolved`, `Closed`, priority, internal notes, history).
  - Complete Public Website pages: `/about`, `/services`, `/contact`, `/privacy-policy`, `/terms`, `/refund-policy` (preserving existing `/`, `/franchise`, `/branches`).
- **Verification Gate:** Customer cross-account isolation tests (Customer A cannot read Customer B's receipts or PAN status), responsive mobile/tablet checks.

### PHASE 11: Advanced Analytics, Comprehensive Testing, Security Audit & Optimization
- **Deliverables:**
  - Full HO & Franchise Reports suite with search, sorting, pagination, and CSV/Excel/PDF exports.
  - Complete automated test suite (`vitest` / `playwright`): unit, API, auth, RBAC, franchise isolation, sandbox payment, commission math, PAN workflow, token sequence, refund, responsive UI, security tests.
  - Full Security Audit report & query performance tuning (`EXPLAIN ANALYZE` on high-volume indexes).
- **Verification Gate:** 100% passing test suite, zero critical/high security findings, zero TypeScript/build errors.

### PHASE 12: Production Deployment, Backup/DR Verification, Documentation & Mobile Readiness
- **Deliverables:**
  - Separate Production & Staging environments (Supabase + Vercel + Razorpay Live/Sandbox).
  - Tested Backup & Disaster Recovery runbook (`docs/BACKUP_DISASTER_RECOVERY.md`).
  - Complete operational manuals (`ADMIN_MANUAL.md`, `FRANCHISE_MANUAL.md`, `STAFF_MANUAL.md`, `API_REFERENCE.md`, `DEPLOYMENT_GUIDE.md`, `THIRD_PARTY_LICENSES.md`).
  - OpenAPI 3.1 specification for `/api/v1/*` ready for future Android/iOS mobile apps.
- **Verification Gate:** Staging restore drill passed, production smoke tests passed, full ownership & documentation handover to DIGITAL GRAMAM PRIVATE LIMITED.

---

## 2. External Services, Authorizations & Credentials Required

*All credentials must be stored strictly in Vercel/Hosting Environment Variables and `.env.local` (never committed to GitHub).*

| Service / Integration | Purpose | External Authorization Needed? | Required Env Variables |
| :--- | :--- | :--- | :--- |
| **Supabase (PostgreSQL, Auth, RLS, Storage, Realtime)** | Primary database, auth, MFA, private file vault, live TV queue | Already active (recommend Pro tier for PITR backups in Prod) | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` |
| **Vercel (or Cloud Host)** | Production & Preview hosting, HTTPS, Cron jobs | Already active | Connected to DIGITAL GRAMAM GitHub repo |
| **Razorpay (or Approved PG)** | Customer online UPI/QR/Card payments & refunds | Yes — Business KYC + Sandbox & Live Keys + Webhook Secret | `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` |
| **UTIITSL PSA (Mode 1)** | Authorized PAN Distributor / PSA submission | Yes — Existing authorized PSA login used externally by operators (**never stored in our app**) | Configured portal URL only (no secrets stored) |
| **UTIITSL Direct API (Mode 2 — Future)** | Direct API PAN submission & official fee settlement | **Strict Gate:** Requires written UTIITSL contract + official API docs + credentials | Disabled (`PAN_DIRECT_API_ENABLED=false`) until authorized |
| **Email Provider (Resend / Postmark / AWS SES)** | Receipts, OTP/alerts, franchise renewal & settlement emails | Yes — Domain SPF/DKIM verification | `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM_ADDRESS` |
| **SMS Provider (MSG91 / Fast2SMS — DLT Registered)** | Token & application status SMS in India | Yes — TRAI DLT Entity & Template registration | `SMS_PROVIDER_API_KEY`, `SMS_DLT_SENDER_ID` |
| **WhatsApp Business Cloud API (Meta / Official BSP)** | Automated customer status & receipt notifications | Yes — Meta Business verification & approved templates | `WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` |
| **Upstash Redis (Recommended for Prod)** | Distributed API rate limiting across Vercel serverless instances | Optional in Dev; Recommended in Prod | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` |
| **Google Gemini API** | Existing 3D AI Assistant Chatbot (`/api/chat`) | Already active | `GEMINI_API_KEY` |

---

## 3. Estimated Complexity & Minimal Dependency Additions

### Complexity Assessment
- **Overall Scope:** Enterprise Multi-Tenant SaaS (12 phases, ~45 normalized tables, ~16 REST API domains, 8 RBAC roles, 5 role-specific workspaces, bilingual EN/ML).
- **Highest Technical Risk / Criticality Areas:**
  1. **Multi-Tenant & Franchise RLS Isolation** (Phase 1) — zero margin for error.
  2. **Payment Verification, Idempotency & Commission/Refund Ledger Math** (Phase 6) — requires ACID PostgreSQL transactions and exhaustive unit/sandbox tests.
  3. **PAN Privacy, Consent & Retention Vault** (Phase 4) — regulatory compliance critical.
  4. **Concurrent Daily Token Sequencing & Privacy-Safe Live TV Display** (Phase 5).

### Minimal, Stable Dependencies to Add (Only When Needed in Relevant Phases)
- `zod` — Strict runtime schema validation for all `/api/v1/*` inputs (Phase 1).
- `recharts` — Lightweight, responsive React charts for HO & Franchise analytics (Phase 2).
- `razorpay` — Official Razorpay Node SDK for server-side order creation & HMAC verification (Phase 6).
- `exceljs` or `xlsx` + `@react-pdf/renderer` (or server print-PDF templates) — Excel & PDF financial/receipt exports (Phase 7).
- `vitest` + `@testing-library/react` — Fast TypeScript unit, RBAC, commission-math, and API integration testing (Phase 1 & 11).

---

## 4. Ownership & Intellectual Property
All custom-developed source code, PostgreSQL migrations, documentation, UI designs, and configurations belong exclusively to **DIGITAL GRAMAM PRIVATE LIMITED** in its controlled GitHub repository, with all open-source third-party packages documented under their respective MIT/Apache/ISC licenses.
