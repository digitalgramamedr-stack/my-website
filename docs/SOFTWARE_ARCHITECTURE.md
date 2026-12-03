# DIGITAL GRAMAM — Software Architecture & API Design

**Company:** DIGITAL GRAMAM PRIVATE LIMITED  
**Architecture Style:** Modular Multi-Tenant Monolith (Next.js 15 App Router + Versioned REST APIs + Supabase PostgreSQL/RLS) — Ready for Web & Future Native Mobile Apps

---

## 1. High-Level System Architecture

```mermaid
flowchart TB
    subgraph Clients["Client Channels (Responsive Web & Future Mobile Apps)"]
        WEB_PUB["Public Website\n(/, /services, /franchise, /about)"]
        WEB_HO["Super Admin & Head Office\n(/dashboard/hq/*)"]
        WEB_FR["Franchise Owner & Staff\n(/dashboard/center/*)"]
        WEB_TV["Live Token TV Display\n(/display/[code])"]
        WEB_CUST["Customer Portal\n(/portal/*)"]
        MOB_APP["Future Android / iOS Apps\n(REST API Consumers)"]
    end

    subgraph Edge["Edge & Security Layer (Vercel + Next.js Middleware)"]
        MW["Next.js Middleware\nSession Refresh • Route Guards • Rate Limit Headers"]
    end

    subgraph AppServer["Next.js Server Application Layer"]
        RSC["App Router Pages & Server Components"]
        API["Versioned REST API Gateway (/api/v1/*)\nZod Validation • Server RBAC • Tenant Guard • Idempotency"]
        SVC["Domain Service Layer (src/server/services/*)\nFranchise • CRM • Services • PAN • Tokens\nPayments • Commissions • Settlements • Accounting • Inventory"]
        ADAPT["External Integration Adapters\nRazorpay • UTIITSL (PSA / Future API)\nWhatsApp • SMS • Email • Gemini AI"]
    end

    subgraph DataLayer["Supabase Managed Data & Security Layer"]
        AUTH["Supabase Auth\nJWT • MFA/2FA • Sessions"]
        PG["PostgreSQL Database\nNormalized Multi-Tenant Schema\nStrict RLS Policies • ACID RPCs • Audit Triggers"]
        RT["Supabase Realtime\nLive Token Queue Broadcast"]
        STG["Supabase Private Storage\nEncrypted Docs • Agreements • Receipts\n(Signed URLs Only)"]
    end

    Clients --> MW
    MW --> RSC
    MW --> API
    RSC --> SVC
    API --> SVC
    SVC --> ADAPT
    SVC --> AUTH
    SVC --> PG
    SVC --> STG
    WEB_TV -.-> RT
    PG -.-> RT
```

---

## 2. Multi-Tenant & Franchise Isolation Architecture

DIGITAL GRAMAM uses a **Two-Level Hierarchical Multi-Tenant Model** inside shared PostgreSQL tables with strict Row Level Security (RLS):

1. **Level 1 — Organization (`organization_id`):**
   - Today: `DIGITAL GRAMAM PRIVATE LIMITED` (default primary organization).
   - Future SaaS: Any external company licensing the platform gets its own `organization_id`, isolated from all other organizations.
2. **Level 2 — Franchise (`franchise_id`):**
   - Every franchise center under an organization has a unique `franchise_id` (mapped cleanly from existing `centers.id`).
   - All operational tables (`customers`, `service_applications`, `pan_applications`, `pan_tokens`, `payments`, `income_entries`, `expense_entries`, `staff`, `support_tickets`, etc.) carry **both** `organization_id` and `franchise_id`.

### Defense-in-Depth Isolation (3 Mandatory Gates)
- **Gate 1 (Middleware):** Validates active Supabase session and role route permissions before rendering protected routes.
- **Gate 2 (Server API Authorization):** Every `/api/v1/*` handler resolves the authenticated user from Supabase Auth on the server, queries `user_roles` & `permissions`, derives `organization_id` and `franchise_id` from the database (never trusting `franchise_id` or `role` sent from client JSON), and verifies explicit permission keys (e.g., `pan.create`, `finance.reconcile`).
- **Gate 3 (PostgreSQL Row Level Security):** Database policies enforce `organization_id = public.auth_org_id()` AND `(public.is_ho_role() OR franchise_id = public.auth_franchise_id())` on every table. Even a bug in an application query cannot leak Franchise A's records to Franchise B.

