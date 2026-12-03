"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Wallet,
  QrCode,
  PlusCircle,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Smartphone,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import { isCenterScopedRole } from "@/lib/saas/rbac";
import { HQ_INFO } from "@/lib/constants";
import { WALLET_QUICK_SERVICES } from "@/lib/saas/portals";
import type { AccountEntry, Center } from "@/types/saas";

export default function CenterWalletPage() {
  const { role, profile, center, userId, refreshAuth } = useSaaSAuth();
  const scoped = isCenterScopedRole(role);

  const [centersList, setCentersList] = useState<Center[]>([]);
  const [activeCenterId, setActiveCenterId] = useState<string>("");
  const [activeCenter, setActiveCenter] = useState<Center | null>(null);
  const [walletHistory, setWalletHistory] = useState<AccountEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // UPI Top-Up State
  const [topupAmount, setTopupAmount] = useState<string>("1000");
  const [utrNumber, setUtrNumber] = useState<string>("");
  const [topupSubmitting, setTopupSubmitting] = useState(false);

  // Wallet Deduction (PAN Card & Services) State
  const [selectedQuickId, setSelectedQuickId] = useState<string>("pan-new");
  const [customDeductAmount, setCustomDeductAmount] = useState<string>("107");
  const [customerRef, setCustomerRef] = useState<string>("");
  const [deducting, setDeducting] = useState(false);

  const effectiveCenterId = scoped
    ? profile?.center_id || center?.id || ""
    : activeCenterId || center?.id || "";

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  useEffect(() => {
    async function initCenters() {
      if (scoped) {
        setActiveCenterId(profile?.center_id || center?.id || "");
        return;
      }
      const supabase = createClient();
      if (!supabase) return;
      const { data } = await supabase
        .from("centers")
        .select("*")
        .order("center_code", { ascending: true });
      const list = (data as Center[]) || [];
      setCentersList(list);
      if (list.length > 0 && !activeCenterId) {
        setActiveCenterId(list[0].id);
      }
    }
    initCenters();
  }, [scoped, profile?.center_id, center?.id, activeCenterId]);

  const loadWalletData = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    if (!supabase || !effectiveCenterId) {
      setLoading(false);
      return;
    }

    const [centerRes, entriesRes] = await Promise.all([
      supabase.from("centers").select("*").eq("id", effectiveCenterId).single(),
      supabase
        .from("account_entries")
        .select("*")
        .eq("center_id", effectiveCenterId)
        .in("category", [
          "Wallet Top-Up (Pending)",
          "Wallet Top-Up (Approved)",
          "Wallet Top-Up (Rejected)",
          "Wallet Deduction - PAN Card",
          "Wallet Deduction - e-District",
          "Wallet Deduction - B2B Print",
          "Wallet Deduction - Service",
        ])
        .order("created_at", { ascending: false })
        .limit(30),
    ]);

    setActiveCenter((centerRes.data as Center) || null);
    setWalletHistory((entriesRes.data as AccountEntry[]) || []);
    setLoading(false);
  }, [effectiveCenterId]);

  useEffect(() => {
    loadWalletData();
  }, [loadWalletData]);

  // Build real UPI deep link & QR code URL
  const numericTopup = Math.max(100, Number(topupAmount) || 500);
  const upiNote = `Wallet Topup ${activeCenter?.center_code || "DG"}`;
  const upiDeepLink = `upi://pay?pa=${encodeURIComponent(HQ_INFO.upiId)}&pn=${encodeURIComponent(
    HQ_INFO.upiName
  )}&am=${numericTopup}&cu=INR&tn=${encodeURIComponent(upiNote)}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(
    upiDeepLink
  )}`;

  async function handleSubmitUpiTopup(e: React.FormEvent) {
    e.preventDefault();
    if (!activeCenter) {
      showToast("error", "No active center linked to your account.");
      return;
    }
    const amt = Number(topupAmount);
    if (!amt || amt < 100) {
      showToast("error", "Minimum UPI wallet recharge is ₹100.");
      return;
    }
    if (!utrNumber.trim() || utrNumber.trim().length < 6) {
      showToast("error", "Please enter a valid UPI UTR / Transaction Reference Number.");
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    setTopupSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        center_id: activeCenter.id,
        entry_type: "income",
        category: "Wallet Top-Up (Pending)",
        description: `UPI Recharge Request | UTR: ${utrNumber.trim()} | Center: ${activeCenter.center_code}`,
        amount: amt,
        hq_commission: 0,
        payment_mode: "UPI",
        entry_date: new Date().toISOString().slice(0, 10),
        created_by: userId || null,
      };
      if (profile?.tenant_id) payload.tenant_id = profile.tenant_id;

      const { error } = await supabase.from("account_entries").insert([payload]);
      if (error) throw error;

      showToast(
        "success",
        `✅ ₹${amt} UPI ടോപ്പപ്പ് അപേക്ഷ (UTR: ${utrNumber.trim()}) HQ അഡ്മിന് അയച്ചു! വെരിഫിക്കേഷൻ കഴിഞ്ഞാലുടൻ വാലറ്റിൽ ക്രെഡിറ്റ് ആകും.`
      );
      setUtrNumber("");
      await loadWalletData();
    } catch (err: unknown) {
      const pgErr = err as { message?: string } | null;
      showToast("error", pgErr?.message || "Failed to submit UPI recharge request");
    } finally {
      setTopupSubmitting(false);
    }
  }

  async function handleWalletDeduction(e: React.FormEvent) {
    e.preventDefault();
    if (!activeCenter) {
      showToast("error", "No active center linked.");
      return;
    }
    const amt = Number(customDeductAmount);
    if (!amt || amt <= 0) {
      showToast("error", "Enter a valid amount.");
      return;
    }

    const currentBal = Number(activeCenter.wallet_balance || 0);
    if (currentBal < amt) {
      showToast(
        "error",
        `❌ വാലറ്റിൽ ആവശ്യത്തിന് ബാലൻസ് ഇല്ല! ആവശ്യം: ₹${amt}, നിലവിലെ ബാലൻസ്: ₹${currentBal.toFixed(
          2
        )}. ദയവായി മുകളിൽ UPI വഴി പൈസ ചേർക്കുക.`
      );
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    const selectedService = WALLET_QUICK_SERVICES.find((s) => s.id === selectedQuickId);
    const label = selectedService
      ? `${selectedService.title} (${selectedService.titleMl})`
      : "Wallet Service Payment";
    const categoryName = selectedService
      ? `Wallet Deduction - ${selectedService.category}`
      : "Wallet Deduction - Service";

    setDeducting(true);
    try {
      const newBalance = Number((currentBal - amt).toFixed(2));

      // 1. Deduct balance from centers.wallet_balance
      const { error: balErr } = await supabase
        .from("centers")
        .update({ wallet_balance: newBalance })
        .eq("id", activeCenter.id);
      if (balErr) throw balErr;

      // 2. Sync deduction into account_entries for transparent passbook & expense tracking
      const entryPayload: Record<string, unknown> = {
        center_id: activeCenter.id,
        entry_type: "expense",
        category: categoryName,
        description: `${label}${customerRef.trim() ? ` — ${customerRef.trim()}` : ""}`,
        amount: amt,
        hq_commission: 0,
        payment_mode: "UPI",
        entry_date: new Date().toISOString().slice(0, 10),
        created_by: userId || null,
      };
      if (profile?.tenant_id) entryPayload.tenant_id = profile.tenant_id;

      await supabase.from("account_entries").insert([entryPayload]);

      setActiveCenter((prev) => (prev ? { ...prev, wallet_balance: newBalance } : prev));
      setCustomerRef("");
      showToast(
        "success",
        `✅ ₹${amt.toFixed(2)} വാലറ്റിൽ നിന്ന് കുറച്ചു! പുതിയ ബാലൻസ്: ₹${newBalance.toFixed(2)}`
      );
      await loadWalletData();
      await refreshAuth();

      // Automatically open external portal if applicable (e.g., UTIITSL PSA PAN)
      if (selectedService?.portalUrl) {
        window.open(selectedService.portalUrl, "_blank", "noopener,noreferrer");
      }
    } catch (err: unknown) {
      const pgErr = err as { message?: string } | null;
      showToast("error", pgErr?.message || "Wallet deduction failed");
    } finally {
      setDeducting(false);
    }
  }

  const currentBalance = Number(activeCenter?.wallet_balance || 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold text-[#009e49] uppercase">
            FRANCHISE CENTER WALLET • സെന്റർ വാലറ്റ് &amp; UPI ടോപ്പപ്പ്
          </span>
          <h1 className="text-2xl font-extrabold text-[#001f5c]">
            Center Wallet, UPI Self-Recharge &amp; PAN Payments
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {!scoped && centersList.length > 0 && (
            <select
              value={effectiveCenterId}
              onChange={(e) => setActiveCenterId(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold bg-white"
            >
              {centersList.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.center_code} — {c.center_name}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={loadWalletData}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      {toast && (
        <div
          className={`p-4 rounded-2xl text-xs sm:text-sm font-bold flex items-start gap-2 ${
            toast.type === "success"
              ? "bg-emerald-50 text-emerald-900 border border-emerald-300"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Prominent Wallet Balance Banner */}
      <div className="bg-gradient-to-r from-[#001f5c] via-[#003da5] to-[#009e49] text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-emerald-200 text-xs font-extrabold mb-2">
            <Wallet className="w-3.5 h-3.5" />
            {activeCenter
              ? `${activeCenter.center_name} (${activeCenter.center_code})`
              : "Digital Gramam Wallet"}
          </span>
          <div className="text-xs text-blue-100 uppercase font-bold">
            Available Wallet Balance (നിലവിലെ വാലറ്റ് ബാലൻസ്)
          </div>
          <div className="text-4xl sm:text-5xl font-extrabold mt-1">
            {loading ? "..." : `₹${currentBalance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`}
          </div>
          <p className="text-xs text-blue-100 mt-2">
            പാൻ കാർഡ് (₹107), ഇ-ഡിസ്ട്രിക്ട് ഫീസ്, PVC പ്രിന്റിംഗ് എന്നിവയ്ക്ക് ഈ വാലറ്റിൽ നിന്നാണ് പണം കുറയുക.
          </p>
        </div>
        <div className="bg-white/10 border border-white/20 rounded-2xl p-4 text-xs space-y-1.5 min-w-[230px]">
          <div className="font-extrabold text-amber-300">HQ Official UPI Details</div>
          <div>
            UPI ID: <strong className="text-white">{HQ_INFO.upiId}</strong>
          </div>
          <div>GPay / PhonePe: {HQ_INFO.whatsappDisplay}</div>
          <div>{HQ_INFO.upiName}</div>
        </div>
      </div>

      {/* Main Two-Column Grid: UPI Self-Topup + Pay from Wallet (PAN / Services) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Column 1: Self-Service UPI Wallet Recharge */}
        <div className="bg-white rounded-3xl p-6 border-2 border-emerald-500/25 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#009e49] flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#001f5c]">
                Add Money via UPI (വാലറ്റിലേക്ക് UPI വഴി പൈസ ചേർക്കാം)
              </h2>
              <p className="text-xs text-slate-500">
                Scan QR code or open GPay / PhonePe, pay, and submit UTR number below
              </p>
            </div>
          </div>

          {/* Quick Amount Selector */}
          <div>
            <label className="block text-xs font-bold text-[#001f5c] mb-1.5">
              1. Select or Enter Top-Up Amount (₹)
            </label>
            <div className="flex flex-wrap gap-2 mb-2.5">
              {["500", "1000", "2000", "5000"].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setTopupAmount(amt)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition ${
                    topupAmount === amt
                      ? "bg-[#003da5] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-blue-50"
                  }`}
                >
                  +₹{amt}
                </button>
              ))}
            </div>
            <input
              type="number"
              min={100}
              value={topupAmount}
              onChange={(e) => setTopupAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-extrabold"
            />
          </div>

          {/* Live Dynamic UPI QR Code & Deep Link */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
            <img
              src={qrImageUrl}
              alt="UPI QR Code for Digital Gramam Wallet Recharge"
              className="w-40 h-40 rounded-xl border border-slate-300 bg-white p-1 shrink-0"
            />
            <div className="space-y-2.5 text-center sm:text-left">
              <div className="text-sm font-extrabold text-[#001f5c]">
                Scan &amp; Pay ₹{numericTopup}
              </div>
              <p className="text-xs text-slate-600">
                GPay, PhonePe, Paytm, BHIM എന്നിവയിലൂടെ ഈ QR സ്കാൻ ചെയ്ത് അടയ്ക്കാം.
              </p>
              <a
                href={upiDeepLink}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white text-xs font-extrabold shadow hover:opacity-95"
              >
                <Smartphone className="w-4 h-4" /> Pay ₹{numericTopup} in UPI App
              </a>
            </div>
          </div>

          {/* UTR Submission Form */}
          <form onSubmit={handleSubmitUpiTopup} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-[#001f5c] mb-1">
                2. Enter 12-Digit UPI UTR / Transaction ID *
              </label>
              <input
                type="text"
                required
                value={utrNumber}
                onChange={(e) => setUtrNumber(e.target.value)}
                placeholder="e.g., 432819045612"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold"
              />
            </div>
            <button
              type="submit"
              disabled={topupSubmitting}
              className="w-full py-3 rounded-xl bg-emerald-600 text-white font-extrabold text-sm hover:bg-emerald-700 disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4" />
              <span>
                {topupSubmitting
                  ? "Submitting..."
                  : `Submit ₹${numericTopup} UPI Recharge Request`}
              </span>
            </button>
          </form>
        </div>

        {/* Column 2: Pay for PAN Card & Services from Wallet */}
        <div className="bg-white rounded-3xl p-6 border-2 border-blue-900/15 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#003da5] flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#001f5c]">
                Pay from Wallet (പാൻ കാർഡ് &amp; സർവീസ് ഫീസ്)
              </h2>
              <p className="text-xs text-slate-500">
                Deduct PAN Card (₹107) or Govt service fee directly from your Center Wallet
              </p>
            </div>
          </div>

          <form onSubmit={handleWalletDeduction} className="space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#001f5c]">
                Select Service (സേവനം തിരഞ്ഞെടുക്കുക)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {WALLET_QUICK_SERVICES.map((srv) => (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => {
                      setSelectedQuickId(srv.id);
                      setCustomDeductAmount(String(srv.amount));
                    }}
                    className={`p-3 rounded-2xl border text-left transition ${
                      selectedQuickId === srv.id
                        ? "bg-blue-50 border-[#003da5] ring-1 ring-[#003da5]"
                        : "bg-slate-50 border-slate-200 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold text-[#009e49] uppercase">
                        {srv.category}
                      </span>
                      <span className="text-xs font-extrabold text-[#001f5c]">
                        ₹{srv.amount}
                      </span>
                    </div>
                    <div className="font-extrabold text-xs text-[#001f5c] mt-1">
                      {srv.title}
                    </div>
                    <div className="text-[11px] text-slate-500">{srv.titleMl}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  Deduction Amount (₹) *
                </label>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  required
                  value={customDeductAmount}
                  onChange={(e) => setCustomDeductAmount(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-extrabold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  Customer Name / Ack / Phone *
                </label>
                <input
                  type="text"
                  required
                  value={customerRef}
                  onChange={(e) => setCustomerRef(e.target.value)}
                  placeholder="e.g., Rahul - 9876543210"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={deducting}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#001f5c] to-[#003da5] text-white font-extrabold text-sm shadow hover:opacity-95 disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              <Wallet className="w-4 h-4" />
              <span>
                {deducting
                  ? "Processing Wallet Payment..."
                  : `Pay ₹${customDeductAmount || 0} from Wallet & Launch Service`}
              </span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>

      {/* Wallet Passbook Ledger */}
      <div className="bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm">
        <h2 className="text-lg font-extrabold text-[#001f5c] mb-4">
          Wallet Passbook (വാലറ്റ് ഇടപാടുകൾ)
        </h2>
        {walletHistory.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-8">
            No wallet transactions recorded yet. Top up via UPI above to begin!
          </p>
        ) : (
          <div className="space-y-2.5">
            {walletHistory.map((item) => {
              const isCredit = item.entry_type === "income";
              const isPending = (item.category || "").includes("Pending");
              const isRejected = (item.category || "").includes("Rejected");
              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                        isCredit
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {isCredit ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="font-bold text-xs sm:text-sm text-[#001f5c]">
                        {item.description}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {item.entry_date} •{" "}
                        <span
                          className={`font-extrabold ${
                            isPending
                              ? "text-amber-600"
                              : isRejected
                              ? "text-red-600"
                              : "text-emerald-700"
                          }`}
                        >
                          {item.category}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div
                    className={`font-extrabold text-sm ${
                      isCredit ? "text-emerald-700" : "text-red-600"
                    }`}
                  >
                    {isCredit ? "+" : "-"}₹{Number(item.amount).toFixed(2)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
