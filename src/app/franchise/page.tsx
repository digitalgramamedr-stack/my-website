import React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Sparkles,
  Building2,
  Printer,
  GraduationCap,
  Wallet,
  ShieldCheck,
  MessageCircle,
  Phone,
} from "lucide-react";
import { FRANCHISE_PLANS, HQ_INFO } from "@/lib/constants";
import FranchiseApplicationForm from "@/components/FranchiseApplicationForm";

export const metadata = {
  title: "Franchise Opportunity (ഫ്രാഞ്ചൈസി തുടങ്ങാം) | Digital Gramam CSC",
  description:
    "Start your own Digital Gramam CSC & DigiPrint Franchise in Kerala. Basic Partner Plan ₹6,999 & Complete Startup Plan ₹14,999 with 5-day training and ₹1,000 wallet credit.",
};

export default function FranchisePage() {
  const highlights = [
    {
      icon: Building2,
      titleMl: "അംഗീകൃത ബ്രാൻഡ് & ലിസ്റ്റിംഗ്",
      titleEn: "Trusted Kerala CSC Brand",
      desc: "digitalgramam.in വെബ്സൈറ്റിൽ നിങ്ങളുടെ ശാഖയുടെ ഔദ്യോഗിക ലിസ്റ്റിംഗും ബ്രാൻഡ് സർട്ടിഫിക്കറ്റും.",
    },
    {
      icon: Printer,
      titleMl: "ഹോൾസെയിൽ B2B പ്രിന്റിംഗ്",
      titleEn: "Edakkalathur HQ Production",
      desc: "പ്രിന്റർ വാങ്ങാതെ തന്നെ PVC കാർഡുകൾ (₹35), സ്കൂൾ ഐഡി, റബ്ബർ സ്റ്റാമ്പ്, ഫ്രെയിമുകൾ എന്നിവ HQ-ൽ നിന്ന് പ്രിന്റ് ചെയ്ത് വാങ്ങാം.",
    },
    {
      icon: GraduationCap,
      titleMl: "5 ദിവസത്തെ പ്രായോഗിക പരിശീലനം",
      titleEn: "Practical CSC + DTP Training",
      desc: "K-Smart, e-District, സ്കോളർഷിപ്പ്, MVD, DTP, ഫോട്ടോഷോപ്പ് എന്നിവയിൽ നേരിട്ടുള്ള പരിശീലനം.",
    },
    {
      icon: Wallet,
      titleMl: "സ്മാർട്ട് പാർട്ണർ വാലറ്റ് & ഡാഷ്‌ബോർഡ്",
      titleEn: "Digital Partner Portal",
      desc: "പാർട്ണർ പോർട്ടലിലൂടെ ഒറ്റ ക്ലിക്കിൽ HQ-ലേക്ക് പ്രിന്റ് അയക്കാനും കൊറിയർ ട്രാക്ക് ചെയ്യാനും സൗകര്യം.",
    },
  ];

  return (
    <div className="pb-16">
      {/* Bilingual Promotional Hero */}
      <section className="bg-gradient-to-br from-[#001f5c] via-[#003da5] to-[#009e49] text-white py-14 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 text-center max-w-4xl">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/15 border border-white/25 text-amber-300 text-xs font-extrabold mb-4">
            <Sparkles className="w-4 h-4" />
            <span>KERALA FRANCHISE &amp; B2B PARTNER NETWORK</span>
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight mb-4">
            നിങ്ങളുടെ നാട്ടിൽ സ്വന്തമായി ഒരു{" "}
            <span className="text-amber-300">ഡിജിറ്റൽ ഗ്രാമം CSC</span> തുടങ്ങാം!
          </h1>
          <p className="text-base sm:text-lg text-blue-100 leading-relaxed mb-8">
            Launch your own profitable Citizen Service Center, DTP Studio &amp; DigiPrint Outlet
            with complete technical backing, wholesale B2B printing, and training from{" "}
            <strong>Digital Gramam Edakkalathur HQ, Thrissur</strong>.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href="#packages"
              className="px-6 py-3.5 rounded-2xl bg-amber-400 text-[#001f5c] font-extrabold text-sm shadow-lg hover:bg-amber-300 transition"
            >
              ഫ്രാഞ്ചൈസി പ്ലാനുകൾ കാണുക (View Plans)
            </a>
            <a
              href="#apply-form"
              className="px-6 py-3.5 rounded-2xl bg-white text-[#001f5c] font-extrabold text-sm shadow-lg hover:bg-emerald-50 transition"
            >
              ഇപ്പോൾ അപേക്ഷിക്കുക (Apply Online)
            </a>
            <a
              href={`https://wa.me/${HQ_INFO.whatsapp}?text=${encodeURIComponent(
                "നമസ്കാരം, ഡിജിറ്റൽ ഗ്രാമം ഫ്രാഞ്ചൈസി വിവരങ്ങൾ അറിയാൻ ആഗ്രഹിക്കുന്നു."
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3.5 rounded-2xl bg-emerald-500 text-white font-extrabold text-sm border border-emerald-300 hover:bg-emerald-600 transition inline-flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" /> WhatsApp HQ
            </a>
          </div>
        </div>
      </section>

      {/* Key Benefits Grid */}
      <section className="max-w-7xl mx-auto px-4 -mt-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {highlights.map((h) => {
            const Icon = h.icon;
            return (
              <div
                key={h.titleEn}
                className="bg-white rounded-2xl p-5 shadow-md border border-blue-900/10"
              >
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#003da5] to-[#009e49] text-white flex items-center justify-center mb-3">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-extrabold text-[#001f5c] text-sm">{h.titleMl}</h3>
                <p className="text-[11px] font-bold text-[#009e49] mb-1.5">{h.titleEn}</p>
                <p className="text-xs text-slate-600 leading-relaxed">{h.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Two Franchise Packages */}
      <section id="packages" className="max-w-7xl mx-auto px-4 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-block px-4 py-1 rounded-full bg-blue-50 text-[#003da5] text-xs font-extrabold mb-2">
            TRANSPARENT FRANCHISE PACKAGES
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-[#001f5c]">
            നിങ്ങൾക്ക് അനുയോജ്യമായ <span className="gradient-text">ഫ്രാഞ്ചൈസി പ്ലാൻ</span> തിരഞ്ഞെടുക്കൂ
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {FRANCHISE_PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-3xl p-7 sm:p-8 flex flex-col justify-between transition ${
                plan.highlight
                  ? "bg-gradient-to-b from-white via-emerald-50/40 to-blue-50/40 border-2 border-[#009e49] shadow-xl relative"
                  : "bg-white border-2 border-slate-200 shadow-md"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                      plan.highlight
                        ? "bg-gradient-to-r from-[#003da5] to-[#009e49] text-white"
                        : "bg-blue-50 text-[#003da5]"
                    }`}
                  >
                    {plan.badge}
                  </span>
                  <ShieldCheck className="w-6 h-6 text-[#009e49]" />
                </div>

                <h3 className="text-2xl font-extrabold text-[#001f5c]">{plan.titleEn}</h3>
                <p className="text-sm font-bold text-[#009e49] mb-4">{plan.titleMl}</p>

                <div className="flex items-baseline gap-2 pb-5 mb-5 border-b border-slate-200">
                  <span className="text-4xl font-extrabold text-[#001f5c]">{plan.price}</span>
                  <span className="text-xs font-bold text-slate-500">{plan.gstNote}</span>
                </div>

                <ul className="space-y-3 mb-8">
                  {plan.features.map((feat) => (
                    <li key={feat.en} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2 className="w-5 h-5 text-[#009e49] shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold text-slate-800">{feat.en}</div>
                        <div className="text-xs text-slate-500">{feat.ml}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <a
                href="#apply-form"
                className={`w-full py-3.5 rounded-2xl font-extrabold text-sm text-center transition ${
                  plan.highlight
                    ? "bg-gradient-to-r from-[#003da5] to-[#009e49] text-white shadow-lg hover:opacity-95"
                    : "bg-[#001f5c] text-white hover:bg-[#003da5]"
                }`}
              >
                {plan.titleEn} തിരഞ്ഞെടുക്കുക (Apply Now)
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Application Form + HQ Support Box */}
      <section className="max-w-5xl mx-auto px-4">
        <FranchiseApplicationForm />

        <div className="mt-8 bg-[#001f5c] text-white rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h4 className="font-extrabold text-lg">
              സംശയങ്ങളുണ്ടോ? എടക്കളത്തൂർ ഹെഡ് ഓഫീസുമായി നേരിട്ട് സംസാരിക്കാം!
            </h4>
            <p className="text-xs sm:text-sm text-blue-200">
              {HQ_INFO.ownerMl} ({HQ_INFO.ownerEn}) • {HQ_INFO.addressMl}
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <a
              href={`tel:${HQ_INFO.phone}`}
              className="px-4 py-2.5 rounded-xl bg-white text-[#001f5c] font-extrabold text-xs inline-flex items-center gap-1.5"
            >
              <Phone className="w-4 h-4" /> {HQ_INFO.phoneDisplay}
            </a>
            <Link
              href="/branches"
              className="px-4 py-2.5 rounded-xl bg-emerald-500 text-white font-extrabold text-xs"
            >
              View Active Branches
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