---

## 3. Proposed Modular Folder Structure

Designed to preserve all existing working routes while organizing new enterprise modules cleanly:

```text
c:\Users\MIDHUNLAL-VB\Downloads\web\
├── docs/                                # Architecture, DB, Security, PAN, Payment & Roadmap docs
│   ├── PROJECT_REQUIREMENTS.md
│   ├── SOFTWARE_ARCHITECTURE.md
│   ├── DATABASE_DESIGN.md
│   ├── SECURITY_PLAN.md
│   ├── PAN_MODULE_DESIGN.md
│   ├── PAYMENT_COMMISSION_DESIGN.md
│   └── IMPLEMENTATION_ROADMAP.md
├── public/
│   ├── assets/                          # Brand logos & static public media
│   └── images/portals/                  # Verified govt portal thumbnail banners
├── supabase/
│   └── migrations/
│       ├── 001_franchise_b2b_network.sql         # Existing baseline migration
│       ├── 002_core_saas_rbac_organizations.sql  # Organizations, 8 roles, permissions, franchises
│       ├── 003_crm_and_digital_services.sql      # Customers, consents, services, 10-stage apps
│       ├── 004_pan_module_and_tokens.sql         # PAN apps, forms config, tokens, live counters
│       ├── 005_payments_commissions_settlements.sql # Payments, gateways, rules, ledgers, settlements
│       ├── 006_accounting_staff_inventory.sql    # Accounting, staff attendance, inventory/orders
│       ├── 007_notifications_support_audit.sql   # Notifications, tickets, backups, audit triggers
│       └── 008_rls_policies_and_indexes.sql      # Strict RLS policies & performance indexes
├── src/
│   ├── middleware.ts                    # Session refresh, route RBAC, security headers
│   ├── app/
│   │   ├── (public)/                    # Public marketing & legal pages
│   │   │   ├── about/page.tsx
│   │   │   ├── services/page.tsx
│   │   │   ├── contact/page.tsx
│   │   │   ├── privacy-policy/page.tsx
│   │   │   ├── terms/page.tsx
│   │   │   └── refund-policy/page.tsx
│   │   ├── page.tsx                     # Existing Home (preserved)
│   │   ├── franchise/page.tsx           # Existing Franchise Opportunities & Apply (preserved)
│   │   ├── branches/page.tsx            # Existing Branch Locator (preserved)
│   │   ├── login/page.tsx               # Unified Staff / Franchise / HQ Login
│   │   ├── customer-login/page.tsx      # Dedicated Customer Login & Registration
│   │   ├── display/
│   │   │   └── [franchiseCode]/page.tsx # Full-screen TV Live Token Display (Privacy-safe)
│   │   ├── portal/                      # Customer Self-Service Portal (role = customer)
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx                 # My Applications, PAN Status & Live Token
│   │   │   ├── receipts/page.tsx        # Verified Payment Receipts
│   │   │   └── support/page.tsx         # Support Tickets
│   │   ├── dashboard/                   # Multi-Tenant SaaS Workspace
│   │   │   ├── layout.tsx               # SaaSAuthProvider + DashboardShell
│   │   │   ├── hq/                      # Super Admin & Head Office Modules
│   │   │   │   ├── page.tsx             # Enhanced HQ Analytics Dashboard + Charts
│   │   │   │   ├── franchises/page.tsx  # Full Franchise Lifecycle (replaces/enhances centers)
│   │   │   │   ├── franchise-applications/page.tsx
│   │   │   │   ├── services/page.tsx    # Master Services & Franchise Pricing Rules
│   │   │   │   ├── pan/page.tsx         # HQ PAN Oversight, Form Rules & Fee Settings
│   │   │   │   ├── commissions/page.tsx # Commission Rules & Commission Ledger
│   │   │   │   ├── settlements/page.tsx # Settlement Models, Requests & Payouts
│   │   │   │   ├── inventory/page.tsx   # Products, Stock & Franchise Distribution Orders
│   │   │   │   ├── support/page.tsx     # HQ Support Ticket Desk
│   │   │   │   ├── reports/page.tsx     # Cross-Network Reports & Exports
│   │   │   │   ├── settings/page.tsx    # Org Settings, Payment/PAN Integration Config, 2FA
│   │   │   │   ├── users/page.tsx       # 8-Role & Permission Management
│   │   │   │   ├── wallet-approvals/page.tsx
│   │   │   │   └── audit-logs/page.tsx  # Security, Financial & PAN Audit Logs
│   │   │   ├── center/                  # Franchise Owner, Manager & Staff Workspace
│   │   │   │   ├── page.tsx             # Enhanced Franchise KPI Dashboard & Quick Actions
│   │   │   │   ├── online-services/page.tsx # Existing 32 Verified Govt Portals (preserved)
│   │   │   │   ├── pan/                 # UTI PAN Card Module
│   │   │   │   │   ├── page.tsx         # PAN Dashboard & Application Queue
│   │   │   │   │   ├── new/page.tsx     # Guided 16-Step PAN Intake Wizard (Forms 93-96, CR-01/02)
│   │   │   │   │   └── [id]/page.tsx    # PAN Detail, Consent, Checklist, Ack No & Receipt
│   │   │   │   ├── tokens/page.tsx      # PAN & Service Token Queue Desk + Slip Print
│   │   │   │   ├── applications/page.tsx# 10-Stage Digital Service Applications
│   │   │   │   ├── customers/page.tsx   # Full Customer CRM + Consents + History
│   │   │   │   ├── payments/page.tsx    # Collect Payment, Receipts & Refunds
│   │   │   │   ├── commissions/page.tsx # Franchise Commission & Settlement History
│   │   │   │   ├── wallet/page.tsx      # Existing Center UPI Wallet (preserved & enhanced)
│   │   │   │   ├── staff/page.tsx       # Staff Roster, Attendance, Leave & Activity
│   │   │   │   ├── inventory/page.tsx   # Branch Stock & Orders
│   │   │   │   ├── support/page.tsx     # Franchise Support Tickets
│   │   │   │   └── reports/page.tsx     # Franchise Daily/Monthly Reports & Exports
│   │   │   └── accounts/page.tsx        # Enhanced Accounting (Cash/Bank Book, P&L, Reconciliation)
│   │   ├── partner/                     # Existing B2B Partner Routes (preserved cleanly)
│   │   └── api/
│   │       ├── chat/route.ts            # Existing Gemini AI Chatbot (preserved)
│   │       └── v1/                      # Versioned REST API (Web + Future Mobile Apps)
│   │           ├── auth/                # Session, profile, 2FA status, login history
│   │           ├── franchises/          # CRUD, approve, suspend, settings, documents
│   │           ├── customers/           # CRUD, search, consents, history
│   │           ├── services/            # Catalog, pricing overrides, categories
│   │           ├── applications/        # CRUD, status transition, document signed URLs
│   │           ├── pan/
│   │           │   ├── applications/    # CRUD, status updates, ack recording
│   │           │   ├── forms/           # Configurable form rules (93-96, CR-01/02)
│   │           │   └── tokens/          # Generate, call, recall, skip, complete, live display
│   │           ├── payments/
│   │           │   ├── create-order/    # Server-verified Razorpay/UPI order initiation
│   │           │   ├── verify/          # Signature verification + idempotent capture
│   │           │   ├── webhook/         # Razorpay webhook receiver (HMAC verified)
│   │           │   ├── cash/            # Authorized counter cash collection
│   │           │   ├── refunds/         # Full/partial refund + commission reversal
│   │           │   └── receipts/[id]/   # Printable/PDF receipt data
│   │           ├── commissions/         # Rules CRUD, preview calculator, ledger
│   │           ├── settlements/         # Requests, approvals, payout references
│   │           ├── accounting/          # Income, expenses, cash/bank book, P&L
│   │           ├── staff/               # Staff CRUD, attendance check-in/out, leaves
│   │           ├── inventory/           # Products, stock movements, orders
│   │           ├── notifications/       # In-app feed, mark read, channel dispatch
│   │           ├── support/             # Tickets & messages
│   │           ├── reports/             # Aggregated analytics + CSV/Excel export endpoints
│   │           └── portal/              # Customer-scoped read/support endpoints
│   ├── server/                          # Server-only modules (never imported into client bundles)
│   │   ├── auth/
│   │   │   ├── session.ts               # getServerAuthContext()
│   │   │   ├── authorize.ts             # requirePermission(), requireFranchiseScope()
│   │   │   └── rate-limit.ts            # API rate limiter
│   │   ├── services/                    # Pure business logic services
│   │   │   ├── pan.service.ts
│   │   │   ├── token.service.ts
│   │   │   ├── payment.service.ts
│   │   │   ├── commission.service.ts
│   │   │   ├── settlement.service.ts
│   │   │   ├── accounting.service.ts
│   │   │   └── notification.service.ts
│   │   ├── integrations/
│   │   │   ├── razorpay.adapter.ts      # Sandbox & Live via env vars
│   │   │   ├── utiitsl.adapter.ts       # Mode 1 PSA + Mode 2 Interface Stub (guarded)
│   │   │   └── messaging.adapter.ts     # Email / SMS / Official WhatsApp adapters
│   │   └── validators/                  # Zod schemas for every API payload
│   ├── components/
│   │   ├── ui/                          # Reusable design system (Modal, DataTable, Badge, Chart, Toast)
│   │   ├── dashboard/                   # DashboardShell, SaaSAuthProvider, KPI & Chart cards
│   │   ├── pan/                         # PAN Wizard, Checklist, Consent, Status Timeline
│   │   ├── tokens/                      # Token Slip Printable, Queue Controls, TV Display Board
│   │   └── i18n/                        # LanguageProvider (English / Malayalam toggle)
│   ├── lib/
│   │   ├── i18n/                        # en.ts & ml.ts structured translation dictionaries
│   │   ├── saas/                        # rbac.ts, portals.ts, audit.ts, pan-forms.ts
│   │   └── supabase/                    # client.ts, server.ts, admin.ts (service role server-only)
│   └── types/                           # Shared TypeScript domain contracts
└── tests/                               # Unit, Integration, API, RBAC, Isolation & Financial tests
```

