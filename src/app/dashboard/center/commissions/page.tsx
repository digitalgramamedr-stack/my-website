"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Percent, Landmark, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import type { CommissionLedgerEntry, SettlementRecord } from "@/types/saas";

export default function CenterCommissionsPage() {
  const { center, profile, userId } = useSaaSAuth();
  const franchiseId = profile?.center_id || center?.id || "";

  const [ledger, setLedger] = useState<CommissionLedgerEntry[]>([]);
  const [settlements, setSettlements] = useState<SettlementRecord[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const supabase = createClient();
    if (!supabase || !franchiseId) return;
    const [lRes, sRes] = await Promise.all([
      supabase
        .from("pan_commission_ledger")
        .select("*")
        .eq("franchise_id", franchiseId)
        .order("created_at", { ascending: false }),
      supabase
        .from("settlement_records")
        .select("*")
        .eq("franchise_id", franchiseId)
        .order("created_at", { ascending: false }),
    ]);
    setLedger((lRes.data as CommissionLedgerEntry[]) || []);
    setSettlements((sRes.data as SettlementRecord[]) || []);
  }, [franchiseId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const accrued = ledger
    .filter((l) => l.status === "accrued")
    .reduce((s, l) => s + Number(l.franchise_share || 0), 0);
  const settled = ledger
    .filter((l) => l.status === "settled")
    .reduce((s, l) => s + Number(l.franchise_share || 0), 0);

  async function handleRequestSettlement() {
    if (!franchiseId || accrued <= 0) return;
    const supabase = createClient();
    if (!supabase) return;
    const today = new Date().toISOString().slice(0, 10);
    const { error } = await supabase.from("settlement_records").insert([
      {
        franchise_id: franchiseId,
        settlement_no: `STL-${Date.now().toString().slice(-6)}`,
        settlement_model: "central_collection",
        direction: "ho_to_franchise",
        period_from: `${today.slice(0, 7)}-01`,
        period_to: today,
        gross_commission: accrued,
        net_settlement_amount: accrued,
        status: "requested",
        requested_by: userId,
      },
    ]);
    if (!error) {
      setToast("✅ Settlement request submitted to Head Office Accounts.");
      await loadData();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold text-[#009e49] uppercase">
            FRANCHISE COMMISSIONS &amp; SETTLEMENTS • കമ്മീഷൻ &amp; സെറ്റിൽമെന്റ്
          </span>
          <h1 className="text-2xl font-extrabold text-[#001f5c]">
            My Franchise Commission Ledger &amp; Payout History
          </h1>
        </div>
        <button
          type="button"
          onClick={handleRequestSettlement}
          disabled={accrued <= 0}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white text-xs font-extrabold disabled:opacity-50 inline-flex items-center gap-1.5"
        >
          <Landmark className="w-4 h-4" /> Request Settlement (₹{accrued.toFixed(2)})
        </button>
      </div>

      {toast && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-blue-900/10">
          <div className="text-xs font-bold text-slate-500">Total Commission Earned</div>
          <div className="text-3xl font-extrabold text-[#001f5c] mt-1">
            ₹{(accrued + settled).toFixed(2)}
          </div>
        </div>
        <div className="bg-amber-50 rounded-2xl p-5 border border-amber-200">
          <div className="text-xs font-bold text-amber-800">Pending Settlement (Accrued)</div>
          <div className="text-3xl font-extrabold text-amber-900 mt-1">₹{accrued.toFixed(2)}</div>
        </div>
        <div className="bg-emerald-50 rounded-2xl p-5 border border-emerald-200">
          <div className="text-xs font-bold text-emerald-800">Total Paid / Settled</div>
          <div className="text-3xl font-extrabold text-emerald-900 mt-1">₹{settled.toFixed(2)}</div>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm overflow-x-auto">
        <h2 className="text-sm font-extrabold text-[#001f5c] mb-3 inline-flex items-center gap-2">
          <Percent className="w-4 h-4 text-[#009e49]" /> Settlement History ({settlements.length})
        </h2>
        {settlements.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">No settlement records yet.</p>
        ) : (
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600">
                <th className="py-2.5 px-3">Settlement No</th>
                <th className="py-2.5 px-3">Period</th>
                <th className="py-2.5 px-3">Net Amount</th>
                <th className="py-2.5 px-3">Payout Ref</th>
                <th className="py-2.5 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {settlements.map((s) => (
                <tr key={s.id}>
                  <td className="py-2.5 px-3 font-extrabold text-[#003da5]">{s.settlement_no}</td>
                  <td className="py-2.5 px-3">
                    {s.period_from} → {s.period_to}
                  </td>
                  <td className="py-2.5 px-3 font-extrabold text-emerald-700">
                    ₹{Number(s.net_settlement_amount).toFixed(2)}
                  </td>
                  <td className="py-2.5 px-3 font-mono">{s.payout_reference || "—"}</td>
                  <td className="py-2.5 px-3 capitalize font-extrabold">{s.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
