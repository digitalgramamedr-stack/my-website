"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  Landmark,
  Zap,
  FileCheck2,
  CreditCard,
  Wallet,
  Search,
} from "lucide-react";
import { FRANCHISE_PORTALS, type PortalLinkItem } from "@/lib/saas/portals";

interface PortalLauncherGridProps {
  compact?: boolean;
}

const CATEGORY_TABS: {
  id: "all" | PortalLinkItem["category"];
  labelEn: string;
  labelMl: string;
}[] = [
  { id: "all", labelEn: "All Portals", labelMl: "എല്ലാ പോർട്ടലുകളും" },
  { id: "govt", labelEn: "e-District & K-SMART", labelMl: "ഇ-ഡിസ്ട്രിക്ട് & കെ-സ്മാർട്ട്" },
  { id: "revenue", labelEn: "Revenue Dept", labelMl: "റവന്യൂ വകുപ്പ്" },
  { id: "utility", labelEn: "Utility Bills", labelMl: "യൂട്ടിലിറ്റി ബില്ലുകൾ" },
  { id: "pan_wallet", labelEn: "PAN (Wallet)", labelMl: "പാൻ കാർഡ് (വാലറ്റ്)" },
];

function PortalThumbnail({ item }: { item: PortalLinkItem }) {
  const Icon =
    item.category === "utility"
      ? Zap
      : item.category === "revenue"
      ? Landmark
      : item.category === "pan_wallet"
      ? CreditCard
      : FileCheck2;

  return (
    <div
      className={`relative h-28 w-full rounded-t-2xl bg-gradient-to-br ${item.gradient} p-4 flex flex-col justify-between overflow-hidden`}
    >
      {/* Decorative watermark circles */}
      <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-white/10" />
      <div className="absolute -left-4 -bottom-8 w-20 h-20 rounded-full bg-white/10" />

      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-xs border border-white/30 flex items-center justify-center text-white shadow-sm">
          <Icon className="w-5 h-5" />
        </div>
        {item.badge && (
          <span className="px-2.5 py-0.5 rounded-full bg-white text-slate-900 text-[10px] font-extrabold shadow-xs">
            {item.badge}
          </span>
        )}
      </div>

      <div className="relative z-10 flex items-end justify-between gap-2">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-white/80">
            {item.categoryLabelMl}
          </div>
          <div className="text-lg font-extrabold tracking-tight text-white leading-tight">
            {item.shortCode}
          </div>
        </div>
        <span className="w-7 h-7 rounded-full bg-white/20 text-white flex items-center justify-center">
          <ExternalLink className="w-3.5 h-3.5" />
        </span>
      </div>
    </div>
  );
}

export default function PortalLauncherGrid({ compact = false }: PortalLauncherGridProps) {
  const [activeCat, setActiveCat] = useState<"all" | PortalLinkItem["category"]>("all");
  const [search, setSearch] = useState("");

  const filtered = FRANCHISE_PORTALS.filter((p) => {
    const matchCat = activeCat === "all" || p.category === activeCat;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      p.nameEn.toLowerCase().includes(q) ||
      p.nameMl.toLowerCase().includes(q) ||
      p.descriptionMl.toLowerCase().includes(q) ||
      p.shortCode.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  const displayItems = compact && activeCat === "all" && !search ? filtered.slice(0, 8) : filtered;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-extrabold text-[#009e49] uppercase">
            DIRECT GOVERNMENT &amp; UTILITY PORTALS • നേരിട്ടുള്ള പോർട്ടൽ ലിങ്കുകൾ
          </span>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#001f5c]">
            e-District, K-SMART, Revenue, Utility Bills &amp; PAN Portals
          </h2>
        </div>

        {compact && (
          <Link
            href="/dashboard/center/portals"
            className="text-xs font-extrabold text-[#003da5] hover:underline"
          >
            View All {FRANCHISE_PORTALS.length} Portals →
          </Link>
        )}
      </div>

      {/* Category Filter Pills + Search */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveCat(tab.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${
                activeCat === tab.id
                  ? "bg-gradient-to-r from-[#003da5] to-[#009e49] text-white shadow-sm"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-blue-50"
              }`}
            >
              {tab.labelMl}
            </button>
          ))}
        </div>

        {!compact && (
          <div className="relative sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="പോർട്ടൽ തിരയുക..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:outline-none focus:border-[#009e49]"
            />
          </div>
        )}
      </div>

      {/* Portal Thumbnail Cards Grid */}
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
              <div className="p-4">
                <h3 className="font-extrabold text-sm text-[#001f5c] group-hover:text-[#009e49] transition">
                  {portal.nameEn}
                </h3>
                <p className="text-xs font-bold text-emerald-700 mt-0.5">{portal.nameMl}</p>
                <p className="text-[11px] text-slate-600 mt-1.5 leading-relaxed">
                  {portal.descriptionMl}
                </p>
              </div>
            </a>

            <div className="px-4 pb-4 pt-1 flex gap-2">
              <a
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2 px-3 rounded-xl bg-slate-900 text-white text-xs font-extrabold text-center hover:bg-[#003da5] transition inline-flex items-center justify-center gap-1.5"
              >
                <span>Open Portal</span>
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
    </div>
  );
}
