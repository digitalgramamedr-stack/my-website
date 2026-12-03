"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Percent,
  Download,
  Printer,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import { EXPENSE_CATEGORIES, isCenterScopedRole } from "@/lib/saas/rbac";
import { logAuditAction } from "@/lib/saas/audit";
import type { AccountEntry, AccountEntryType, Center, PaymentMode } from "@/types/saas";

type RangePreset = "today" | "month" | "custom";

export default function AccountsModulePage() {
  const { role, profile, center, userId } = useSaaSAuth();
  const scoped = isCenterScopedRole(role);

  const [centersList, setCentersList] = useState<Center[]>([]);
  const [selectedCenterFilter, setSelectedCenterFilter] = useState<string>("all");
  const [entries, setEntries] = useState<AccountEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Date range state
  const todayISO = new Date().toISOString().slice(0, 10);
  const monthStartISO = `${todayISO.slice(0, 7)}-01`;
  const [rangePreset, setRangePreset] = useState<RangePreset>("month");
  const [customFrom, setCustomFrom] = useState(monthStartISO);
  const [customTo, setCustomTo] = useState(todayISO);

  // New Entry Form state
  const [entryType, setEntryType] = useState<AccountEntryType>("expense");
  const [category, setCategory] = useState("Rent");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState<PaymentMode | "Bank">("Cash");
  const [entryDate, setEntryDate] = useState(todayISO);
  const [entryCenterId, setEntryCenterId] = useState("");
  const [saving, setSaving] = useState(false);

  const ownCenterId = profile?.center_id || center?.id || "";

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    async function loadCenters() {
      if (scoped) {
        setSelectedCenterFilter(ownCenterId);
        setEntryCenterId(ownCenterId);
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
      if (list.length > 0 && !entryCenterId) {
        setEntryCenterId(list[0].id);
      }
    }
    loadCenters();
  }, [scoped, ownCenterId, entryCenterId]);

  const effectiveDates = useMemo(() => {
    if (rangePreset === "today") return { from: todayISO, to: todayISO };
    if (rangePreset === "month") return { from: monthStartISO, to: todayISO };
    return { from: customFrom, to: customTo };
  }, [rangePreset, todayISO, monthStartISO, customFrom, customTo]);

  const loadEntries = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    let query = supabase
      .from("account_entries")
      .select("*, centers(center_code, center_name, district)")
      .gte("entry_date", effectiveDates.from)
      .lte("entry_date", effectiveDates.to)
      .order("entry_date", { ascending: false })
      .order("created_at", { ascending: false });

    // Strict center_id scoping for franchise_owner
    if (scoped) {
      if (!ownCenterId) {
        setEntries([]);
        setLoading(false);
        return;
      }
      query = query.eq("center_id", ownCenterId);
    } else if (selectedCenterFilter !== "all" && selectedCenterFilter) {
      query = query.eq("center_id", selectedCenterFilter);
    }

    const { data } = await query;
    setEntries((data as AccountEntry[]) || []);
    setLoading(false);
  }, [scoped, ownCenterId, selectedCenterFilter, effectiveDates]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  async function handleAddEntry(e: React.FormEvent) {
    e.preventDefault();
    const targetCenter = scoped ? ownCenterId : entryCenterId;
    if (!targetCenter) {
      showToast("error", "Please select a center for this account entry.");
      return;
    }
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      showToast("error", "Enter a valid amount greater than ₹0.");
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        center_id: targetCenter,
        entry_type: entryType,
        category: entryType === "expense" ? category : "Manual Income",
        description: description.trim() || `${category} (${entryType})`,
        amount: amt,
        hq_commission: 0,
        payment_mode: paymentMode,
        entry_date: entryDate,
        created_by: userId || null,
      };
      if (profile?.tenant_id) payload.tenant_id = profile.tenant_id;

      const { error } = await supabase.from("account_entries").insert([payload]);
      if (error) throw error;

      showToast(
        "success",
        `✅ Logged ${entryType === "expense" ? "Expense" : "Income"} of ₹${amt.toFixed(2)}.`
      );
      setDescription("");
      setAmount("");
      await loadEntries();
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        (err instanceof Error ? err.message : "Failed to add account entry");
      showToast("error", msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteEntry(entry: AccountEntry) {
    if (!confirm(`Delete ${entry.entry_type} entry "${entry.description}" (₹${entry.amount})?`)) {
      return;
    }
    const supabase = createClient();
    if (!supabase) return;

    let delQuery = supabase.from("account_entries").delete().eq("id", entry.id);
    if (scoped && ownCenterId) {
      delQuery = delQuery.eq("center_id", ownCenterId);
    }

    const { error } = await delQuery;
    if (error) {
      showToast("error", error.message);
    } else {
      await logAuditAction(supabase, {
        action: "DELETE_ACCOUNT_ENTRY",
        entity_type: "account_entries",
        entity_id: entry.id,
        center_id: entry.center_id,
        details: {
          entry_type: entry.entry_type,
          category: entry.category,
          amount: entry.amount,
          description: entry.description,
        },
      });
      showToast("success", "Account entry deleted & recorded in audit logs.");
      await loadEntries();
    }
  }

  const isWalletTopUp = (e: AccountEntry) =>
    (e.category || "").toLowerCase().startsWith("wallet top-up");

  // Profit & Loss + HQ Commission Summary (exclude Wallet Top-Up balance transfers from P&L)
  const summary = useMemo(() => {
    const pnlEntries = entries.filter((e) => !isWalletTopUp(e));
    const totalIncome = pnlEntries
      .filter((e) => e.entry_type === "income")
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const totalExpense = pnlEntries
      .filter((e) => e.entry_type === "expense")
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const totalHqCommission = pnlEntries.reduce((s, e) => s + Number(e.hq_commission || 0), 0);
    const netProfit = totalIncome - totalExpense;
    return { totalIncome, totalExpense, netProfit, totalHqCommission };
  }, [entries]);

  // CSV Export (UTF-8 BOM for Malayalam Excel compatibility)
  function handleExportCSV() {
    const headers = [
      "Date",
      "Center Code",
      "Type",
      "Category",
      "Description",
      "Payment Mode",
      "Amount (INR)",
      "HQ Commission (INR)",
    ];
    const rows = entries.map((e) => [
      e.entry_date,
      e.centers?.center_code || e.center_id,
      e.entry_type,
      e.category,
      `"${(e.description || "").replace(/"/g, '""')}"`,
      e.payment_mode,
      Number(e.amount).toFixed(2),
      Number(e.hq_commission || 0).toFixed(2),
    ]);
    rows.push([]);
    rows.push(["SUMMARY", "", "", "", "Total Income", "", summary.totalIncome.toFixed(2), ""]);
    rows.push(["", "", "", "", "Total Expense", "", summary.totalExpense.toFixed(2), ""]);
    rows.push(["", "", "", "", "Net Profit", "", summary.netProfit.toFixed(2), summary.totalHqCommission.toFixed(2)]);

    const csvContent =
      "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Digital_Gramam_PnL_${effectiveDates.from}_to_${effectiveDates.to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Header & Export Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold text-[#009e49] uppercase">
            ACCOUNTS &amp; PERFORMANCE • വരുമാനം, ചെലവ് &amp; ലാഭനഷ്ട കണക്കുകൾ
          </span>
          <h1 className="text-2xl font-extrabold text-[#001f5c]">
            Accounts, Profit &amp; Loss &amp; HQ Commission
          </h1>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-[#001f5c] text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-blue-50"
          >
            <Download className="w-4 h-4 text-[#003da5]" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-[#001f5c] text-white text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-[#003da5]"
          >
            <Printer className="w-4 h-4" /> Print Report
          </button>
        </div>
      </div>

      {toast && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 print:hidden ${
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

      {/* Filter Bar (Today / This Month / Custom Date Range + Multi-Center for HQ/Accountant) */}
      <div className="bg-white rounded-2xl p-4 border border-blue-900/10 shadow-sm flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ["today", "Today (ഇന്ന്)"],
              ["month", "This Month (ഈ മാസം)"],
              ["custom", "Custom Range"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setRangePreset(key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
                rangePreset === key
                  ? "bg-gradient-to-r from-[#003da5] to-[#009e49] text-white shadow-xs"
                  : "bg-slate-100 text-slate-700 hover:bg-blue-50"
              }`}
            >
              {label}
            </button>
          ))}

          {rangePreset === "custom" && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
              />
              <span className="text-xs font-bold text-slate-500">to</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs font-bold"
              />
            </div>
          )}
        </div>

        {!scoped && (
          <select
            value={selectedCenterFilter}
            onChange={(e) => setSelectedCenterFilter(e.target.value)}
            className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold bg-slate-50"
          >
            <option value="all">All Centers (Network P/L)</option>
            {centersList.map((c) => (
              <option key={c.id} value={c.id}>
                {c.center_code} — {c.center_name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Profit & Loss Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-emerald-200 shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-slate-500">Total Income / ആകെ വരുമാനം</span>
            <TrendingUp className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-3xl font-extrabold text-emerald-700">
            ₹{summary.totalIncome.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-red-200 shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-slate-500">Total Expense / ആകെ ചെലവ്</span>
            <TrendingDown className="w-5 h-5 text-red-500" />
          </div>
          <div className="text-3xl font-extrabold text-red-600">
            ₹{summary.totalExpense.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#001f5c] via-[#003da5] to-[#009e49] text-white rounded-2xl p-5 shadow-md">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-emerald-200">
              Net Profit (Income − Expense)
            </span>
            <Wallet className="w-5 h-5 text-amber-300" />
          </div>
          <div className="text-3xl font-extrabold">
            ₹{summary.netProfit.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-blue-100 mt-1">
            Period: {effectiveDates.from} → {effectiveDates.to}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-amber-200 shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-slate-500">
              HQ Commission Share / കമ്മീഷൻ
            </span>
            <Percent className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-3xl font-extrabold text-amber-700">
            ₹{summary.totalHqCommission.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Auto-calculated from services</div>
        </div>
      </div>

      {/* Main Grid: Add Expense/Income Form + Ledger Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Daily Income & Expense Tracker Form */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm space-y-4 print:hidden">
          <h2 className="text-base font-extrabold text-[#001f5c]">
            Log Daily Expense / Income (ദൈനംദിന വരവ്-ചെലവ്)
          </h2>

          <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setEntryType("expense")}
              className={`py-2 rounded-lg text-xs font-extrabold transition ${
                entryType === "expense"
                  ? "bg-red-600 text-white shadow-xs"
                  : "text-slate-600"
              }`}
            >
              Expense (ചെലവ്)
            </button>
            <button
              type="button"
              onClick={() => setEntryType("income")}
              className={`py-2 rounded-lg text-xs font-extrabold transition ${
                entryType === "income"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600"
              }`}
            >
              Income (വരുമാനം)
            </button>
          </div>

          <form onSubmit={handleAddEntry} className="space-y-3">
            {!scoped && centersList.length > 0 && (
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">Center *</label>
                <select
                  value={entryCenterId}
                  onChange={(e) => setEntryCenterId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {centersList.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.center_code} — {c.center_name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {entryType === "expense" && (
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  Expense Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white font-semibold"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.labelMl}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">Amount (₹) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="500"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">Date *</label>
                <input
                  type="date"
                  required
                  value={entryDate}
                  onChange={(e) => setEntryDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#001f5c] mb-1">Payment Mode</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as PaymentMode | "Bank")}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="Bank">Bank Transfer</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#001f5c] mb-1">Description *</label>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  entryType === "expense"
                    ? "e.g., A4 Paper bundle & Epson ink"
                    : "e.g., DTP / Photostat counter cash"
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className={`w-full py-3 rounded-xl text-white font-extrabold text-sm inline-flex items-center justify-center gap-1.5 disabled:opacity-60 ${
                entryType === "expense"
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-emerald-600 hover:bg-emerald-700"
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>
                {saving
                  ? "Saving..."
                  : entryType === "expense"
                  ? "Record Expense"
                  : "Record Income"}
              </span>
            </button>
          </form>
        </div>

        {/* Account Entries Ledger */}
        <div className="lg:col-span-8 bg-white rounded-3xl p-5 sm:p-6 border border-blue-900/10 shadow-sm overflow-x-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-extrabold text-[#001f5c]">
              Transactions Ledger ({entries.length} records)
            </h2>
            <span className="text-xs font-bold text-slate-500">
              {effectiveDates.from} → {effectiveDates.to}
            </span>
          </div>

          {loading ? (
            <div className="h-48 animate-pulse bg-slate-50 rounded-2xl" />
          ) : entries.length === 0 ? (
            <p className="text-sm text-slate-500 py-10 text-center">
              No income or expense entries recorded for this period.
            </p>
          ) : (
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b text-slate-600 text-xs">
                  <th className="py-3 px-3 font-extrabold">Date</th>
                  {!scoped && <th className="py-3 px-3 font-extrabold">Center</th>}
                  <th className="py-3 px-3 font-extrabold">Category &amp; Details</th>
                  <th className="py-3 px-3 font-extrabold">Mode</th>
                  <th className="py-3 px-3 font-extrabold text-right">Amount</th>
                  <th className="py-3 px-3 font-extrabold print:hidden">Del</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3 text-xs whitespace-nowrap text-slate-600">
                      {entry.entry_date}
                    </td>
                    {!scoped && (
                      <td className="py-3 px-3 font-bold text-[#003da5] text-xs">
                        {entry.centers?.center_code || "—"}
                      </td>
                    )}
                    <td className="py-3 px-3">
                      <div className="font-bold text-[#001f5c]">{entry.description}</div>
                      <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5">
                        <span>{entry.category}</span>
                        {isWalletTopUp(entry) && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-50 text-[#003da5] text-[10px] font-bold">
                            Wallet Transfer (Excluded from P&amp;L)
                          </span>
                        )}
                        {Number(entry.hq_commission || 0) > 0 && (
                          <span>• HQ Comm: ₹{Number(entry.hq_commission).toFixed(2)}</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold text-slate-600">
                      {entry.payment_mode}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-extrabold whitespace-nowrap ${
                        entry.entry_type === "income" ? "text-emerald-700" : "text-red-600"
                      }`}
                    >
                      {entry.entry_type === "income" ? "+" : "-"}₹
                      {Number(entry.amount).toFixed(2)}
                    </td>
                    <td className="py-3 px-3 print:hidden">
                      <button
                        type="button"
                        onClick={() => handleDeleteEntry(entry)}
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                        title="Delete Entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
