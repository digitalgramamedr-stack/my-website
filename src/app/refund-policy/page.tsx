import React from "react";
import { HQ_INFO } from "@/lib/constants";

export const metadata = {
  title: "Refund & Cancellation Policy | DIGITAL GRAMAM PRIVATE LIMITED",
};

export default function RefundPolicyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-5 text-sm text-slate-700">
      <h1 className="text-3xl font-extrabold text-[#001f5c]">Refund &amp; Cancellation Policy</h1>
      <div className="bg-white rounded-3xl p-6 border border-blue-900/10 space-y-4 leading-relaxed">
        <p>
          <strong>1. Before Official Submission:</strong> If a service or PAN application is cancelled prior to submission on the official government / UTIITSL portal, the eligible customer amount (full or partial per processing stage) may be refunded after Head Office / Accountant verification.
        </p>
        <p>
          <strong>2. After Official Portal Submission:</strong> Statutory government fees and official UTIITSL fees already remitted to government portals are non-refundable unless refunded by the issuing authority.
        </p>
        <p>
          <strong>3. Refund Timeline &amp; Commission Adjustment:</strong> Approved online refunds are processed back to the original payment source within 5–7 business days, and associated franchise commissions are automatically reversed in the auditable ledger.
        </p>
        <p>
          <strong>4. Refund Requests:</strong> Submit a ticket via the Customer Portal or contact {HQ_INFO.email}.
        </p>
      </div>
    </div>
  );
}
