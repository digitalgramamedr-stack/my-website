"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Landmark, CheckCircle2, RefreshCw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import type { SettlementModel, SettlementRecord } from "@/types/saas";

export default function HQSettlementsPage() {
  const { userId } = useSaaSAuth();
  const [settlements, setSettlements] = useState<SettlementRecord[]>([]);
  const [activeModel, setActiveModel] = useState<SettlementModel>("central_collection");
  const [payoutRefs, setPayoutRefs] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const supabase = createClient();
    if (!supabase) return;
    const { data } = await supabase
      .from("settlement_records")
      .select("*")
      .order("created_at", { ascending: false });
    setSettlements((data as SettlementRecord[]) || []);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleApprove(s: SettlementRecord) {
    const supabase = createClient();
    if (!supabase) return;
    await supabase
      .from("settlement_records")
      .update({ status: "approved", approved_by: userId })
      .eq("id", s.id);
    setToast(`✅ Settlement ${s.settlement_no} approved.`);
    await loadData();
  }

  async function handleMarkPaid(s: SettlementRecord) {
    const ref = (payoutRefs[s.id] || "").trim();
    if (!ref) {
      setToast("⚠️ Enter Bank UTR / Payout Reference before marking Paid.");
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    await supabase
      .from("settlement_records")
      .update({
        status: "paid",
        payout_reference: ref,
        payout_date: new Date().toISOString().slice(0, 10),
        approved_by: userId,
      })
      .eq("id", s.id);
    setToast(`✅ Settlement ${s.settlement_no} marked PAID (Ref: ${ref}).`);
    await loadData();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold text-[#009e49] uppercase">
            HEAD OFFICE SETTLEMENT MANAGEMENT • സെറ്റിൽമെന്റ് നിയന്ത്രണം
          </span>
          <h1 className="text-2xl font-extrabold text-[#001f5c]">
            Settlement Models, Approval &amp; Payout Reconciliation
          </h1>
        </div>
        <button
          type="button"
          onClick={loadData}
          className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold inline-flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* 3 Configurable Settlement Models */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(
          [
            {
              id: "central_collection",
              title: "Model 1: Central Collection",
              desc: "All customer payments are collected by DIGITAL GRAMAM; Franchise Share is calculated and settled periodically.",
            },
            {
              id: "automatic_split",
              title: "Model 2: Automatic Gateway Split",
              desc: "Gateway splits funds automatically ONLY where supported by the approved provider and written contract.",
            },
            {
              id: "franchise_collection",
              title: "Model 3: Franchise Collection",
              desc: "Franchise collects customer payment directly and settles DIGITAL GRAMAM Head Office Share periodically.",
            },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setActiveModel(m.id)}
            className={`text-left rounded-2xl p-4 border-2 transition ${
              activeModel === m.id
                ? "border-[#009e49] bg-emerald-50/70"
                : "border-slate-200 bg-white hover:border-blue-300"
            }`}
          >
            <div className="font-extrabold text-sm text-[#001f5c]">{m.title}</div>
            <p className="text-xs text-slate-600 mt-1">{m.desc}</p>
          </button>
        ))}
      </div>

      {toast && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      {/* Settlement Queue */}
      <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm overflow-x-auto">
        <h2 className="text-base font-extrabold text-[#001f5c] mb-3 inline-flex items-center gap-2">
          <Landmark className="w-5 h-5 text-[#003da5]" /> Franchise Settlement Requests ({settlements.length})
        </h2>
        {settlements.length === 0 ? (
          <p className="text-xs text-slate-500 py-8 text-center">No settlement requests yet.</p>
        ) : (
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600">
                <th className="py-3 px-3">Settlement No</th>
                <th className="py-3 px-3">Model &amp; Period</th>
                <th className="py-3 px-3">Net Amount</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Payout UTR / Action</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {settlements.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 px-3 font-extrabold text-[#003da5]">{s.settlement_no}</td>
                  <td className="py-3 px-3">
                    <div className="font-bold">{s.settlement_model}</div>
                    <div className="text-[11px] text-slate-500">
                      {s.period_from} → {s.period_to}
                    </div>
                  </td>
                  <td className="py-3 px-3 font-extrabold text-emerald-700">
                    ₹{Number(s.net_settlement_amount).toFixed(2)}
                  </td>
                  <td className="py-3 px-3 capitalize font-extrabold">{s.status}</td>
                  <td className="py-3 px-3">
                    {s.status === "paid" ? (
                      <span className="font-mono text-emerald-800 font-bold">
                        Paid: {s.payout_reference} ({s.payout_date})
                      </span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {s.status === "requested" && (
                          <button
                            type="button"
                            onClick={() => handleApprove(s)}
                            className="px-2.5 py-1 rounded-lg bg-[#003da5] text-white font-bold"
                          >
                            Approve
                          </button>
                        )}
                        <input
                          type="text"
                          value={payoutRefs[s.id] || ""}
                          onChange={(e) =>
                            setPayoutRefs((p) => ({ ...p, [s.id]: e.target.value }))
                          }
                          placeholder="Bank UTR Ref"
                          className="rounded-lg border px-2 py-1 text-xs w-32"
                        />
                        <button
                          type="button"
                          onClick={() => handleMarkPaid(s)}
                          className="px-2.5 py-1 rounded-lg bg-[#009e49] text-white font-bold"
                        >
                          Mark Paid
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
