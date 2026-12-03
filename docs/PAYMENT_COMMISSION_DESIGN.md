# DIGITAL GRAMAM — Payment, Commission & Settlement Architecture

**Company:** DIGITAL GRAMAM PRIVATE LIMITED  
**Core Financial Principle:** Absolute separation of pass-through Official Government / UTIITSL Fees from DIGITAL GRAMAM Service Revenue, backed by PostgreSQL ACID transactions, server-side verification, idempotency keys, and immutable audit ledgers.

---

## 1. Fundamental Financial Distinction (Non-Negotiable)

Every paid digital or PAN service transaction is decomposed into **two legally and financially separate components**:

| Component | Accounting Classification | Stored In | Revenue Status |
| :--- | :--- | :--- | :--- |
| **A. Official Application Fee** (e.g., UTIITSL PAN Fee / Govt e-District Fee) | Pass-Through Liability / Statutory Remittance | `payments.official_fee_amount` + `pan_payments` | **NOT DIGITAL GRAMAM Revenue** (excluded from P&L revenue & commission base) |
| **B. DIGITAL GRAMAM Service Charge** | Gross Service Revenue (Commissionable Base) | `payments.service_charge_amount` + `income_entries` | **Split dynamically** between Franchise Share & DIGITAL GRAMAM Net Revenue per HO Commission Rules |

### Illustrative Calculation Flow *(Example Figures for Testing Only — Never Hardcoded)*
Suppose Head Office configures a test rule where:
- **Customer Total Collected (`customer_amount`):** `₹500.00`
- **Official Application Fee (`official_fee_amount`):** `₹350.00` *(pass-through liability; not revenue)*
- **Commissionable Service Charge (`service_charge_amount`):** `₹150.00`
- **Payment Gateway Charge (`gateway_charge_amount`):** e.g., `₹10.00` *(tracked transparently; borne by HO or shared per HO rule)*
- **Configured Commission Rule (e.g., 60% Franchise / 40% HO on Service Charge):**
  - `franchise_share` = `₹90.00`
  - `ho_share` (DIGITAL GRAMAM Revenue) = `₹60.00`
  - `staff_incentive` (if enabled by HO) = configured amount/percentage
  - `net_settlement` = computed according to the franchise's active **Settlement Model**

*Note: All amounts and percentages above are illustrative test values only. Actual official fees and commission splits are 100% database-driven (`pan_fee_settings`, `service_pricing`, `pan_commission_rules`).*

---

## 2. Payment Processing & Verification Architecture

### Supported Payment Methods
1. **Integrated Payment Gateway (Razorpay Adapter — Sandbox & Live):**
   - Step 1 (`POST /api/v1/payments/create-order`): Server looks up exact fee + service charge from DB (never trusts client price), creates a `Pending` payment row with unique `idempotency_key`, and creates a Razorpay Order server-side.
   - Step 2 (Checkout): Frontend opens Razorpay modal using `NEXT_PUBLIC_RAZORPAY_KEY_ID` (public key only; secret never exposed).
   - Step 3 (`POST /api/v1/payments/verify` + `POST /api/v1/payments/webhook`): Server verifies `HMAC-SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)`. Payment moves to `Success` ONLY after valid signature verification. Webhook events are deduplicated via `UNIQUE(provider, event_id)` in `payment_gateway_events`.
2. **UPI / Dynamic QR Collection:**
   - Generates dynamic UPI QR linked to unique `payment_ref`; supports instant verification via gateway QR webhook or verified UTR reconciliation by authorized staff/accountant.
3. **Authorized Cash Collection (`POST /api/v1/payments/cash`):**
   - Allowed only if `franchise_settings.allow_cash_collection = true` and actor holds `payment.collect_cash` permission. Logs directly into franchise Cash Book (`income_entries`) with actor ID and receipt number.

### Payment Status Lifecycle
`Pending` → `Success` | `Failed` | `Cancelled`  
`Success` → `Partially Refunded` | `Refunded`

