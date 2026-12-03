"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  Wallet,
  Search,
  Globe,
  Sparkles,
  X,
} from "lucide-react";
import {
  FRANCHISE_PORTALS,
  QUICK_SERVICE_SHORTCUTS,
  type PortalCategory,
  type PortalLinkItem,
} from "@/lib/saas/portals";

interface PortalLauncherGridProps {
  compact?: boolean;
}

const CATEGORY_TABS: {
  id: "all" | PortalCategory;
  labelEn: string;
  labelMl: string;
}[] = [
  { id: "all", labelEn: "All Services", labelMl: "എല്ലാ സർവീസുകളും" },
  {
    id: "certificates",
    labelEn: "e-District, K-SMART & Ration",
    labelMl: "ഇ-ഡിസ്ട്രിക്ട്, കെ-സ്മാർട്ട് & റേഷൻ",
  },
  { id: "revenue", labelEn: "Revenue & Land", labelMl: "റവന്യൂ & രജിസ്ട്രേഷൻ" },
  {
    id: "identity_pan",
    labelEn: "PAN, Aadhaar, Passport & MVD",
    labelMl: "പാൻ, ആധാർ, പാസ്പോർട്ട് & MVD",
  },
  { id: "utility", labelEn: "Utility Bills", labelMl: "ബില്ലുകൾ (KSEB/KWA/LPG)" },
  {
    id: "welfare_police",
    labelEn: "Police, Pension & Health",
    labelMl: "പോലീസ്, പെൻഷൻ & ഹെൽത്ത്",
  },
  {
    id: "edu_business",
    labelEn: "Edu, PSC, MSME & PF",
    labelMl: "സ്കോളർഷിപ്പ്, PSC, MSME & PF",
  },
];

