import React from "react";
import { HQ_INFO } from "@/lib/constants";

export const metadata = {
  title: "Privacy Policy | DIGITAL GRAMAM PRIVATE LIMITED",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-5 text-sm text-slate-700">
      <h1 className="text-3xl font-extrabold text-[#001f5c]">Privacy Policy</h1>
      <p className="text-xs text-slate-500">
        Effective Date: 2026 • Entity: DIGITAL GRAMAM PRIVATE LIMITED
      </p>
      <div className="bg-white rounded-3xl p-6 border border-blue-900/10 space-y-4 leading-relaxed">
        <p>
          <strong>1. Data Minimization &amp; Consent:</strong> DIGITAL GRAMAM PRIVATE LIMITED collects only the minimum personal information necessary to process citizen digital service requests, UTI PAN applications, token queues, and receipts. Explicit customer consent is recorded prior to PAN application processing.
        </p>
        <p>
          <strong>2. PAN &amp; Identity Document Protection:</strong> Identity documents uploaded for service processing are stored in private, encrypted cloud storage accessible strictly to authorized personnel via time-limited signed URLs. Temporary document copies are subject to scheduled secure deletion after application completion. Sensitive PAN/Aadhaar numbers are never shown on public displays or lobby token screens.
        </p>
        <p>
          <strong>3. Payment Security:</strong> We never store debit/credit card numbers, CVV codes, bank passwords, or UPI PINs. Online payments are verified server-side through authorized payment gateways.
        </p>
        <p>
          <strong>4. Multi-Tenant Isolation:</strong> Each franchise center&apos;s customer records are strictly isolated using database-level Row Level Security (RLS). Customers logging into the Customer Portal can access only their own records.
        </p>
        <p>
          <strong>5. Privacy Inquiries:</strong> Contact {HQ_INFO.email} or call {HQ_INFO.phoneDisplay}.
        </p>
      </div>
    </div>
  );
}
