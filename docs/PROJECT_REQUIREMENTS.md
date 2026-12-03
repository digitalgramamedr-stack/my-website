# DIGITAL GRAMAM — Project Requirements Specification (PRS)

**Company:** DIGITAL GRAMAM PRIVATE LIMITED  
**Platform:** Complete Multi-Tenant Franchise Management, Digital Services, UTI PAN Services, Token Queue, Payment, Commission, Accounting, Inventory & Business Management SaaS Platform  
**Status:** Architecture & Planning Phase (Awaiting Review & Approval)  
**Baseline Codebase Inspected:** `c:\Users\MIDHUNLAL-VB\Downloads\web` (Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v3, Supabase PostgreSQL/Auth/RLS)

---

## 1. Executive Summary & Business Vision

**DIGITAL GRAMAM** is designed as an enterprise-grade, multi-tenant SaaS operating system for **DIGITAL GRAMAM PRIVATE LIMITED** and future franchise networks across India (starting with Kerala CSC / digital service centers).

The platform unifies:
- **Head Office Command & Governance:** Multi-franchise onboarding, approval, renewal/expiry control, master service catalog, configurable commission/settlement rules, financial reconciliation, audit trail, and network analytics.
- **Independent Franchise Operations:** Tenant-isolated center workspace with customer CRM, digital services desk, official online service portal directory (32+ Kerala & Central Govt portals), UTI PAN Card application workbench, daily token & TV queue display, UPI/Gateway payments, wallet & expense accounting, staff attendance, and B2B wholesale print/inventory ordering.
- **Customer Self-Service Portal:** Secure customer login to track service & PAN applications, view live token numbers, download verified payment receipts, receive notifications, and raise support tickets.
- **Commercial Multi-Tenant SaaS Readiness:** Strict organization (`tenant_id`) + franchise (`franchise_id` / `center_id`) isolation so DIGITAL GRAMAM can later license the same platform to external franchise brands without schema rewrites.

---

## 2. Existing Codebase Audit (Baseline Inventory)

A full inspection of the current repository confirms the following existing capabilities that **must be preserved and evolved modularly** (never deleted unnecessarily):

| Layer | Existing Assets | Gap vs. Target Specification |
| :--- | :--- | :--- |
| **Public Website** | `/`, `/franchise`, `/branches`, `/login`, 3D AI Chatbot (`/api/chat`), Branch Locator, Franchise Application Form | Add `/about`, `/services`, `/contact`, `/privacy-policy`, `/terms`, `/refund-policy`, Customer Login flow |
| **Authentication & RBAC** | Supabase Auth (`@supabase/ssr`), `src/middleware.ts`, `src/lib/saas/rbac.ts` (5 roles: `super_admin`, `ho_staff`, `franchise_owner`, `center_staff`, `accountant`) | Expand to **8 roles** (`super_admin`, `ho_admin`, `ho_staff`, `franchise_owner`, `franchise_manager`, `franchise_staff`, `accountant`, `customer`) + granular `permissions` & `role_permissions` tables + server-side API guards |
| **Head Office Modules** | `/dashboard/hq`, `/dashboard/hq/centers`, `/dashboard/hq/franchise-applications`, `/dashboard/hq/services`, `/dashboard/hq/users`, `/dashboard/hq/wallet-approvals`, `/dashboard/hq/audit-logs`, `/admin/franchise` | Add date-range analytics charts, franchise-wise pricing/service overrides, commission rules engine, settlement management, PAN HQ oversight, inventory/e-commerce HQ, support desk |
| **Franchise Modules** | `/dashboard/center`, `/dashboard/center/online-services` (32 portals), `/dashboard/center/wallet`, `/dashboard/center/customers`, `/dashboard/center/applications`, `/dashboard/center/staff`, `/partner/*` | Add full **UTI PAN Card Module (Forms 93–96, CR-01/CR-02)**, **PAN Token & Live TV Queue Display**, **10-stage application workflow**, **Payment Gateway & Receipts**, **Staff Attendance/Leave/Salary**, **Commission & Settlement views**, **Inventory/Orders** |
| **Accounting & Finance** | `/dashboard/accounts` (basic P&L, CSV export, `account_entries`) | Separate **Customer Collections vs. Official Govt/UTIITSL Fees**, immutable financial ledger, cash book, bank book, refunds, commission ledger, settlement records, Excel/PDF exports |
| **Backend APIs** | Only `/api/chat` exists; most CRUD currently runs via client-side Supabase queries | Build structured, server-validated REST APIs under `/api/v1/*` for all domains (also serving future Android/iOS apps) |
| **Database Migrations** | `001_franchise_b2b_network.sql` (legacy `branches`, `b2b_orders`, `wallet_transactions`) + live SaaS tables (`tenants`, `centers`, `profiles`, `service_applications`, `account_entries`, `audit_logs`) | Introduce additive, versioned SQL migrations (`002_*` onward) bridging existing `centers`/`profiles` tables cleanly into the full normalized schema with strict RLS |
| **Testing & Docs** | Manual type-check & `next build` | Add unit, integration, RBAC, tenant-isolation, commission-math, token-sequence, and sandbox payment test suites |