---

## 4. REST API Architecture & Design Standards (`/api/v1/*`)

Every API route obeys a unified contract so both the Next.js frontend and future Android/iOS mobile apps can consume them directly:

### Standard Envelope
```json
// Success
{
  "ok": true,
  "data": { ... },
  "meta": { "page": 1, "limit": 25, "total": 140, "requestId": "req_..." }
}

// Error
{
  "ok": false,
  "error": {
    "code": "FORBIDDEN_TENANT_SCOPE",
    "message": "You do not have access to this franchise record.",
    "details": null
  }
}
```

### API Endpoint Matrix

| Domain | Endpoints | Auth & Scope Rules |
| :--- | :--- | :--- |
| **Auth** | `GET /api/v1/auth/me`, `GET /api/v1/auth/login-history`, `POST /api/v1/auth/mfa/enroll` | Authenticated user; MFA enforced for Super Admin / HO Admin |
| **Franchises** | `GET/POST /api/v1/franchises`, `GET/PATCH /api/v1/franchises/[id]`, `POST /api/v1/franchises/[id]/status`, `GET/POST /api/v1/franchises/[id]/documents` | `super_admin`, `ho_admin`, `ho_staff`; franchise owner read-only on own profile |
| **Customers** | `GET/POST /api/v1/customers`, `GET/PATCH /api/v1/customers/[id]`, `POST /api/v1/customers/[id]/consents`, `GET /api/v1/customers/[id]/history` | Scoped strictly to user's `franchise_id` (HO can filter by franchise) |
| **Services** | `GET/POST /api/v1/services`, `PATCH /api/v1/services/[id]`, `PUT /api/v1/services/[id]/franchise-pricing` | Write: HO only; Read: Franchise-enabled services with effective pricing |
| **Applications** | `GET/POST /api/v1/applications`, `GET/PATCH /api/v1/applications/[id]`, `POST /api/v1/applications/[id]/status`, `POST /api/v1/applications/[id]/documents/upload-url` | Strict franchise isolation; status history logged automatically |
| **PAN Module** | `GET/POST /api/v1/pan/applications`, `GET/PATCH /api/v1/pan/applications/[id]`, `POST /api/v1/pan/applications/[id]/status`, `POST /api/v1/pan/applications/[id]/acknowledgement`, `GET/PUT /api/v1/pan/forms` | Strict franchise isolation; consent required before submission; immutable `pan_audit_logs` |
| **PAN Tokens** | `POST /api/v1/pan/tokens/generate`, `GET /api/v1/pan/tokens`, `POST /api/v1/pan/tokens/[id]/action` (`call\|recall\|skip\|start\|complete\|cancel\|no_show`), `GET /api/v1/pan/tokens/display/[franchiseCode]` | Display endpoint returns sanitized public payload ONLY (no PII) |
| **Payments** | `POST /api/v1/payments/create-order`, `POST /api/v1/payments/verify`, `POST /api/v1/payments/webhook`, `POST /api/v1/payments/cash`, `POST /api/v1/payments/refunds`, `GET /api/v1/payments/receipts/[id]` | Idempotency-Key header required; server-verified gateway signatures; atomic DB transactions |
| **Commissions** | `GET/POST/PATCH /api/v1/commissions/rules`, `POST /api/v1/commissions/preview`, `GET /api/v1/commissions/ledger` | Rules: HO/Super Admin only; Ledger: HO/Accountant all, Franchise own only |
| **Settlements** | `GET/POST /api/v1/settlements`, `POST /api/v1/settlements/[id]/approve`, `POST /api/v1/settlements/[id]/mark-paid` | Franchise requests; HO/Accountant approves & records payout ref |
| **Accounting** | `GET/POST /api/v1/accounting/entries`, `GET /api/v1/accounting/pnl`, `GET /api/v1/accounting/cash-bank-book` | Strictly denied to `franchise_staff` and `customer`; append-only adjustments |
| **Staff** | `GET/POST /api/v1/staff`, `POST /api/v1/staff/attendance/check-in`, `POST /api/v1/staff/attendance/check-out`, `GET/POST/PATCH /api/v1/staff/leaves` | Franchise owner manages only own branch staff |
| **Inventory** | `GET/POST/PATCH /api/v1/inventory/products`, `POST /api/v1/inventory/stock-movements`, `GET/POST/PATCH /api/v1/inventory/orders` | HO manages catalog/supply; franchises manage branch stock & orders |
| **Support & Notifications** | `GET/POST /api/v1/support/tickets`, `POST /api/v1/support/tickets/[id]/messages`, `GET/PATCH /api/v1/notifications` | Scoped to actor role (Customer sees own tickets only) |
| **Reports** | `GET /api/v1/reports/ho-overview`, `GET /api/v1/reports/franchise-overview`, `GET /api/v1/reports/export?type=...&format=csv\|xlsx\|pdf` | Date range filters (`today`, `yesterday`, `week`, `month`, `last_month`, `custom`) |
| **Customer Portal** | `GET /api/v1/portal/dashboard`, `GET /api/v1/portal/applications`, `GET /api/v1/portal/pan`, `GET /api/v1/portal/receipts` | Strictly filtered by `customer.auth_user_id = auth.uid()` |

---

## 5. Multilingual Architecture (English & Malayalam)

- A lightweight, zero-bloat `LanguageProvider` stores user preference (`ml` / `en`) in `localStorage` + `users.preferred_language`.
- Typed dictionaries in `src/lib/i18n/en.ts` and `src/lib/i18n/ml.ts` provide UI strings, navigation labels, status names, and receipt labels.
- Database tables for Services, Categories, and Notification Templates store bilingual columns (`name_en`, `name_ml`, `body_en`, `body_ml`) so Head Office controls both languages dynamically.

---

## 6. Mobile App Readiness Strategy

- All business logic resides in `src/server/services/*` exposed through `/api/v1/*` JSON endpoints (zero business logic trapped inside React components).
- Authentication supports both **HTTP-only cookies** (Next.js Web) and **`Authorization: Bearer <supabase_jwt>`** (future Android / iOS apps).
- All list endpoints follow standardized cursor/offset pagination (`page`, `limit`, `sort`, `order`, `q`, `from`, `to`) and standardized error codes.
