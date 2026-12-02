"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Phone,
  MessageCircle,
  Mail,
  MapPin,
  Sparkles,
  Building2,
  X,
  ArrowRight,
  Clock,
  Globe,
  ShieldCheck,
} from "lucide-react";
import { SERVICES_CATEGORIES, DIGIPRINT_ITEMS } from "@/lib/services-data";
import { HQ_INFO } from "@/lib/constants";
import BranchLocator from "@/components/BranchLocator";

export default function HomeClient() {
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [selectedServiceId, setSelectedServiceId] = useState<string>("");
  const [dpModalOpen, setDpModalOpen] = useState<boolean>(false);

  const allServicesFlat = useMemo(() => {
    return SERVICES_CATEGORIES.flatMap((cat) =>
      cat.subcategories.flatMap((sub) =>
        sub.items.map((item) => ({
          ...item,
          categoryId: cat.id,
          categoryTitle: cat.title,
        }))
      )
    );
  }, []);

  const dropdownServices = useMemo(() => {
    if (selectedCat === "digiprint") return [];
    if (selectedCat === "all") return allServicesFlat;
    return allServicesFlat.filter((s) => s.categoryId === selectedCat);
  }, [allServicesFlat, selectedCat]);

  const selectedService = useMemo(() => {
    if (!selectedServiceId) return null;
    const srv = allServicesFlat.find((s) => s.id === selectedServiceId);
    if (srv) return { kind: "service" as const, data: srv };
    const dp = DIGIPRINT_ITEMS.find((d) => d.id === selectedServiceId);
    if (dp) return { kind: "digiprint" as const, data: dp };
    return null;
  }, [allServicesFlat, selectedServiceId]);

  return (
    <div className="relative overflow-x-hidden">
      {/* Hero Section */}
      <section className="pt-8 pb-14 bg-gradient-to-b from-white via-[#f4f8fd] to-[#f4f8fd]">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-300/60 text-[#009e49] text-xs font-extrabold">
              <ShieldCheck className="w-4 h-4" />
              <span>വേഗത്തിലും കൃത്യതയിലും വിശ്വസ്തമായ ഡിജിറ്റൽ സേവനം</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#001f5c] leading-tight">
              സ്വാഗതം{" "}
              <span className="gradient-text whitespace-nowrap inline-block">
                ഡിജിറ്റൽ ഗ്രാമം CSC
              </span>
              യിലേക്ക്
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              റവന്യൂ വില്ലേജ് ഓഫീസ് (e-District), ഗ്രാമപഞ്ചായത്ത് കെ-സ്മാർട്ട് (K-SMART), ആധാർ,
              പാൻ കാർഡ്, പാസ്പോർട്ട്, റേഷൻ കാർഡ്, മോട്ടോർ വാഹന വകുപ്പ്, സ്കോളർഷിപ്പുകൾ,
              <strong> ഡിജി പ്രിന്റ് (DigiPrint)</strong>, കൂടാതെ കേരളത്തിലുടനീളം{" "}
              <strong>ഫ്രാഞ്ചൈസി &amp; B2B പ്രിന്റിംഗ് ശൃംഖലയും</strong>!
            </p>

            {/* Quick Document Dropdown Finder */}
            <div
              id="quick-finder"
              className="bg-white rounded-3xl p-5 sm:p-6 shadow-md border-2 border-emerald-500/25 relative overflow-hidden"
            >
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-[#009e49] via-[#003da5] to-[#ec4899]" />
              <div className="mb-4">
                <h2 className="text-base sm:text-lg font-extrabold text-[#001f5c]">
                  സേവനവും ആവശ്യമായ രേഖകളും തിരഞ്ഞെടുക്കുക (Document Finder)
                </h2>
                <p className="text-xs text-slate-500">
                  താഴെയുള്ള ഡ്രോപ്പ്-ഡൗണിൽ നിന്ന് സേവനം തിരഞ്ഞെടുത്താൽ ഉടൻ ആവശ്യമായ ഡോക്യുമെന്റുകൾ കാണാം
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#001f5c] mb-1">
                    1. സേവന വിഭാഗം (Category)
                  </label>
                  <select
                    value={selectedCat}
                    onChange={(e) => {
                      setSelectedCat(e.target.value);
                      setSelectedServiceId("");
                    }}
                    className="w-full rounded-xl border border-blue-900/20 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#009e49]"
                  >
                    <option value="all">എല്ലാ വിഭാഗങ്ങളും (All Categories)</option>
                    {SERVICES_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                    <option value="digiprint">ഡിജി പ്രിന്റ് (DigiPrint Custom Gifts)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#001f5c] mb-1">
                    2. സേവനം തിരഞ്ഞെടുക്കുക (Select Service)
                  </label>
                  <select
                    value={selectedServiceId}
                    onChange={(e) => setSelectedServiceId(e.target.value)}
                    className="w-full rounded-xl border border-blue-900/20 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#009e49]"
                  >
                    <option value="">-- ഒരു സേവനം തിരഞ്ഞെടുക്കുക --</option>
                    {dropdownServices.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.ml} ({s.en})
                      </option>
                    ))}
                    {(selectedCat === "all" || selectedCat === "digiprint") &&
                      DIGIPRINT_ITEMS.map((d) => (
                        <option key={d.id} value={d.id}>
                          [DigiPrint] {d.title} ({d.en})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {/* Selected Result Dropdown */}
              {selectedService && (
                <div className="mt-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-blue-50 border border-emerald-300 p-4 space-y-3">
                  {selectedService.kind === "service" ? (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-2 pb-2 border-b border-blue-900/10">
                        <div>
                          <h3 className="font-extrabold text-[#001f5c]">
                            {selectedService.data.ml}
                          </h3>
                          <p className="text-xs font-bold text-[#009e49]">
                            {selectedService.data.en}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                          <span className="px-2.5 py-1 rounded-full bg-white text-[#003da5] border border-blue-200 inline-flex items-center gap-1">
                            <Globe className="w-3 h-3" /> {selectedService.data.portal}
                          </span>
                          <span className="px-2.5 py-1 rounded-full bg-white text-slate-700 border border-slate-200 inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {selectedService.data.time}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600">{selectedService.data.desc}</p>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {selectedService.data.docs.map((doc) => (
                          <li
                            key={doc}
                            className="bg-white rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 flex items-start gap-2 shadow-sm"
                          >
                            <CheckCircle2 className="w-4 h-4 text-[#009e49] shrink-0 mt-0.5" />
                            <span>{doc}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <a
                          href={`https://wa.me/${HQ_INFO.whatsapp}?text=${encodeURIComponent(
                            `നമസ്കാരം ഡിജിറ്റൽ ഗ്രാമം CSC, "${selectedService.data.ml}" അപേക്ഷിക്കാൻ ആഗ്രഹിക്കുന്നു.`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition"
                        >
                          <MessageCircle className="w-4 h-4" /> വാട്സാപ്പ് വഴി അപേക്ഷിക്കുക
                        </a>
                        <a
                          href={`tel:${HQ_INFO.phone}`}
                          className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-white border border-blue-200 text-[#003da5] text-xs font-bold"
                        >
                          <Phone className="w-4 h-4" /> {HQ_INFO.phoneDisplay}
                        </a>
                      </div>
                    </>
                  ) : (
                    <>
                      <h3 className="font-extrabold text-[#001f5c]">
                        {selectedService.data.title} ({selectedService.data.en})
                      </h3>
                      <p className="text-xs text-slate-600">{selectedService.data.desc}</p>
                      <ul className="space-y-1.5">
                        {selectedService.data.reqs.map((r) => (
                          <li
                            key={r}
                            className="bg-white rounded-xl px-3 py-2 text-xs font-semibold flex items-center gap-2"
                          >
                            <CheckCircle2 className="w-4 h-4 text-[#009e49]" />
                            {r}
                          </li>
                        ))}
                      </ul>
                      <a
                        href={`https://wa.me/${HQ_INFO.whatsapp}?text=${encodeURIComponent(
                          `നമസ്കാരം DigiPrint, "${selectedService.data.title}" ഓർഡർ ചെയ്യാൻ താല്പര്യമുണ്ട്.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold w-full"
                      >
                        <MessageCircle className="w-4 h-4" /> വാട്സാപ്പിൽ ഫോട്ടോ അയച്ച് ഓർഡർ ചെയ്യുക
                      </a>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3">
              <Link
                href="/franchise"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm shadow-lg hover:opacity-95 transition"
              >
                <Building2 className="w-4 h-4" />
                <span>ഫ്രാഞ്ചൈസി തുടങ്ങാം (Start Franchise)</span>
              </Link>
              <button
                type="button"
                onClick={() => setDpModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white border-2 border-pink-400 text-[#001f5c] font-extrabold text-sm hover:bg-pink-50 transition"
              >
                <img src="/assets/digiprint-logo.png" alt="DigiPrint" className="h-6 w-auto" />
                <span>ഡിജി പ്രിന്റ് ഗാലറി</span>
              </button>
            </div>
          </div>

          {/* Right Hero Column: Logo Showcase + Franchise Quick Card + DigiPrint Launcher */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-gradient-to-br from-[#001f5c] via-[#003da5] to-[#009e49] rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-20 h-20 rounded-2xl bg-white p-2.5 shadow-lg shrink-0">
                  <img
                    src="/assets/dg-logo.png"
                    alt="Digital Gramam Logo"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400 text-[#001f5c] text-[11px] font-extrabold mb-1">
                    <Sparkles className="w-3 h-3" /> B2B FRANCHISE OPPORTUNITY
                  </span>
                  <h2 className="text-xl font-extrabold leading-snug">
                    സ്വന്തമായി ഒരു ഡിജിറ്റൽ ഗ്രാമം സെന്റർ തുടങ്ങാം!
                  </h2>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-blue-100 leading-relaxed mb-4">
                വെറും <strong>₹6,999 + GST</strong> മുതൽ അംഗീകൃത ഡിജിറ്റൽ ഗ്രാമം ഫ്രാഞ്ചൈസി!
                ഹോൾസെയിൽ PVC കാർഡ് പ്രിന്റിംഗ്, DTP ടെംപ്ലേറ്റുകൾ, 5 ദിവസത്തെ പരിശീലനം &amp; ₹1,000
                വാലറ്റ് ക്രെഡിറ്റ് (Startup Plan).
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/franchise"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-white text-[#001f5c] font-extrabold text-xs hover:bg-amber-300 transition"
                >
                  പ്ലാനുകൾ കാണുക <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/partner"
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-white/15 border border-white/30 text-white font-bold text-xs hover:bg-white/25 transition"
                >
                  Partner Login
                </Link>
              </div>
            </div>

            {/* DigiPrint Clickable Card */}
            <div
              onClick={() => setDpModalOpen(true)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && setDpModalOpen(true)}
              className="bg-gradient-to-br from-white via-emerald-50/50 to-pink-50/70 rounded-3xl p-5 border-2 border-pink-300/70 shadow-md hover:shadow-xl hover:-translate-y-1 transition cursor-pointer flex items-center gap-4"
            >
              <div className="w-24 h-24 rounded-2xl bg-white p-2 border border-emerald-200 shadow-sm shrink-0 flex items-center justify-center">
                <img
                  src="/assets/digiprint-logo.png"
                  alt="DigiPrint Logo"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#009e49] to-pink-500 text-white text-[10px] font-extrabold mb-1">
                  സബ് കാറ്റഗറി • ക്ലിക്ക് ചെയ്യൂ
                </span>
                <h3 className="font-extrabold text-[#001f5c] text-base">
                  DIGI PRINT (ഡിജി പ്രിന്റ്)
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  A4 ഫ്രെയിം, മിനി ഫ്രെയിം, പോളറോയിഡ്സ്, കീചെയിൻ, വാലറ്റ്സ്, സ്കൂൾ &amp; ഫെസ്റ്റിവൽ ഐഡി കാർഡ്സ്!
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Branch Locator Section Embedded on Home Page */}
      <BranchLocator compact />

      {/* Owner Profile Section */}
      <section className="py-12" id="owner-section">
        <div className="max-w-7xl mx-auto px-4">
          <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-lg border border-blue-900/10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-4 flex justify-center">
              <div className="relative w-64 rounded-3xl p-2 bg-gradient-to-br from-[#009e49] to-[#003da5] shadow-xl">
                <img
                  src="/assets/owner.jpg"
                  alt={HQ_INFO.ownerMl}
                  className="w-full h-72 object-cover object-top rounded-2xl"
                />
                <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-white border-2 border-[#009e49] px-4 py-1 rounded-full text-xs font-extrabold text-[#001f5c] whitespace-nowrap shadow">
                  Founder &amp; HQ Director
                </div>
              </div>
            </div>
            <div className="lg:col-span-8 space-y-4">
              <span className="inline-block px-3.5 py-1 rounded-full bg-emerald-50 text-[#009e49] text-xs font-extrabold">
                സ്ഥാപകനും ഉടമയും (Founder &amp; Owner)
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#001f5c]">
                {HQ_INFO.ownerMl}{" "}
                <span className="text-lg text-[#003da5]">({HQ_INFO.ownerEn})</span>
              </h2>
              <p className="text-sm font-bold text-[#009e49]">
                ഓണർ — ഡിജിറ്റൽ ഗ്രാമം CSC &amp; ഡിജി പ്രിന്റ് (എടക്കളത്തൂർ ഹെഡ് ഓഫീസ്, തൃശൂർ)
              </p>
              <p className="text-sm text-slate-600 leading-relaxed">
                സാധാരണക്കാർക്ക് സർക്കാർ ഓഫീസുകളിലെയും വിവിധ ഓൺലൈൻ പോർട്ടലുകളിലെയും സേവനങ്ങൾ
                അലച്ചിലില്ലാതെ വേഗത്തിൽ ലഭ്യമാക്കുക എന്ന ലക്ഷ്യത്തോടെയാണ് ഡിജിറ്റൽ ഗ്രാമം CSC
                പ്രവർത്തിക്കുന്നത്. കേരളത്തിലുടനീളം പുതിയ സംരംഭകർക്കായി ഫ്രാഞ്ചൈസി ശൃംഖലയും
                ഹോൾസെയിൽ B2B പ്രിന്റിംഗ് സൗകര്യവും ഞങ്ങൾ ഒരുക്കിയിട്ടുണ്ട്.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <a
                  href={`tel:${HQ_INFO.phone}`}
                  className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 hover:border-[#003da5] transition"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#003da5] text-white flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-500">കോൾ നമ്പർ</div>
                    <div className="text-sm font-extrabold text-[#001f5c]">
                      {HQ_INFO.phoneDisplay}
                    </div>
                  </div>
                </a>
                <a
                  href={`https://wa.me/${HQ_INFO.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 hover:border-[#009e49] transition"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-500">വാട്സാപ്പ്</div>
                    <div className="text-sm font-extrabold text-[#001f5c]">
                      {HQ_INFO.whatsappDisplay}
                    </div>
                  </div>
                </a>
                <a
                  href={`mailto:${HQ_INFO.email}`}
                  className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 hover:border-pink-400 transition"
                >
                  <div className="w-10 h-10 rounded-xl bg-pink-500 text-white flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-slate-500">ഇമെയിൽ</div>
                    <div className="text-xs sm:text-sm font-extrabold text-[#001f5c] truncate">
                      {HQ_INFO.email}
                    </div>
                  </div>
                </a>
                <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-500">HQ വിലാസം</div>
                    <div className="text-xs font-extrabold text-[#001f5c]">
                      എടക്കളത്തൂർ, തൃശൂർ - 680552
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DigiPrint Modal */}
      {dpModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDpModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 sm:p-6 bg-gradient-to-r from-emerald-50 via-pink-50 to-blue-50 border-b flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <img
                  src="/assets/digiprint-logo.png"
                  alt="DigiPrint"
                  className="w-16 h-16 rounded-2xl bg-white p-1.5 border border-emerald-400 object-contain"
                />
                <div>
                  <span className="text-[11px] font-extrabold text-[#009e49]">
                    DIGITAL GRAMAM INITIATIVE
                  </span>
                  <h3 className="text-lg sm:text-xl font-extrabold text-[#001f5c]">
                    ഡിജി പ്രിന്റ് (DIGI PRINT) — കസ്റ്റമൈസ്ഡ് പ്രിന്റിംഗ് &amp; ഗിഫ്റ്റിംഗ്
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDpModalOpen(false)}
                className="w-9 h-9 rounded-full bg-slate-200 hover:bg-red-500 hover:text-white flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {DIGIPRINT_ITEMS.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 p-4 flex flex-col justify-between hover:border-pink-400 hover:shadow-md transition"
                >
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-pink-50 text-pink-600 text-[10px] font-extrabold mb-2">
                      {item.tag}
                    </span>
                    <h4 className="font-extrabold text-[#001f5c] text-sm">{item.title}</h4>
                    <p className="text-[11px] font-bold text-[#009e49] mb-1.5">{item.en}</p>
                    <p className="text-xs text-slate-600 mb-3">{item.desc}</p>
                  </div>
                  <a
                    href={`https://wa.me/${HQ_INFO.whatsapp}?text=${encodeURIComponent(
                      `നമസ്കാരം DigiPrint, "${item.title}" ഓർഡർ ചെയ്യാൻ താല്പര്യമുണ്ട്.`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold text-center hover:bg-emerald-700"
                  >
                    വാട്സാപ്പിൽ ഓർഡർ ചെയ്യുക
                  </a>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
