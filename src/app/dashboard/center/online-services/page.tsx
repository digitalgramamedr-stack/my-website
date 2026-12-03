"use client";

import React from "react";
import Link from "next/link";
import { Wallet, FileSpreadsheet, Globe } from "lucide-react";
import PortalLauncherGrid from "@/components/dashboard/PortalLauncherGrid";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";

export default function CenterOnlineServicesPage() {
  const { center } = useSaaSAuth();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold text-[#009e49] uppercase inline-flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5" /> FRANCHISE ONLINE SERVICES DIRECTORY • ഓൺലൈൻ സർവീസുകൾ
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#001f5c] mt-0.5">
            Online Services — All Government &amp; Utility Portals
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            വരുമാന സർട്ടിഫിക്കറ്റ് (e-District), K-SMART, ഭൂനികുതി (ReLIS), കുടിക്കടം (PEARL), ആധാർ, പാൻ,
            റേഷൻ കാർഡ്, പാസ്പോർട്ട്, MVD, KSEB/KWA ബില്ലുകൾ എന്നിവയുടെ ഔദ്യോഗിക സൈറ്റുകൾ നേരിട്ട് തുറക്കാം.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/center/wallet"
            className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-emerald-100"
          >
            <Wallet className="w-4 h-4 text-[#009e49]" />
            <span>
              Wallet: ₹{Number(center?.wallet_balance || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
          </Link>
          <Link
            href="/dashboard/center/applications"
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow"
          >
            <FileSpreadsheet className="w-4 h-4" /> Log Customer Application
          </Link>
        </div>
      </div>

      <PortalLauncherGrid />
    </div>
  );
}
