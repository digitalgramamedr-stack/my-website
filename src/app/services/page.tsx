import React from "react";
import Link from "next/link";
import { SERVICE_CATEGORIES_LIST } from "@/lib/saas/rbac";
import { CheckCircle2 } from "lucide-react";

export const metadata = {
  title: "Services | DIGITAL GRAMAM PRIVATE LIMITED",
};

export default function PublicServicesPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-12 space-y-8">
      <div>
        <span className="text-xs font-extrabold text-[#009e49] uppercase">
          CITIZEN, PAN &amp; DIGITAL CENTER SERVICES
        </span>
        <h1 className="text-3xl font-extrabold text-[#001f5c] mt-1">
          Our Services — DIGITAL GRAMAM CSC
        </h1>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">
          Every DIGITAL GRAMAM center delivers citizen online form assistance, authorized UTI PAN applications, printing, lamination, PVC ID cards, and utility bill payments with transparent receipts.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SERVICE_CATEGORIES_LIST.map((cat) => (
          <div
            key={cat}
            className="bg-white rounded-2xl p-5 border border-blue-900/10 shadow-sm flex items-start gap-3"
          >
            <CheckCircle2 className="w-5 h-5 text-[#009e49] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-extrabold text-sm text-[#001f5c]">{cat}</h2>
              <p className="text-xs text-slate-500 mt-1">
                Available across authorized DIGITAL GRAMAM franchise centers with live status tracking.
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/branches"
          className="px-5 py-3 rounded-xl bg-[#003da5] text-white font-extrabold text-sm"
        >
          Find Nearest Branch
        </Link>
        <Link
          href="/customer-login"
          className="px-5 py-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 font-extrabold text-sm"
        >
          Customer Portal Login
        </Link>
      </div>
    </div>
  );
}
