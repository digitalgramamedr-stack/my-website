# DIGITAL GRAMAM — UTI PAN Card Service & Token Queue Module Design

**Company:** DIGITAL GRAMAM PRIVATE LIMITED  
**Compliance Commitment:** Zero unauthorized portal automation, zero password storage, zero fabricated submission statuses, strict customer consent and PII privacy.

---

## 1. Configurable PAN Form Architecture

Government PAN forms and rules can evolve over time. Therefore, **all form rules, document checklists, and fee configurations are database-driven** (`pan_fee_settings`) and editable by Super Admin / Head Office Admin without code changes.

### Supported PAN Services & Initial Configurable Form Matrix

| Form Code | Applicable Applicant / Service | Service Type | Configurable Document Checklist |
| :--- | :--- | :--- | :--- |
| **Form 93** | Indian Individual (New PAN) | `new_pan` | Proof of Identity (POI), Proof of Address (POA), Proof of DOB, 2 Passport Photos, Signature |
| **Form 94** | Indian Non-Individual Entity (Firm, Company, Trust, HUF, AOP, BOI) | `new_pan` | Certificate of Registration / Incorporation / Partnership Deed / Trust Deed, Office Address Proof, Authorized Signatory ID |
| **Form 95** | Foreign Individual (New PAN) | `new_pan` | Passport / OCI / PIO Copy, Overseas / Indian Address Proof, Photograph, Signature |
| **Form 96** | Foreign Entity (New PAN) | `new_pan` | Certificate of Registration (Apostilled/Attested), Office Address Proof, Authorized Representative Proof |
| **CR-01** | Individual PAN Correction / Change / Reprint | `correction` / `reprint` | Copy of Existing PAN / Allotment Letter, Supporting Proof for Requested Change (Name / DOB / Father's Name / Photo / Signature), POI/POA |
| **CR-02** | Non-Individual PAN Correction / Change / Reprint | `correction` / `reprint` | Copy of Existing Entity PAN, Supporting Registration/Amendment Proof, Authorized Signatory Verification |
| **e-PAN** | e-PAN Download / Reprint Assistance | `epan_assist` | Existing PAN Acknowledgement / Masked Reference, Customer Consent |

---

## 2. End-to-End 16-Step PAN Application Workflow

```mermaid
flowchart TD
    S1["1. Register / Select Customer\n(CRM + Duplicate Check)"] --> S2["2. Select PAN Service\n(New / Correction / Reprint / e-PAN)"]
    S2 --> S3["3. Select Applicable Form\n(Form 93 / 94 / 95 / 96 / CR-01 / CR-02)"]
    S3 --> S4["4. Enter Required Application Details\n(Minimal Required Fields)"]
    S4 --> S5["5. Display Dynamic Document Checklist\n(Loaded from pan_fee_settings)"]
    S5 --> S6["6. Secure Document Upload\n(Private Encrypted Storage Bucket)"]
    S6 --> S7["7. Capture Explicit Customer Consent\n(Logged in customer_consents)"]
    S7 --> S8["8. Generate Daily Franchise PAN Token\n(Atomic Sequence + Printable Slip)"]
    S8 --> S9["9. Collect Customer Payment\n(UPI / QR / Razorpay / Cash — Verified)"]
    S9 --> S10["10. Submit via Authorized UTIITSL Channel\n(Mode 1: Official PSA Portal / Mode 2: Approved API)"]
    S10 --> S11["11. Record Official UTIITSL Acknowledgement No\n& Official Fee Remittance Reference"]
    S11 --> S12["12. Track Official Status Updates\n(Processing / On Hold / Approved / Rejected)"]
    S12 --> S13["13. Notify Customer Automatically\n(In-App / Email / SMS / Official WhatsApp)"]
    S13 --> S14["14. Complete Application & Deliver Output"]
    S14 --> S15["15. Calculate & Post Commission Ledger\n(Franchise Share + HO Share — Idempotent)"]
    S15 --> S16["16. Issue Verified Receipt & Update Reports\n(Schedule Auto-Purge of Temporary ID Copies)"]
```

### Enforced 10-Status Lifecycle State Machine

| Status | Allowed Next Statuses | Mandatory Guard / Evidence |
| :--- | :--- | :--- |
| `New` | `Documents Pending`, `Ready for Submission`, `Cancelled` | Customer & form selected |
| `Documents Pending` | `Ready for Submission`, `On Hold`, `Cancelled` | Missing mandatory checklist items |
| `Ready for Submission` | `Submitted`, `On Hold`, `Cancelled` | **Mandatory:** All required docs verified + Customer Consent recorded + Payment verified |
| `Submitted` | `Processing`, `On Hold`, `Approved`, `Rejected` | **Mandatory:** Valid `official_ack_no` & `submitted_at` confirmed from authorized UTIITSL channel (never auto-faked!) |
| `Processing` | `On Hold`, `Approved`, `Rejected`, `Completed` | Official tracking update |
| `On Hold` | `Documents Pending`, `Ready for Submission`, `Processing`, `Cancelled` | Hold reason required in status history |
| `Approved` | `Completed` | Official PAN allotment/approval confirmed |
| `Rejected` | `Documents Pending`, `Cancelled` | Rejection reason recorded; eligible for authorized refund workflow |
| `Completed` | *(Terminal)* | Triggers final customer notification & document retention countdown |
| `Cancelled` | *(Terminal)* | Triggers authorized refund & commission reversal if payment was captured |

---

## 3. Dual UTIITSL Integration Architecture

### Mode 1: Authorized Distributor / PSA Mode (Initial Production Launch)
- **How it works:**
  1. Franchise operator completes Steps 1–9 inside DIGITAL GRAMAM (intake, checklist, encrypted upload, customer consent, token, verified customer payment).
  2. DIGITAL GRAMAM opens the official authorized UTIITSL PSA portal link (`https://www.pan.utiitsl.com/` or configured PSA URL) in a new browser tab.
  3. The authorized operator submits the application inside the official UTIITSL PSA portal using their own official login (**DIGITAL GRAMAM NEVER asks for or stores external UTIITSL passwords**).
  4. Once UTIITSL confirms submission, the operator enters the official **UTIITSL Acknowledgement / Coupon Reference Number**, **Submission Date**, and **Official Fee Payment Reference** into DIGITAL GRAMAM (`pan_applications` + `pan_payments`).
  5. Only after official acknowledgement entry does status move to `Submitted`.

### Mode 2: Direct API Integration (Future-Ready Adapter Pattern)
- Clean TypeScript interface `IPanSubmissionAdapter` in `src/server/integrations/utiitsl.adapter.ts`:
  - `PsaManualAdapter` (Active in Phase 4)
  - `DirectApiAdapter` (Stubbed & hard-disabled behind `PAN_DIRECT_API_ENABLED=false` + `pan_integration_settings.api_enabled = false`)
- **Strict Activation Gate:** Mode 2 will ONLY be implemented and enabled after DIGITAL GRAMAM PRIVATE LIMITED obtains:
  1. Written authorization & executed agreement from UTIITSL.
  2. Official technical API documentation & sandbox credentials.
  3. Server-side encrypted credentials stored solely in environment secrets (never in GitHub).
- **Explicit Prohibitions:** No invented API endpoints, no simulated/fake submissions, no browser scraping/headless automation of UTIITSL portals.

---

## 4. PAN Token & Live Queue Management System

### Atomic Daily Token Generation (Per Franchise)
Each franchise maintains its own independent daily sequence via a PostgreSQL transactional RPC (`generate_pan_token`):
1. Lock `(franchise_id, CURRENT_DATE, prefix)` row in `pan_token_counters` with `SELECT ... FOR UPDATE` (inserting `0` if first token of the day).
2. Increment `last_sequence = last_sequence + 1`.
3. Format unique daily `token_number` (e.g., `P-001`, `P-002` for PAN; `S-001` for general digital services).
4. Insert into `pan_tokens` (`status = 'Waiting'`), link `pan_application_id` (if applicable), and log `GENERATED` in `pan_token_history`.

### Token Status Transitions & Staff Controls
- **Statuses:** `Waiting` → `Called` → `Processing` → `Completed` | `Skipped` | `No Show` | `Cancelled`.
- **Counter Actions:**
  - **Call Next:** Atomically picks the lowest `Waiting` sequence for the staff's assigned counter and sets `status = 'Called'`, `called_at = now()`, broadcasting Realtime update to TV display.
  - **Recall:** Increments `recall_count`, re-triggers TV highlight & optional chime sound.
  - **Skip / No Show:** Marks token `Skipped` or `No Show` and frees counter for next customer.
  - **Start Processing / Complete / Cancel:** Updates timestamps (`started_at`, `completed_at`) for wait-time and average handling-time analytics.

### Printable Token Slip (Thermal 58mm/80mm & A4 Print CSS)
Includes strictly:
- DIGITAL GRAMAM logo & Franchise Center Name
- Large Bold **Token Number** (e.g., `P-014`)
- Customer Name (printed on private paper slip given to the customer)
- Service Type (e.g., `New PAN — Form 93`)
- Assigned Counter Number (e.g., `Counter 2`)
- Date & Time + Estimated Waiting Info (calculated from active waiting queue × average service time)

### Full-Screen Live TV / Monitor Display (`/display/[franchiseCode]`)
- Clean, high-contrast 16:9 TV layout (`Now Serving`, `Counter Number`, `Up Next Queue`, `Recently Completed`).
- Powered by **Supabase Realtime** (with automatic 10-second polling fallback) + optional Web Audio API chime when a new token is called/recalled.
- **Privacy Guarantee:** The public display API returns ONLY `{ token_number, counter_code, status, updated_at }`. Zero customer names, mobile numbers, PAN details, or fees are ever sent to or rendered on the TV screen.

---

## 5. PAN Analytics Dashboard Metrics

Both Head Office (network-wide, filterable by franchise) and Franchise Owner (own branch only) see:
- **Volume Breakdown:** New PAN, Correction, Reprint, e-PAN Assistance counts.
- **Pipeline Health:** Pending Documents, Ready for Submission, Submitted, Processing, On Hold, Approved, Completed, Rejected.
- **Financial Separation:** Total Customer Collections vs. Official UTIITSL Fee Pass-Through vs. DIGITAL GRAMAM Service Revenue vs. Franchise Commissions.
- **Token Metrics:** Tokens issued today, average wait time, average processing time, No-Show/Skipped ratio.