function PortalThumbnail({ item }: { item: PortalLinkItem }) {
  const [faviconFailed, setFaviconFailed] = useState(false);
  const faviconUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(
    item.domain
  )}&sz=128`;

  return (
    <div
      className={`relative aspect-[16/9] w-full bg-gradient-to-br ${item.gradient} overflow-hidden`}
    >
      {/* Portal Banner Photo */}
      <img
        src={item.thumbnail}
        alt={`${item.nameEn} — ${item.nameMl}`}
        loading="lazy"
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
      />

      {/* Subtle top & bottom contrast gradients for crisp badge legibility */}
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-slate-950/25 pointer-events-none" />

      {/* Top Row: Official Portal Icon + Badge */}
      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2 z-10">
        <div className="w-9 h-9 rounded-xl bg-white/95 backdrop-blur-xs shadow-md border border-white flex items-center justify-center overflow-hidden p-1.5 shrink-0">
          {!faviconFailed ? (
            <img
              src={faviconUrl}
              alt={`${item.nameEn} icon`}
              className="w-full h-full object-contain"
              onError={() => setFaviconFailed(true)}
            />
          ) : (
            <Globe className="w-4 h-4 text-[#003da5]" />
          )}
        </div>

        {item.badge && (
          <span className="px-2.5 py-0.5 rounded-full bg-white/95 text-[#001f5c] text-[10px] font-extrabold shadow-sm">
            {item.badge}
          </span>
        )}
      </div>

      {/* Bottom Row: Official Domain + Short Code */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-end justify-between gap-2 z-10">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/55 backdrop-blur-xs text-[10px] font-bold text-emerald-200 max-w-full truncate">
            <Globe className="w-3 h-3 shrink-0" />
            <span className="truncate">{item.domain}</span>
          </div>
        </div>
        <span className="w-7 h-7 rounded-full bg-white/90 text-[#001f5c] flex items-center justify-center shadow shrink-0 group-hover:bg-[#009e49] group-hover:text-white transition">
          <ExternalLink className="w-3.5 h-3.5" />
        </span>
      </div>
    </div>
  );
}

export default function PortalLauncherGrid({ compact = false }: PortalLauncherGridProps) {
  const [activeCat, setActiveCat] = useState<"all" | PortalCategory>("all");
  const [search, setSearch] = useState("");

  const filtered = FRANCHISE_PORTALS.filter((p) => {
    const matchCat = activeCat === "all" || p.category === activeCat;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      p.nameEn.toLowerCase().includes(q) ||
      p.nameMl.toLowerCase().includes(q) ||
      p.descriptionMl.toLowerCase().includes(q) ||
      p.shortCode.toLowerCase().includes(q) ||
      p.domain.toLowerCase().includes(q) ||
      p.categoryLabelMl.toLowerCase().includes(q) ||
      p.serviceTags.some((t) => t.toLowerCase().includes(q));
    return matchCat && matchQ;
  });

  const displayItems =
    compact && activeCat === "all" && !search ? filtered.slice(0, 8) : filtered;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-extrabold text-[#009e49] uppercase">
            ONLINE SERVICES • എല്ലാ ഗവൺമെന്റ് &amp; യൂട്ടിലിറ്റി പോർട്ടലുകളും ({FRANCHISE_PORTALS.length})
          </span>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#001f5c]">
            e-District, K-SMART, Revenue, Aadhaar, PAN, Utility Bills &amp; More
          </h2>
        </div>

        {compact && (
          <Link
            href="/dashboard/center/online-services"
            className="px-3.5 py-2 rounded-xl bg-blue-50 text-[#003da5] text-xs font-extrabold hover:bg-[#003da5] hover:text-white transition"
          >
            Open All {FRANCHISE_PORTALS.length} Online Services →
          </Link>
        )}
      </div>

      {/* Popular Service Quick-Jump Chips */}
      <div className="bg-white rounded-2xl p-3.5 border border-blue-900/10 shadow-xs space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] font-extrabold text-[#001f5c] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#009e49]" />
            <span>വേഗത്തിലുള്ള സേവനങ്ങൾ (Quick Direct Links — ക്ലിക്ക് ചെയ്ത് തുറക്കാം):</span>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ഉദാ: വരുമാനം, Income, K-SMART, KSEB, PAN..."
              className="w-full pl-9 pr-8 py-1.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-semibold focus:outline-none focus:border-[#009e49]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_SERVICE_SHORTCUTS.map((sc) => (
            <a
              key={sc.labelMl}
              href={sc.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-[11px] font-extrabold text-[#001f5c] hover:bg-[#009e49] hover:text-white hover:border-[#009e49] transition"
            >
              <span>{sc.labelMl}</span>
              <span className="opacity-70 text-[10px]">({sc.portalName})</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          ))}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {CATEGORY_TABS.map((tab) => {
          const count =
            tab.id === "all"
              ? FRANCHISE_PORTALS.length
              : FRANCHISE_PORTALS.filter((p) => p.category === tab.id).length;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveCat(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition inline-flex items-center gap-1.5 ${
                activeCat === tab.id
                  ? "bg-gradient-to-r from-[#003da5] to-[#009e49] text-white shadow-sm"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-blue-50"
              }`}
            >
              <span>{tab.labelMl}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                  activeCat === tab.id ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Portal Photo Cards Grid */}
      {displayItems.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 border border-slate-200 text-center space-y-2">
          <p className="text-sm font-bold text-slate-600">
            &ldquo;{search}&rdquo; എന്ന തിരയലിൽ പോർട്ടലുകൾ ഒന്നും കണ്ടെത്തിയില്ല.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setActiveCat("all");
            }}
            className="px-4 py-2 rounded-xl bg-[#003da5] text-white text-xs font-extrabold"
          >
            Show All {FRANCHISE_PORTALS.length} Portals
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {displayItems.map((portal) => (
            <div
              key={portal.id}
              className="group bg-white rounded-2xl border border-blue-900/10 shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-[#009e49] transition flex flex-col justify-between overflow-hidden"
            >
              <a
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block"
              >
                <PortalThumbnail item={portal} />
                <div className="p-4 space-y-2">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wide text-[#009e49]">
                      {portal.categoryLabelMl}
                    </div>
                    <h3 className="font-extrabold text-sm text-[#001f5c] group-hover:text-[#003da5] transition leading-snug mt-0.5">
                      {portal.nameEn}
                    </h3>
                    <p className="text-xs font-bold text-emerald-700 mt-0.5 leading-snug">
                      {portal.nameMl}
                    </p>
                  </div>

                  <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-3">
                    {portal.descriptionMl}
                  </p>

                  {/* Service Tags */}
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {portal.serviceTags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </a>

              <div className="px-4 pb-4 pt-1 flex gap-2">
                <a
                  href={portal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2 px-3 rounded-xl bg-slate-900 text-white text-xs font-extrabold text-center hover:bg-[#003da5] transition inline-flex items-center justify-center gap-1.5"
                >
                  <span>Open Site</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                {portal.walletFee && (
                  <Link
                    href={`/dashboard/center/wallet?service=${portal.id}`}
                    className="py-2 px-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-extrabold hover:bg-emerald-600 hover:text-white transition inline-flex items-center gap-1"
                    title="Pay fee from Center Wallet"
                  >
                    <Wallet className="w-3.5 h-3.5" /> ₹{portal.walletFee}
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