---

## 3. Role-Based Access Control (8 Roles)

| # | Role Key | Display Name | Scope | Core Responsibilities |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `super_admin` | Super Admin | Platform / Org-wide | Full platform control, global settings, financial rules, integrations, 2FA policy, audit logs, all reports |
| 2 | `ho_admin` | Head Office Admin | Organization-wide | Franchise approvals/suspensions, service & price governance, commission & settlement rules, PAN oversight, staff/customer management |
| 3 | `ho_staff` | Head Office Staff | Organization (delegated) | Process franchise onboarding, review documents, B2B order fulfillment, support tickets, operational reports |
| 4 | `franchise_owner` | Franchise Owner | Single Franchise (`franchise_id`) | Full control of own franchise: staff, customers, services, PAN, tokens, payments, expenses, commissions, settlements, franchise reports |
| 5 | `franchise_manager` | Franchise Manager | Single Franchise (`franchise_id`) | Day-to-day branch supervision: applications, PAN workflow, token counters, staff attendance, customer support, daily collections |
| 6 | `franchise_staff` | Franchise Staff | Single Franchise (`franchise_id`) | Customer intake, token generation/calling, service & PAN form submission, authorized payment collection (restricted from financial P&L/settings) |
| 7 | `accountant` | Accountant | Org-wide (or scoped) | Income/expense ledger, payment reconciliation, gateway fee tracking, commission verification, franchise settlements, P&L & tax-ready reports |
| 8 | `customer` | Customer | Own Records (`customer_user_id`) | Track own service & PAN applications, view live token status, download receipts, manage consent, submit support tickets |

*Backward compatibility:* Existing legacy role values (`admin` → `super_admin`, `partner` → `franchise_owner`, `center_staff` → `franchise_staff`) will be mapped cleanly via database migration and `normalizeRole()`.

---

## 4. Functional Module Requirements Summary

### 4.1 Multi-Franchise Management
- Franchise application & approval pipeline, unique `franchise_id` (UUID) and `franchise_code` (e.g., `DG-TSR-001`).
- Franchise profile, owner details, agreement/KYC document vault, activation/suspension/ban, renewal & expiry alerts.
- Franchise-wise service enablement, custom pricing overrides, custom commission overrides, dedicated staff & isolated analytics.

### 4.2 Head Office & Franchise Dashboards
- **Head Office Dashboard:** KPI cards (total/active/suspended franchises, customers, today/pending/completed applications, total service revenue, expenses, commission payable/paid, DIGITAL GRAMAM net revenue, pending payments), PAN stats, charts (monthly revenue, franchise performance, service-wise revenue), date filters (`Today`, `Yesterday`, `This Week`, `This Month`, `Last Month`, `Custom Range`).
- **Franchise Dashboard:** Today's tokens, waiting tokens, in-progress/completed applications, pending customer documents, today/monthly revenue, expenses, commission earned, pending payments, customer count, staff attendance, recent transactions, quick actions (`Add Customer`, `Generate Token`, `New PAN Application`, `New Service Application`, `Collect Payment`, `Print Receipt`, `Add Expense`).

### 4.3 Customer Relationship Management (CRM) & Customer Portal
- Auto-generated `customer_code` (e.g., `CUST-TSR01-00042`), minimal required PII, addresses, explicit digital consent log, document checklist, notes, full application & payment history.
- Dedicated `/portal` Customer Portal strictly isolated to authenticated customer's own records.

### 4.4 Digital Service Management & Printing Services
- Configurable Master Service Catalog (including B&W/Color printing, photocopy, scanning, photo print, lamination, ID cards, document & online form assistance, Kerala e-District/K-SMART/Revenue/Utility portals).
- Standardized **10-status workflow:** `New` → `Documents Pending` → `Ready for Submission` → `Submitted` → `Processing` → `On Hold` → `Approved` / `Rejected` → `Completed` / `Cancelled`.

