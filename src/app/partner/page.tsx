"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Wallet,
  Building2,
  Package,
  PlusCircle,
  ArrowUpRight,
  ArrowDownLeft,
  CreditCard,
  X,
  CheckCircle2,
  AlertCircle,
  QrCode,
  FolderOpen,
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { HQ_INFO } from "@/lib/constants";
import PortalLauncherGrid from "@/components/dashboard/PortalLauncherGrid";
import type { B2BOrder, Branch, WalletTransaction } from "@/types/database";

export default function PartnerOverviewPage() {
  const [branch, setBranch] = useState<Branch | null>(null);
  const [orders, setOrders] = useState<B2BOrder[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  // Recharge Modal State
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const [rechargeAmount, setRechargeAmount] = useState("1000");
  const [utrRef, setUtrRef] = useState("");
  const [rechargeNote, setRechargeNote] = useState("UPI Wallet Top-up");
  const [submitting, setSubmitting] = useState(false);
  const [modalMsg, setModalMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const loadPartnerData = useCallback(async () => {
    setLoading(true);
    if (!isSupabaseConfigured()) {
      setNotice(
        "Supabase credentials are not configured in .env.local yet. Configure NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY and run supabase/migrations/001_franchise_b2b_network.sql."
      );
      setLoading(false);
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setNotice("Please sign in with a Franchise Partner account to view your branch dashboard.");
      setLoading(false);
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, branch_id")
      .eq("id", user.id)
      .single();

    let branchQuery = supabase.from("branches").select("*");
    if (profile?.branch_id) {
      branchQuery = branchQuery.eq("id", profile.branch_id);
    } else {
      branchQuery = branchQuery.eq("owner_id", user.id);
    }

    let { data: branchRows } = await branchQuery.limit(1);

    if ((!branchRows || branchRows.length === 0) && profile?.role === "admin") {
      const { data: fallback } = await supabase
        .from("branches")
        .select("*")
        .order("created_at", { ascending: true })
        .limit(1);
      branchRows = fallback;
    }

    if (!branchRows || branchRows.length === 0) {
      setNotice(
        "No active branch is assigned to your user profile yet. Ask Edakkalathur HQ Admin to link your branch."
      );
      setLoading(false);
      return;
    }

    const currentBranch = branchRows[0] as Branch;
    setBranch(currentBranch);

    const [ordersRes, txRes] = await Promise.all([
      supabase
        .from("b2b_orders")
        .select("*")
        .eq("branch_id", currentBranch.id)
        .order("created_at", { ascending: false })
        .limit(10),
      supabase
        .from("wallet_transactions")
        .select("*")
        .eq("branch_id", currentBranch.id)
        .order("created_at", { ascending: false })
        .limit(12),
    ]);

    setOrders((ordersRes.data as B2BOrder[]) || []);
    setTransactions((txRes.data as WalletTransaction[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadPartnerData();
  }, [loadPartnerData]);

  async function handleRechargeSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!branch) return;
    setSubmitting(true);
    setModalMsg(null);

    try {
      const supabase = createClient();
      if (!supabase) throw new Error("Supabase not configured");

      const amountNum = Number(rechargeAmount);
      if (!amountNum || amountNum <= 0) {
        throw new Error("Enter a valid recharge amount");
      }

      const { error } = await supabase.rpc("request_wallet_recharge", {
        p_branch_id: branch.id,
        p_amount: amountNum,
        p_utr_reference: utrRef.trim(),
        p_description: rechargeNote.trim() || "UPI Wallet Recharge Request",
      });

      if (error) throw error;

      setModalMsg({
        type: "success",
        text: "✅ Recharge request submitted! HQ Admin will verify your UTR and credit your wallet shortly.",
      });
      setUtrRef("");
      await loadPartnerData();
    } catch (err: unknown) {
      setModalMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Recharge request failed",
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-36 rounded-2xl bg-white border animate-pulse" />
        ))}
      </div>
    );
  }

  if (notice && !branch) {
    return (
      <div className="space-y-6">
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-6 text-amber-950 space-y-3">
          <div className="flex items-center gap-2 font-extrabold">
            <AlertCircle className="w-5 h-5 text-amber-600" />
            <span>Partner Portal Notice</span>
          </div>
          <p className="text-sm">{notice}</p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/dashboard/center"
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white text-xs font-extrabold"
            >
              Open Franchise Center Dashboard →
            </Link>
            <Link
              href="/partner/online-services"
              className="px-4 py-2 rounded-xl bg-amber-400 text-[#001f5c] text-xs font-extrabold"
            >
              Open Online Services (32 Portals)
            </Link>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-blue-900/10 shadow-sm">
          <PortalLauncherGrid compact />
        </div>
      </div>
    );
  }

  const activeOrdersCount = orders.filter(
    (o) => o.status === "pending" || o.status === "printing" || o.status === "dispatched"
  ).length;

  return (
    <div className="space-y-6">
      {/* Top Overview & Wallet Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Branch Card */}
        <div className="bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <span className="px-3 py-1 rounded-full bg-blue-50 text-[#003da5] text-xs font-extrabold inline-flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5" />
              {branch?.branch_code}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#009e49] text-[11px] font-bold">
              Active Branch
            </span>
          </div>
          <h2 className="text-lg font-extrabold text-[#001f5c]">{branch?.branch_name}</h2>
          <p className="text-xs text-slate-600 mt-1">
            📍 {branch?.location}, {branch?.district}
          </p>
          <p className="text-xs text-slate-500 mt-1">{branch?.address}</p>
        </div>

        {/* Wallet Balance Card */}
        <div className="bg-gradient-to-br from-[#001f5c] via-[#003da5] to-[#009e49] text-white rounded-3xl p-6 shadow-lg flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-200 uppercase">
                Partner B2B Wallet Balance
              </span>
              <Wallet className="w-5 h-5 text-amber-300" />
            </div>
            <div className="text-3xl sm:text-4xl font-extrabold mt-2">
              ₹{Number(branch?.wallet_balance || 0).toFixed(2)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setModalMsg(null);
              setRechargeOpen(true);
            }}
            className="mt-4 w-full py-2.5 rounded-xl bg-amber-400 text-[#001f5c] font-extrabold text-xs hover:bg-amber-300 transition flex items-center justify-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            Request Wallet Recharge (UPI)
          </button>
        </div>

        {/* Active Orders & Quick Actions */}
        <div className="bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-slate-500 uppercase">Active B2B Orders</div>
              <div className="text-3xl font-extrabold text-[#001f5c] mt-1">
                {activeOrdersCount}
              </div>
              <div className="text-xs text-slate-500">Total orders: {orders.length}</div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#009e49] flex items-center justify-center">
              <Package className="w-6 h-6" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4">
            <Link
              href="/partner/orders/new"
              className="py-2 px-3 rounded-xl bg-[#003da5] text-white text-xs font-bold text-center hover:opacity-95"
            >
              + New B2B Order
            </Link>
            <Link
              href="/partner/orders"
              className="py-2 px-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold text-center hover:bg-emerald-100 inline-flex items-center justify-center gap-1"
            >
              <Package className="w-3.5 h-3.5" /> Track Orders
            </Link>
          </div>
        </div>
      </div>

      {/* Online Services Quick Launcher */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-blue-900/10 shadow-sm">
        <PortalLauncherGrid compact />
      </div>

      {/* Quick Resource Vault Banner */}
      <div className="bg-white rounded-2xl p-4 border border-blue-900/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#003da5] flex items-center justify-center">
            <FolderOpen className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm text-[#001f5c]">
              Partner Resource Vault &amp; Quick Portals
            </h3>
            <p className="text-xs text-slate-500">
              K-Smart, e-District, KSEB Quick Pay (without mobile), UTI PSA &amp; DTP Templates
            </p>
          </div>
        </div>
        <Link
          href="/partner/resources"
          className="px-4 py-2 rounded-xl bg-blue-50 text-[#003da5] text-xs font-extrabold hover:bg-[#003da5] hover:text-white transition"
        >
          Open Resource Vault →
        </Link>
      </div>

      {/* Recent Orders & Wallet Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent B2B Orders */}
        <div className="bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-extrabold text-[#001f5c]">Recent HQ B2B Orders</h3>
            <Link href="/partner/orders" className="text-xs font-bold text-[#003da5] hover:underline">
              View All →
            </Link>
          </div>
          {orders.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              No B2B orders yet. Click &quot;+ New B2B Order&quot; to place a wholesale print order!
            </p>
          ) : (
            <div className="space-y-2.5">
              {orders.slice(0, 5).map((o) => (
                <div
                  key={o.id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-extrabold text-xs sm:text-sm text-[#001f5c]">
                      {o.service_type} × {o.quantity}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      ₹{Number(o.total_amount).toFixed(2)} •{" "}
                      {new Date(o.created_at).toLocaleDateString("en-IN")}
                    </div>
                    {o.courier_tracking && (
                      <div className="text-[11px] font-bold text-[#003da5] mt-0.5">
                        Tracking: {o.courier_tracking}
                      </div>
                    )}
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold capitalize bg-blue-50 text-[#003da5]">
                    {o.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Wallet Transactions */}
        <div className="bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm">
          <h3 className="font-extrabold text-[#001f5c] mb-4">Wallet Transactions Ledger</h3>
          {transactions.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              No wallet transactions yet. Click &quot;Request Wallet Recharge&quot; to top up.
            </p>
          ) : (
            <div className="space-y-2.5">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                        tx.type === "credit"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {tx.type === "credit" ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="font-bold text-xs text-slate-800">{tx.description}</div>
                      <div className="text-[11px] text-slate-500">
                        Ref: {tx.reference_id || "—"} •{" "}
                        <span className="capitalize font-semibold">{tx.status}</span>
                      </div>
                    </div>
                  </div>
                  <div
                    className={`font-extrabold text-sm ${
                      tx.type === "credit" ? "text-emerald-700" : "text-red-600"
                    }`}
                  >
                    {tx.type === "credit" ? "+" : "-"}₹{Number(tx.amount).toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Wallet Recharge Modal */}
      {rechargeOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setRechargeOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setRechargeOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <h3 className="text-lg font-extrabold text-[#001f5c]">
                Request Partner Wallet Recharge
              </h3>
              <p className="text-xs text-slate-500">
                Pay via UPI to Edakkalathur HQ and submit your UTR / Transaction ID below.
              </p>
            </div>

            {/* HQ UPI Details Card */}
            <div className="bg-gradient-to-br from-emerald-50 to-blue-50 rounded-2xl p-4 border border-emerald-300 flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-white border border-emerald-300 flex items-center justify-center shrink-0">
                <QrCode className="w-10 h-10 text-[#001f5c]" />
              </div>
              <div className="text-xs space-y-0.5">
                <div className="font-extrabold text-[#001f5c]">{HQ_INFO.upiName}</div>
                <div className="font-bold text-[#009e49]">UPI ID: {HQ_INFO.upiId}</div>
                <div className="text-slate-600">GPay / PhonePe: {HQ_INFO.whatsappDisplay}</div>
              </div>
            </div>

            {modalMsg && (
              <div
                className={`p-3 rounded-xl text-xs font-bold flex items-start gap-2 ${
                  modalMsg.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-300"
                    : "bg-red-50 text-red-700 border border-red-200"
                }`}
              >
                {modalMsg.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{modalMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleRechargeSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  Amount Paid (₹) *
                </label>
                <input
                  type="number"
                  required
                  min={100}
                  step="1"
                  value={rechargeAmount}
                  onChange={(e) => setRechargeAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  UPI UTR / Reference Number *
                </label>
                <input
                  type="text"
                  required
                  value={utrRef}
                  onChange={(e) => setUtrRef(e.target.value)}
                  placeholder="e.g., 423189041234"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">Remarks</label>
                <input
                  type="text"
                  value={rechargeNote}
                  onChange={(e) => setRechargeNote(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Submit UTR for HQ Admin Approval"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
