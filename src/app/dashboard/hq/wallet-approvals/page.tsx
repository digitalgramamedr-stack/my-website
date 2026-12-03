"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Wallet,
  CheckCircle2,
  XCircle,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { logAuditAction } from "@/lib/saas/audit";
import type { AccountEntry } from "@/types/saas";

export default function HQWalletApprovalsPage() {
  const [requests, setRequests] = useState<AccountEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  };

  const loadRequests = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    const { data } = await supabase
      .from("account_entries")
      .select("*, centers(center_code, center_name, district)")
      .in("category", [
        "Wallet Top-Up (Pending)",
        "Wallet Top-Up (Approved)",
        "Wallet Top-Up (Rejected)",
      ])
      .order("created_at", { ascending: false })
      .limit(100);

    setRequests((data as AccountEntry[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  async function handleApprove(req: AccountEntry) {
    const supabase = createClient();
    if (!supabase) return;
    setBusyId(req.id);

    try {
      // 1. Fetch current center wallet_balance
      const { data: centerRow, error: fetchErr } = await supabase
        .from("centers")
        .select("id, center_code, wallet_balance")
        .eq("id", req.center_id)
        .single();
      if (fetchErr || !centerRow) throw fetchErr || new Error("Center not found");

      const updatedBalance = Number(
        (Number(centerRow.wallet_balance || 0) + Number(req.amount || 0)).toFixed(2)
      );

      // 2. Credit center wallet_balance
      const { error: balErr } = await supabase
        .from("centers")
        .update({ wallet_balance: updatedBalance })
        .eq("id", req.center_id);
      if (balErr) throw balErr;

      // 3. Mark request as Approved
      const { error: entryErr } = await supabase
        .from("account_entries")
        .update({ category: "Wallet Top-Up (Approved)" })
        .eq("id", req.id);
      if (entryErr) throw entryErr;

      await logAuditAction(supabase, {
        action: "APPROVE_WALLET_TOPUP",
        entity_type: "centers",
        entity_id: req.center_id,
        center_id: req.center_id,
        details: {
          center_code: centerRow.center_code,
          amount: req.amount,
          new_balance: updatedBalance,
          description: req.description,
        },
      });

      showToast(
        "success",
        `✅ Credited ₹${Number(req.amount).toFixed(2)} to ${
          centerRow.center_code
        }! New Wallet Balance: ₹${updatedBalance.toFixed(2)}`
      );
      await loadRequests();
    } catch (err: unknown) {
      const pgErr = err as { message?: string } | null;
      showToast("error", pgErr?.message || "Failed to approve wallet top-up");
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(req: AccountEntry) {
    if (!confirm("Reject this UPI wallet top-up request?")) return;
    const supabase = createClient();
    if (!supabase) return;
    setBusyId(req.id);

    const { error } = await supabase
      .from("account_entries")
      .update({ category: "Wallet Top-Up (Rejected)" })
      .eq("id", req.id);

    if (error) {
      showToast("error", error.message);
    } else {
      await logAuditAction(supabase, {
        action: "REJECT_WALLET_TOPUP",
        entity_type: "account_entries",
        entity_id: req.id,
        center_id: req.center_id,
        details: { amount: req.amount, description: req.description },
      });
      showToast("success", "UPI recharge request rejected.");
      await loadRequests();
    }
    setBusyId(null);
  }

  const pendingCount = requests.filter((r) => r.category === "Wallet Top-Up (Pending)").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold text-[#009e49] uppercase">
            UPI WALLET VERIFICATION • വാലറ്റ് ടോപ്പപ്പ് അപ്രൂവൽ
          </span>
          <h1 className="text-2xl font-extrabold text-[#001f5c]">
            Franchise UPI Wallet Top-Up Approvals ({pendingCount} Pending)
          </h1>
        </div>
        <button
          type="button"
          onClick={loadRequests}
          className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold inline-flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {toast && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 ${
            toast.type === "success"
              ? "bg-emerald-50 text-emerald-900 border border-emerald-300"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : (
            <AlertCircle className="w-4 h-4" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="h-44 animate-pulse bg-slate-50 rounded-2xl" />
        ) : requests.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-sm">
            <Wallet className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            No UPI wallet top-up requests yet.
          </div>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600 text-xs">
                <th className="py-3 px-4 font-extrabold">Center &amp; Date</th>
                <th className="py-3 px-4 font-extrabold">UTR &amp; Details</th>
                <th className="py-3 px-4 font-extrabold">Amount</th>
                <th className="py-3 px-4 font-extrabold">Status</th>
                <th className="py-3 px-4 font-extrabold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {requests.map((r) => {
                const isPending = r.category === "Wallet Top-Up (Pending)";
                const isApproved = r.category === "Wallet Top-Up (Approved)";
                return (
                  <tr key={r.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-[#001f5c]">
                        {r.centers?.center_code || "CENTER"} — {r.centers?.center_name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {new Date(r.created_at).toLocaleString("en-IN")}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700">
                      {r.description}
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-emerald-700 text-base">
                      +₹{Number(r.amount).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                          isApproved
                            ? "bg-emerald-100 text-emerald-800"
                            : isPending
                            ? "bg-amber-100 text-amber-800"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {isPending ? "Pending" : isApproved ? "Approved" : "Rejected"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {isPending ? (
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => handleApprove(r)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-50 inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Verify &amp; Credit
                          </button>
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => handleReject(r)}
                            className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-bold hover:bg-red-100 inline-flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Processed</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