### 4.5 UTI PAN Card Service Module (Major Module)
- Services: New PAN, Correction, Reprint, e-PAN assistance, Tracking.
- Configurable form rules supporting **Form 93** (Indian Individual), **Form 94** (Indian Non-Individual), **Form 95** (Foreign Individual), **Form 96** (Foreign Entity), **CR-01** (Individual Correction), **CR-02** (Non-Individual Correction).
- Strict 16-step compliant workflow with customer consent, document checklist, PAN token linkage, official acknowledgement recording, and separation of official UTIITSL fee vs. DIGITAL GRAMAM service charge.
- **Mode 1 (Launch):** Authorized Distributor / PSA Mode (manual official submission + verified acknowledgement tracking + secure deep links; zero scraping, zero stored external passwords).
- **Mode 2 (Future-Ready):** Direct API Adapter architecture disabled by feature flag until written UTIITSL authorization, official API docs, and credentials are provisioned.

### 4.6 PAN Token & Live Queue Display System
- Auto-incrementing daily franchise-scoped token sequences (e.g., `P-001`, `S-001`), counter assignment, staff assignment.
- 7 Token statuses: `Waiting`, `Called`, `Processing`, `Completed`, `Cancelled`, `No Show`, `Skipped`.
- Printable thermal/A4 token slip (logo, franchise name, token number, customer name, service type, timestamp, counter, estimated wait).
- Dedicated full-screen TV/Monitor live display (`/display/[franchiseCode]`) with auto-refresh/Realtime updates, optional chime audio, and **strict privacy redaction** (displays token number & counter ONLY — never exposes PAN, Aadhaar, mobile, or sensitive PII).

### 4.7 Payment, Commission & Settlement Engine
- Payment modes: UPI, dynamic QR, Payment Gateway (Razorpay adapter architecture with server-side webhook/signature verification), Cash entry.
- **Mandatory Financial Separation:** Customer Collection (`payments`) vs. Official UTIITSL/Govt Fee (`official_fee_records`). Official fees are pass-through liabilities, never counted as DIGITAL GRAMAM revenue.
- Configurable rule-driven commission engine (fixed, percentage, service-wise, franchise-wise, staff incentive, promotional, effective date ranges), idempotent ledger entries, automatic refund reversals.
- 3 configurable settlement models: `central_collection`, `automatic_split` (provider-dependent), `franchise_collection`.

### 4.8 Accounting, Staff, Inventory, Notifications, Support & Reports
- **Accounting:** Immutable income/expense ledger, cash book, bank book, gateway fees, refunds, P&L, outstanding payments, settlement statements, CSV/Excel/PDF exports.
- **Staff:** Staff IDs, role assignments, salary metadata, daily check-in/check-out attendance, leave management, performance & activity logs.
- **Inventory & E-Commerce:** Product catalog, SKU/barcode, stock quantities, low-stock alerts, suppliers, stock movements, customer & franchise B2B orders, deliveries, invoices, returns.
- **Notifications:** Event-driven in-app notifications + pluggable adapters for SMS, Email, and official WhatsApp Business API.
- **Support Tickets:** Customer & franchise ticket lifecycle (`Open`, `Assigned`, `In Progress`, `Resolved`, `Closed`) with priority, internal notes, and history.
- **Bilingual UI (English & Malayalam):** Structured i18n dictionary architecture (`en` / `ml`) across public pages, dashboards, receipts, and notifications.

---

## 5. Non-Functional Requirements

| Category | Target Standard |
| :--- | :--- |
| **Tenant Isolation** | 100% enforced at PostgreSQL RLS + server-side API authorization layer; verified via automated cross-franchise isolation tests |
| **Financial Integrity** | PostgreSQL ACID transactions, `SELECT ... FOR UPDATE` locking, unique idempotency keys, append-only audit trails, zero client-trusted amounts |
| **Privacy & Compliance** | DPDP-aligned minimal PII collection, explicit customer consent records, private encrypted storage buckets with short-lived signed URLs, zero PAN/Aadhaar on public displays, zero card/UPI PIN storage |
| **Availability & Recovery** | Managed Supabase automated daily backups + point-in-time recovery (PITR), versioned SQL migrations, tested restore runbook |
| **Mobile App Readiness** | Clean versioned JSON REST APIs (`/api/v1/*`), JWT Bearer/cookie auth compatibility, pagination/filtering standards ready for future Flutter/React Native Android & iOS apps |
| **Performance** | Server-side pagination, composite database indexes on `(organization_id, franchise_id, created_at)`, responsive mobile-first UI |