### Automatic Receipt Generation
Upon verified `Success`, the server atomically creates an immutable `receipts` record containing:
- Receipt Number (`DG-RCP-2026-000001`), Date/Time, Franchise Name & Code, Customer Name, Application / Token Reference.
- Clear line-item breakdown: **Official Application Fee** (listed separately) + **Service Charge** = **Total Paid** + Payment Mode & Verified Transaction Reference.

---

## 3. Official UTIITSL Fee Remittance Separation

- In **Mode 1 (PSA / Distributor Mode):**
  - Customer payment is recorded in `payments`.
  - Official UTIITSL fee remittance (paid through the authorized UTIITSL PSA portal / coupon / official payment channel) is recorded separately in `pan_payments` with `official_fee_amount`, `official_fee_ref`, `official_fee_paid_at`, and `official_fee_status`.
- In **Mode 2 (Future Direct API Mode):**
  - Direct official fee collection or API settlement will only be activated if UTIITSL grants written authorization and technical integration specifications.

---

## 4. Automated Commission Engine (`commission.service.ts`)

### Rule Priority Resolution (No Hardcoded Splits)
When a payment reaches verified `Success`, the commission engine evaluates active rules in `pan_commission_rules` where `effective_from <= payment_date` and `(effective_to IS NULL OR effective_to >= payment_date)`, ordered by specificity & `priority`:
1. **Promotional / Franchise + Service Specific Rule** (highest priority)
2. **Franchise-Specific Default Rule**
3. **Service-Specific Global Rule**
4. **Organization Default Rule** (fallback)

### Supported Rule Types
- **Fixed Commission:** Flat ₹ amount per completed/paid application.
- **Percentage Commission:** % of `service_charge_amount` (never % of official govt fee).
- **Hybrid:** Fixed base + % bonus.
- **Staff Incentive (Optional):** Separate trackable incentive credited to `assigned_staff_id` without distorting franchise/HO split.

### Duplicate Prevention & Refund Reversal Guarantees
- **Idempotency:** `pan_commission_ledger` enforces `UNIQUE(payment_id, entry_kind)` for `'credit'` entries, making double-crediting impossible even if both client verify and webhook arrive simultaneously.
- **Refund Adjustment:** When an authorized `Full` or `Partial` refund is processed in `pan_refunds`:
  - The server calculates the proportional refund on `service_charge_amount`.
  - Automatically inserts an immutable negative **`refund_reversal`** entry in `pan_commission_ledger` (reversing both `franchise_share` and `ho_share` proportionally).
  - If the original commission was already settled in a past payout, the negative reversal automatically carries forward as a deduction in the next settlement cycle!

---

## 5. Settlement Models & Payout Workflow

Head Office configures each franchise's active model in `franchise_settings.settlement_model`:

```mermaid
flowchart LR
    M1["Model 1: Central Collection\n(Customer pays DIGITAL GRAMAM)\nHO settles Franchise Share → Franchise"]
    M2["Model 2: Automatic Split\n(Only if Gateway & Contract Support Split)\nGateway routes shares + Ledger reconciles"]
    M3["Model 3: Franchise Collection\n(Customer pays Franchise directly)\nFranchise settles HO Share → DIGITAL GRAMAM"]
```

### Settlement Lifecycle (`settlement_records`)
1. **Accrual:** Verified payments post `accrued` entries into `pan_commission_ledger`.
2. **Settlement Batch / Request:** Franchise Owner (or Accountant on schedule) generates a settlement request for a date range (`period_from` to `period_to`), locking eligible `accrued` commission rows and any `refund_reversal` deductions.
3. **Review & Approval:** Head Office Admin / Accountant reconciles `gross_commission - deductions = net_settlement_amount` and transitions status `requested` → `approved`.
4. **Payout & Reconciliation:** Once bank/UPI transfer completes, Accountant records `payout_reference` (UTR / NEFT / IMPS) and `payout_date`, transitioning status to `paid` and marking linked ledger rows `settled`.
5. **Immutable Audit:** Every approval, rejection, and payout writes to `financial_audit_logs` and notifies the Franchise Owner.
