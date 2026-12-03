# DIGITAL GRAMAM — Testing & Security Verification Report

**Date:** 2026-12-03  
**Entity:** DIGITAL GRAMAM PRIVATE LIMITED

## 1. Automated Test Suite Results (`npx vitest run`)
All 4 test suites (17 automated assertions) passed:
- `tests/rbac-and-isolation.test.ts` (4/4): Verified all 8 canonical roles (`super_admin`, `ho_admin`, `ho_staff`, `franchise_owner`, `franchise_manager`, `franchise_staff`, `accountant`, `customer`), legacy alias mapping, accounting denial for `franchise_staff`, dashboard denial for `customer`, and HTTP `403` rejection on cross-franchise data access attempts.
- `tests/pan-workflow.test.ts` (5/5): Verified configurable Forms 93/94/95/96/CR-01/CR-02, PAN/Aadhaar last-4 masking, mandatory customer consent gate before submission, mandatory official UTIITSL acknowledgement gate before `Submitted`, and Mode 1 PSA active / Mode 2 Direct API hard-disabled verification.
- `tests/token-privacy.test.ts` (3/3): Verified daily token formatting (`P-001`, `S-042`), staff queue transitions (`call`, `recall`, `start`, `complete`, `cancel`), and zero-PII public TV projection confirming `customer_name`, `customer_mobile`, `customer_id`, and `pan_application_id` are stripped before public broadcast.
- `tests/commission-payment.test.ts` (5/5): Verified strict separation of official pass-through fees (`₹350`) from DIGITAL GRAMAM commissionable service charge (`₹150`), rejection of mismatched totals, proportional full & partial refund commission reversals, promotional/franchise priority rule resolution, and constant-time HMAC-SHA256 Razorpay payment & webhook signature verification.

## 2. Security Audit Checklist Sign-Off
- [x] Zero hardcoded API secrets, Razorpay keys, or external UTIITSL passwords in repository.
- [x] Server-side authorization (`requirePermission`, `enforceFranchiseScope`) derives role & `franchise_id` from database (never trusts client JSON).
- [x] PostgreSQL RLS policies written for all multi-tenant tables (`008_rls_policies_and_indexes.sql`).
- [x] Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) enforced in `src/middleware.ts`.
- [x] Admin TOTP 2FA enrollment integrated via Supabase Auth MFA (`/dashboard/hq/settings`).
- [x] Zero real customer PII used in automated tests (clearly marked synthetic test fixtures only).
