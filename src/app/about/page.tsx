import React from "react";
import Link from "next/link";
import { Building2, ShieldCheck, Users, Globe } from "lucide-react";
import { HQ_INFO } from "@/lib/constants";

export const metadata = {
  title: "About Us | DIGITAL GRAMAM PRIVATE LIMITED",
};

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-8">
      <div className="bg-gradient-to-br from-[#001f5c] via-[#003da5] to-[#009e49] text-white rounded-3xl p-8 sm:p-10 space-y-3">
        <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
          DIGITAL GRAMAM PRIVATE LIMITED
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold">
          Empowering Kerala&apos;s Citizens &amp; Digital Entrepreneurs
        </h1>
        <p className="text-sm sm:text-base text-blue-100 max-w-2xl">
          Founded at {HQ_INFO.addressEn} by {HQ_INFO.ownerEn}, DIGITAL GRAMAM PRIVATE LIMITED operates a transparent, multi-tenant digital service, UTI PAN assistance, printing, and franchise partner network across Kerala.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          {
            icon: Globe,
            title: "Unified Digital Access",
            desc: "e-District, K-SMART, Revenue, Utility Bills, Passport, PAN & Printing services delivered reliably at neighborhood centers.",
          },
          {
            icon: Building2,
            title: "Scalable Franchise Network",
            desc: "Turnkey SaaS software, daily token queues, verified payments, transparent commissions & HQ wholesale printing support.",
          },
          {
            icon: ShieldCheck,
            title: "Privacy & Financial Integrity",
            desc: "Strict tenant isolation, explicit customer consent for PAN/ID services, and transparent separation of official fees vs service charges.",
          },
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.title} className="bg-white rounded-2xl p-6 border border-blue-900/10 shadow-sm space-y-2">
              <Icon className="w-7 h-7 text-[#009e49]" />
              <h2 className="font-extrabold text-base text-[#001f5c]">{c.title}</h2>
              <p className="text-xs text-slate-600 leading-relaxed">{c.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/franchise"
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm inline-flex items-center gap-2"
        >
          <Users className="w-4 h-4" /> Explore Franchise Opportunities
        </Link>
        <Link
          href="/contact"
          className="px-6 py-3 rounded-xl bg-white border border-slate-300 text-[#001f5c] font-extrabold text-sm"
        >
          Contact Head Office
        </Link>
      </div>
    </div>
  );
}
