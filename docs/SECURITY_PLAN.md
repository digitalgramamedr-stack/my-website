# DIGITAL GRAMAM — Security, Privacy & Compliance Plan

**Company:** DIGITAL GRAMAM PRIVATE LIMITED  
**Security Posture:** Zero-Trust Multi-Tenant Architecture with Defense-in-Depth (Edge + Server API + PostgreSQL RLS + Private Encrypted Storage)

---

## 1. Threat Model & Identified Security Risks

| # | Security Risk | Potential Impact | Mandatory Mitigation |
| :-: | :--- | :--- | :--- |
| 1 | **Cross-Franchise Data Leakage (IDOR)** | Franchise A accesses Franchise B's customers, PAN applications, documents, or financial ledger | 3-layer enforcement: Middleware + Server-derived `franchise_id` from DB (never client payload) + PostgreSQL RLS `franchise_id = current_franchise_id()` + automated isolation tests |
| 2 | **Privilege Escalation (Client Role Tampering)** | Staff or Customer elevates role to `franchise_owner` or `super_admin` | Never trust client role headers/state; `user_roles` & `role_permissions` writable only by `super_admin` via server-verified API; RLS blocks self-role updates |
| 3 | **PAN / Aadhaar PII Exposure** | Legal/regulatory breach (UIDAI Aadhaar Act, DPDP Act 2023) | Minimal PII collection; mask PAN/Aadhaar in logs & UI; **never** store unmasked Aadhaar numbers or unnecessary ID copies; private encrypted Storage buckets; short-lived signed URLs (60–120s); zero PII on public TV displays |
| 4 | **Payment Tampering & Duplicate Capture** | Fake "Payment Success" claims, amount tampering, duplicate receipts/commissions | Server-side amount lookup from DB (`services`/`pan_fee_settings`), Razorpay HMAC-SHA256 signature verification, webhook replay protection (`UNIQUE(provider, event_id)`), `idempotency_key` constraints |
| 5 | **Duplicate Commission or Missing Refund Reversal** | Financial loss to DIGITAL GRAMAM or inaccurate franchise payouts | `UNIQUE(payment_id, entry_kind)` on `pan_commission_ledger`, atomic PostgreSQL transactions, automatic negative reversal entries on full/partial refunds |
| 6 | **Unauthorized UTIITSL Automation / Credential Leak** | Suspension of official PSA/Distributor license | Never store external UTIITSL portal passwords; zero headless scraping or fake submission status; explicit PSA manual acknowledgement vs. gated Future API adapter |
| 7 | **Secret / Credential Exposure in Git or Frontend** | Full compromise of Supabase, Razorpay, or Messaging APIs | `.env.local` gitignored; `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `GEMINI_API_KEY` restricted strictly to server-only modules (`src/server/*`) |
| 8 | **Financial Ledger Tampering** | Silent deletion or alteration of cash collections/expenses | Append-only financial & audit tables (`financial_audit_logs`, `audit_logs`, `pan_audit_logs`); corrections done via reversal/adjustment entries only |
| 9 | **Brute-Force Login, CSRF, XSS, SQLi** | Account takeover or injection attacks | Supabase Auth bcrypt/Argon2 hashing, per-IP & per-user API rate limiting, strict Zod input validation, parameterized queries only, CSP/HSTS/X-Frame-Options headers, Admin TOTP 2FA |
| 10 | **Malicious File Uploads** | Stored XSS, malware distribution, bucket exhaustion | Strict MIME allowlist (`image/jpeg`, `image/png`, `application/pdf`), max size limit (5 MB), randomized UUID storage keys, `Content-Disposition: attachment` on downloads |

---

## 2. Authentication, Session & 2FA Architecture

- **Password Security:** Handled exclusively by Supabase Auth (salted cryptographic hashing; never stored in application tables).
- **Session Management:** Secure HTTP-only, `SameSite=Lax`, `Secure` cookies via `@supabase/ssr` for web; short-lived JWT Bearer tokens with refresh rotation for future mobile apps.
- **Admin 2FA (MFA):** Supabase Auth TOTP MFA (`auth.mfa.enroll` / `auth.mfa.verify`) mandatory for `super_admin`, `ho_admin`, and `accountant` roles before accessing financial approvals, settlements, or role changes.
- **Login Activity History:** Record successful and failed login attempts (user ID, timestamp, IP address, user-agent, MFA status) in `audit_logs` (`AUTH_LOGIN_SUCCESS`, `AUTH_LOGIN_FAILED`, `AUTH_LOGOUT`).

---

## 3. Granular RBAC & Permission Matrix

Permissions are stored in `permissions` and mapped via `role_permissions` so Super Admin can configure policies without redeploying code:

| Permission Domain | `super_admin` | `ho_admin` | `ho_staff` | `franchise_owner` | `franchise_manager` | `franchise_staff` | `accountant` | `customer` |
| :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :-: |
| Platform Settings & Integrations | Full | Read | — | — | — | — | — | — |
| Roles & Permissions Admin | Full | — | — | — | — | — | — | — |
| Franchise Onboarding & Ban/Renew | Full | Full | Review | Own Read | Own Read | — | Read | — |
| Service Catalog & Global Pricing | Full | Full | Read | Read | Read | Read | Read | Public |
| Customer CRM & Consents | All | All | All | Own Center | Own Center | Own Center | Read | Own Only |
| Digital Services & PAN Workflow | All | All | All | Own Center | Own Center | Own Center | Read | Own Track |
| PAN Token Queue & Slip Print | All | All | All | Own Center | Own Center | Own Center | — | Own View |
| Payment Collection & Receipts | All | All | Read | Own Center | Own Center | Collect Only | All Reconcile | Own Receipts |
| Refunds | Approve | Approve | — | Request | — | — | Approve | — |
| Commission Rules Config | Full | Full | — | — | — | — | Read | — |
| Commission Ledger & Settlements | Full | Approve | — | Own Request | — | — | Full / Pay | — |
| Accounting (P&L, Cash/Bank Book) | All | All | — | Own Center | — | **DENIED** | All | — |
| Staff, Attendance & Salary | All | All | — | Own Staff | Attendance | Self Check-in | Payroll Read | — |
| Inventory & Orders | Full | Full | Fulfillment | Branch / B2B | Branch | — | Read | Own Orders |
| Audit & Security Logs | Full | Read | — | Own Activity | — | — | Financial Logs | — |

---

## 4. PAN & Aadhaar Special Data Protection Rules

1. **Data Minimization:** Only capture fields strictly needed for the chosen service/form; never store full 12-digit Aadhaar numbers in plaintext database columns (store only masked last-4 or verification confirmation where permitted).
2. **Explicit Customer Consent:** Every PAN application requires a recorded `customer_consents` entry (versioned consent text hash, timestamp, captured-by staff or customer checkbox) before status can move to `Ready for Submission` or `Submitted`.
3. **Private Document Vault:** All uploaded POI/POA/DOB/photo/signature files reside in a **private** Supabase Storage bucket (`pan-documents-private`, `service-documents-private`) encrypted at rest (AES-256) and in transit (TLS 1.3).
4. **Short-Lived Access:** Files are never exposed via public URLs; server APIs verify `franchise_id` + permission before issuing 60-second signed URLs and log every view/download in `pan_audit_logs`.
5. **Retention & Secure Deletion:** Uploaded PAN identity documents carry a configurable `retention_delete_at` timestamp (e.g., 30 days post-`Completed`/`Cancelled`). A scheduled cleanup job purges expired blobs from Storage and sets `purged_at = now()`, preserving only the non-PII audit metadata and official acknowledgement number.
6. **Public Display Redaction:** The `/display/[franchiseCode]` TV queue API returns strictly `{ token_number, counter_code, status, updated_at }` — **never** customer names, phone numbers, PAN details, or service fees.
7. **Payment Privacy:** Never store credit/debit card numbers, CVV, bank passwords, or UPI PINs anywhere in logs, database, or frontend state.

---

## 5. Security Headers, Rate Limiting & Backup/DR Controls

- **HTTP Security Headers (`next.config.ts` / `middleware.ts`):**
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- **Rate Limiting:** Tiered sliding-window limits on `/api/v1/auth/*` (strict), `/api/v1/payments/*`, `/api/v1/pan/*`, and `/api/v1/display/*` (Upstash Redis or Edge KV recommended for multi-instance Vercel deployments).
- **Backup & Disaster Recovery:**
  - Automated daily Supabase PostgreSQL snapshots + Point-in-Time Recovery (PITR) on Pro tier.
  - Encrypted off-site logical backups (`pg_dump` encrypted via KMS/GPG) logged in `backup_logs`.
  - Quarterly documented restore drill on an isolated staging Supabase project to verify RTO (< 2 hours) and RPO (< 15 minutes).
  - Strict separation of **Development**, **Staging/Sandbox**, and **Production** Supabase & Razorpay environments.
