"use client";

import React, { useState } from "react";
import { BarChart3, Download, Printer } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";

export default function ReportsHubPage() {
  const { center, profile, role } = useSaaSAuth();
  const [fromDate, setFromDate] = useState(`${new Date().toISOString().slice(0, 7)}-01`);
  const [toDate, setToDate] = useState(new Date().toISOString().slice(0, 10));
  const [exporting, setExporting] = useState<string | null>(null);

  const isHo = role === "super_admin" || role === "ho_admin" || role === "ho_staff" || role === "accountant";
  const centerId = profile?.center_id || center?.id || "";

  async function exportTableCSV(table: string, label: string) {
    setExporting(table);
    try {
      const supabase = createClient();
      if (!supabase) return;
      let q = supabase.from(table).select("*").limit(500);
      if (!isHo && centerId) {
        const col = ["pan_applications", "pan_tokens", "payments", "pan_commission_ledger"].includes(table)
          ? "franchise_id"
          : "center_id";
        q = q.eq(col, centerId);
      }
      const { data } = await q;
      const rows = (data as Record<string, unknown>[]) || [];
      if (rows.length === 0) {
        alert(`No records found in ${label} for export.`);
        return;
      }
      const headers = Object.keys(rows[0]);
      const csvLines = [
        headers.join(","),
        ...rows.map((r) =>
          headers
            .map((h) => `"${String(r[h] ?? "").replace(/"/g, '""')}"`)
            .join(",")
        ),
      ];
      const blob = new Blob(["\uFEFF" + csvLines.join("\n")], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `DIGITAL_GRAMAM_${table}_${fromDate}_to_${toDate}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(null);
    }
  }

  const reportCards = [
    { table: "service_applications", title: "Service Applications Report", desc: "All 10-stage digital services with fees & status" },
    { table: "pan_applications", title: "UTI PAN Applications Report", desc: "Form 93-96, CR-01/02, official ack nos & fee split" },
    { table: "pan_tokens", title: "Daily PAN Token History", desc: "Queue wait times, counter stats & completion logs" },
    { table: "payments", title: "Verified Payments & Receipts", desc: "Official fee vs service charge reconciliation" },
    { table: "pan_commission_ledger", title: "Commission & Refund Reversals", desc: "Franchise share, HO share & staff incentives" },
    { table: "account_entries", title: "Income, Expenses & P/L Ledger", desc: "Cash book, bank book & profit-and-loss entries" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold text-[#009e49] uppercase">
            REPORTS &amp; ANALYTICS • റിപ്പോർട്ടുകൾ &amp; എക്സ്പോർട്ട്
          </span>
          <h1 className="text-2xl font-extrabold text-[#001f5c]">
            Exportable Business, PAN, Payment &amp; Financial Reports
          </h1>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="px-4 py-2 rounded-xl bg-[#001f5c] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
        >
          <Printer className="w-4 h-4" /> Print / Save PDF
        </button>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-blue-900/10 flex flex-wrap items-center gap-3 text-xs font-bold">
        <span>Date Filter:</span>
        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="rounded-lg border px-2.5 py-1.5"
        />
        <span>to</span>
        <input
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className="rounded-lg border px-2.5 py-1.5"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {reportCards.map((rc) => (
          <div
            key={rc.table}
            className="bg-white rounded-2xl p-5 border border-blue-900/10 shadow-sm flex flex-col justify-between gap-4"
          >
            <div>
              <BarChart3 className="w-6 h-6 text-[#003da5] mb-2" />
              <h3 className="font-extrabold text-sm text-[#001f5c]">{rc.title}</h3>
              <p className="text-xs text-slate-500 mt-1">{rc.desc}</p>
            </div>
            <button
              type="button"
              disabled={exporting === rc.table}
              onClick={() => exportTableCSV(rc.table, rc.title)}
              className="w-full py-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-extrabold hover:bg-[#009e49] hover:text-white transition inline-flex items-center justify-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>{exporting === rc.table ? "Exporting..." : "Export Excel / CSV"}</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
