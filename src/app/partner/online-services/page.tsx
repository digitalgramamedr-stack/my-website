"use client";

import React from "react";
import Link from "next/link";
import { Globe, Wallet } from "lucide-react";
import PortalLauncherGrid from "@/components/dashboard/PortalLauncherGrid";

export default function PartnerOnlineServicesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold text-[#009e49] uppercase inline-flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5" /> ONLINE SERVICES • ഓൺലൈൻ സർവീസുകൾ
          </span>
          <h2 className="text-2xl font-extrabold text-[#001f5c] mt-0.5">
            All Government &amp; Utility Portals
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            വരുമാന സർട്ടിഫിക്കറ്റ് (e-District), K-SMART, ഭൂനികുതി (ReLIS), കുടിക്കടം (PEARL), ആധാർ,
            പാൻ, റേഷൻ കാർഡ്, പാസ്പോർട്ട്, MVD, KSEB/KWA ബില്ലുകൾ എന്നിവയുടെ ഔദ്യോഗിക സൈറ്റുകൾ.
          </p>
        </div>

        <Link
          href="/dashboard/center/wallet"
          className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-emerald-100"
        >
          <Wallet className="w-4 h-4 text-[#009e49]" /> Open Center Wallet (UPI)
        </Link>
      </div>

      <PortalLauncherGrid />
    </div>
  );
}
