import React from "react";

export const metadata = {
  title: "Terms & Conditions | DIGITAL GRAMAM PRIVATE LIMITED",
};

export default function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-5 text-sm text-slate-700">
      <h1 className="text-3xl font-extrabold text-[#001f5c]">Terms &amp; Conditions</h1>
      <div className="bg-white rounded-3xl p-6 border border-blue-900/10 space-y-4 leading-relaxed">
        <p>
          <strong>1. Scope of Platform:</strong> This platform is operated by DIGITAL GRAMAM PRIVATE LIMITED to manage authorized franchise digital service centers, customer applications, PAN assistance, printing, payments, and settlements.
        </p>
        <p>
          <strong>2. Official Fees vs. Service Charges:</strong> Statutory government fees and official UTIITSL PAN application fees are strictly pass-through payments collected on behalf of the applicable authority and are displayed separately from DIGITAL GRAMAM service charges on all receipts.
        </p>
        <p>
          <strong>3. Authorized Channels Only:</strong> Franchise operators must submit PAN and government applications strictly through authorized official portals and record verified acknowledgement numbers. Misuse, unauthorized scraping, or sharing of credentials results in immediate franchise suspension.
        </p>
        <p>
          <strong>4. Intellectual Property:</strong> All custom software, branding, workflows, and documentation remain the exclusive property of DIGITAL GRAMAM PRIVATE LIMITED.
        </p>
      </div>
    </div>
  );
}
