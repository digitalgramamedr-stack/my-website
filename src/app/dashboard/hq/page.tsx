"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  IndianRupee,
  FileCheck2,
  TrendingUp,
  Plus,
  ClipboardList,
  ShieldAlert,
  ArrowRight,
  RefreshCw,
  Wallet,
  Users,
  CreditCard,
  Percent,
  Landmark,
  BarChart3,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import type {
  AccountEntry,
  Center,
  CommissionLedgerEntry,
  PanApplication,
  ServiceApplication,
} from "@/types/saas";
import type { FranchiseApplication } from "@/types/database";

type DatePreset = "today" | "yesterday" | "week" | "month" | "last_month" | "custom";

function computeDateRange(preset: DatePreset, customFrom: string, customTo: string) {
  const now = new Date();
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const today = fmt(now);

  if (preset === "today") return { from: today, to: today };
  if (preset === "yesterday") {
    const y = new Date(now);
    y.setDate(y.getDate() - 1);
    const ys = fmt(y);
    return { from: ys, to: ys };
  }
  if (preset === "week") {
    const w = new Date(now);
    w.setDate(w.getDate() - 6);
    return { from: fmt(w), to: today };
  }
  if (preset === "month") {
    return { from: `${today.slice(0, 7)}-01`, to: today };
  }
  if (preset === "last_month") {
    const firstLast = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastLast = new Date(now.getFullYear(), now.getMonth(), 0);
    return { from: fmt(firstLast), to: fmt(lastLast) };
  }
  return { from: customFrom, to: customTo };
}

export default function HQOverviewPage() {
  const { role } = useSaaSAuth();
  const todayISO = new Date().toISOString().slice(0, 10);
  const [preset, setPreset] = useState<DatePreset>("month");
  const [customFrom, setCustomFrom] = useState(`${todayISO.slice(0, 7)}-01`);
  const [customTo, setCustomTo] = useState(todayISO);

  const [centers, setCenters] = useState<Center[]>([]);
  const [applications, setApplications] = useState<ServiceApplication[]>([]);
  const [panApps, setPanApps] = useState<PanApplication[]>([]);
  const [franchiseApps, setFranchiseApps] = useState<FranchiseApplication[]>([]);
  const [entries, setEntries] = useState<AccountEntry[]>([]);
  const [commissions, setCommissions] = useState<CommissionLedgerEntry[]>([]);
  const [customersCount, setCustomersCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const range = useMemo(
    () => computeDateRange(preset, customFrom, customTo),
    [preset, customFrom, customTo]
  );

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    const [centersRes, appsRes, entriesRes, franchiseRes, custRes, panRes, commRes] =
      await Promise.all([
        supabase.from("centers").select("*").order("created_at", { ascending: false }),
        supabase
          .from("service_applications")
          .select("*, customers(full_name, phone), centers(center_code, center_name)")
          .order("created_at", { ascending: false })
          .limit(200),
        supabase
          .from("account_entries")
          .select("*")
          .order("entry_date", { ascending: false })
          .limit(600),
        supabase
          .from("franchise_applications")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(20),
        supabase.from("customers").select("id", { count: "exact", head: true }),
        supabase
          .from("pan_applications")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200),
        supabase
          .from("pan_commission_ledger")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200),
      ]);

    setCenters((centersRes.data as Center[]) || []);
    setApplications((appsRes.data as ServiceApplication[]) || []);
    setEntries((entriesRes.data as AccountEntry[]) || []);
    setFranchiseApps((franchiseRes.data as FranchiseApplication[]) || []);
    setCustomersCount(custRes.count || 0);
    setPanApps((panRes.data as PanApplication[]) || []);
    setCommissions((commRes.data as CommissionLedgerEntry[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const inRange = (iso?: string | null) => {
    if (!iso) return false;
    const d = iso.slice(0, 10);
    return d >= range.from && d <= range.to;
  };

  const isWalletTopUp = (e: AccountEntry) =>
    (e.category || "").toLowerCase().startsWith("wallet top-up");

  const activeCentersCount = centers.filter((c) => c.is_active).length;
  const suspendedCentersCount = centers.length - activeCentersCount;
  const pendingTopUpsCount = entries.filter(
    (e) => (e.category || "").toLowerCase() === "wallet top-up (pending)"
  ).length;

  const rangedEntries = entries.filter((e) => !isWalletTopUp(e) && inRange(e.entry_date || e.created_at));
  const rangedApps = applications.filter((a) => inRange(a.created_at));
  const rangedPanApps = panApps.filter((p) => inRange(p.created_at));

  const totalServiceRevenue = rangedEntries
    .filter((e) => e.entry_type === "income")
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const totalExpenses = rangedEntries
    .filter((e) => e.entry_type === "expense")
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const commissionPayable = commissions
    .filter((c) => c.status === "accrued" || c.status === "approved")
    .reduce((s, c) => s + Number(c.franchise_share || 0), 0);

  const commissionPaid = commissions
    .filter((c) => c.status === "settled")
    .reduce((s, c) => s + Number(c.franchise_share || 0), 0);

  const dgNetRevenue =
    commissions.reduce((s, c) => s + Number(c.ho_share || 0), 0) ||
    Math.max(0, totalServiceRevenue - totalExpenses);

  const pendingPaymentsCount =
    applications.filter((a) => a.payment_status === "unpaid" || a.payment_mode === "Credit").length +
    panApps.filter((p) => p.payment_status === "pending").length;

  // Chart 1: Franchise Performance (Top 6 centers by income)
  const franchisePerf = useMemo(() => {
    const map = new Map<string, { label: string; amount: number }>();
    centers.forEach((c) => map.set(c.id, { label: c.center_code || c.center_name, amount: 0 }));
    rangedEntries
      .filter((e) => e.entry_type === "income")
      .forEach((e) => {
        const prev = map.get(e.center_id) || { label: e.center_id.slice(0, 6), amount: 0 };
        prev.amount += Number(e.amount || 0);
        map.set(e.center_id, prev);
      });
    const list = Array.from(map.values())
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 6);
    const max = Math.max(1, ...list.map((i) => i.amount));
    return { list, max };
  }, [centers, rangedEntries]);

  // Chart 2: Service-Wise Revenue Breakdown (Top 6 services)
  const servicePerf = useMemo(() => {
    const map = new Map<string, number>();
    rangedApps.forEach((a) => {
      const key = a.service_name || "Digital Service";
      map.set(key, (map.get(key) || 0) + Number(a.service_charge || a.total_amount || 0));
    });
    rangedPanApps.forEach((p) => {
      const key = `PAN (${p.form_code})`;
      map.set(key, (map.get(key) || 0) + Number(p.service_charge || 0));
    });
    const list = Array.from(map.entries())
      .map(([label, amount]) => ({ label, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 6);
    const max = Math.max(1, ...list.map((i) => i.amount));
    return { list, max };
  }, [rangedApps, rangedPanApps]);

  // Chart 3: Monthly Revenue Trend (Last 6 months)
  const monthlyTrend = useMemo(() => {
    const buckets: { month: string; income: number; expense: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const inc = entries
        .filter((e) => !isWalletTopUp(e) && e.entry_type === "income" && (e.entry_date || "").startsWith(ym))
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      const exp = entries
        .filter((e) => !isWalletTopUp(e) && e.entry_type === "expense" && (e.entry_date || "").startsWith(ym))
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      buckets.push({ month: ym, income: inc, expense: exp });
    }
    const max = Math.max(1, ...buckets.map((b) => Math.max(b.income, b.expense)));
    return { buckets, max };
  }, [entries]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold text-[#009e49] uppercase">
            DIGITAL GRAMAM PRIVATE LIMITED • HEAD OFFICE COMMAND CENTER
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#001f5c]">
            Head Office Analytics &amp; Operations
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={fetchOverview}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <Link
            href="/dashboard/hq/centers"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow"
          >
            <Plus className="w-4 h-4" /> Add Franchise
          </Link>
        </div>
      </div>

      {/* Date Filter Bar */}
      <div className="bg-white rounded-2xl p-3.5 border border-blue-900/10 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["today", "Today"],
              ["yesterday", "Yesterday"],
              ["week", "This Week"],
              ["month", "This Month"],
              ["last_month", "Last Month"],
              ["custom", "Custom Range"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPreset(key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                preset === key
                  ? "bg-gradient-to-r from-[#003da5] to-[#009e49] text-white shadow-xs"
                  : "bg-slate-100 text-slate-700 hover:bg-blue-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
          {preset === "custom" ? (
            <>
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="rounded-lg border border-slate-300 px-2 py-1"
              />
              <span>to</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="rounded-lg border border-slate-300 px-2 py-1"
              />
            </>
          ) : (
            <span className="px-3 py-1 rounded-lg bg-blue-50 text-[#003da5]">
              Period: {range.from} → {range.to}
            </span>
          )}
        </div>
      </div>

      {/* Primary KPI Cards (8 Enterprise Metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-blue-900/10 shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-slate-500">Franchises (Active / Suspended)</span>
            <Building2 className="w-5 h-5 text-[#003da5]" />
          </div>
          <div className="text-3xl font-extrabold text-[#001f5c]">
            {loading ? "..." : centers.length}
          </div>
          <div className="text-[11px] font-bold mt-1 flex gap-2">
            <span className="text-emerald-700">Active: {activeCentersCount}</span>
            <span className="text-red-600">Suspended: {suspendedCentersCount}</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-blue-900/10 shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-slate-500">Total Customers &amp; Applications</span>
            <Users className="w-5 h-5 text-sky-600" />
          </div>
          <div className="text-3xl font-extrabold text-[#001f5c]">
            {loading ? "..." : customersCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Apps in Period: <strong>{rangedApps.length}</strong> • Pending:{" "}
            <strong>
              {applications.filter((a) => !["Completed", "Delivered", "Cancelled"].includes(a.status)).length}
            </strong>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-blue-900/10 shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-slate-500">Service Revenue / Expenses</span>
            <IndianRupee className="w-5 h-5 text-[#009e49]" />
          </div>
          <div className="text-3xl font-extrabold text-[#009e49]">
            ₹{totalServiceRevenue.toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-red-600 font-bold mt-1">
            Expenses: ₹{totalExpenses.toLocaleString("en-IN")} • Pending Pay: {pendingPaymentsCount}
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#001f5c] via-[#003da5] to-[#009e49] text-white rounded-2xl p-5 shadow-md">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-emerald-200">
              DIGITAL GRAMAM Net Revenue
            </span>
            <TrendingUp className="w-5 h-5 text-amber-300" />
          </div>
          <div className="text-3xl font-extrabold">
            ₹{dgNetRevenue.toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-blue-100 mt-1">
            Comm Payable: ₹{commissionPayable.toFixed(0)} • Paid: ₹{commissionPaid.toFixed(0)}
          </div>
        </div>
      </div>

      {/* PAN Statistics Bar */}
      <div className="bg-white rounded-2xl p-5 border border-blue-900/10 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#003da5]" />
            <h2 className="text-base font-extrabold text-[#001f5c]">
              UTI PAN Application Statistics (Period: {range.from} → {range.to})
            </h2>
          </div>
          <Link
            href="/dashboard/hq/pan"
            className="text-xs font-extrabold text-[#003da5] hover:underline"
          >
            Open HQ PAN Control →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: "Total PAN Apps", val: rangedPanApps.length, cls: "bg-blue-50 text-[#001f5c]" },
            {
              label: "New PAN (93-96)",
              val: rangedPanApps.filter((p) => p.service_type === "new_pan").length,
              cls: "bg-emerald-50 text-emerald-900",
            },
            {
              label: "Corrections (CR)",
              val: rangedPanApps.filter((p) => p.service_type === "correction").length,
              cls: "bg-amber-50 text-amber-900",
            },
            {
              label: "Submitted / Processing",
              val: rangedPanApps.filter((p) => ["Submitted", "Processing"].includes(p.status)).length,
              cls: "bg-indigo-50 text-indigo-900",
            },
            {
              label: "Completed",
              val: rangedPanApps.filter((p) => p.status === "Completed").length,
              cls: "bg-teal-50 text-teal-900",
            },
          ].map((stat) => (
            <div key={stat.label} className={`rounded-xl p-3 ${stat.cls}`}>
              <div className="text-[11px] font-bold opacity-80">{stat.label}</div>
              <div className="text-2xl font-extrabold mt-0.5">{stat.val}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 3 Visual Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Monthly Revenue Chart */}
        <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#001f5c] inline-flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-[#003da5]" /> Monthly Revenue vs Expense
            </h3>
            <span className="text-[10px] font-bold text-slate-400">Last 6 Months</span>
          </div>
          <div className="flex items-end justify-between gap-2 h-44 pt-4">
            {monthlyTrend.buckets.map((b) => (
              <div key={b.month} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                <div className="w-full flex items-end justify-center gap-1 h-32">
                  <div
                    className="w-3.5 rounded-t-md bg-gradient-to-t from-[#003da5] to-[#009e49]"
                    style={{ height: `${Math.max(6, (b.income / monthlyTrend.max) * 100)}%` }}
                    title={`Income: ₹${b.income.toFixed(0)}`}
                  />
                  <div
                    className="w-3 rounded-t-md bg-red-400"
                    style={{ height: `${Math.max(4, (b.expense / monthlyTrend.max) * 100)}%` }}
                    title={`Expense: ₹${b.expense.toFixed(0)}`}
                  />
                </div>
                <span className="text-[10px] font-bold text-slate-500">{b.month.slice(5)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Franchise Performance Chart */}
        <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm space-y-3">
          <h3 className="text-sm font-extrabold text-[#001f5c] inline-flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-[#009e49]" /> Franchise Performance
          </h3>
          {franchisePerf.list.length === 0 ? (
            <p className="text-xs text-slate-400 py-10 text-center">No franchise revenue yet.</p>
          ) : (
            <div className="space-y-3">
              {franchisePerf.list.map((f) => (
                <div key={f.label} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-[#001f5c] truncate">{f.label}</span>
                    <span className="text-emerald-700">₹{f.amount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#003da5] to-[#009e49] rounded-full"
                      style={{ width: `${Math.max(4, (f.amount / franchisePerf.max) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Service-Wise Revenue Chart */}
        <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm space-y-3">
          <h3 className="text-sm font-extrabold text-[#001f5c] inline-flex items-center gap-1.5">
            <FileCheck2 className="w-4 h-4 text-indigo-600" /> Service-Wise Revenue
          </h3>
          {servicePerf.list.length === 0 ? (
            <p className="text-xs text-slate-400 py-10 text-center">No services recorded in period.</p>
          ) : (
            <div className="space-y-3">
              {servicePerf.list.map((s) => (
                <div key={s.label} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-slate-700 truncate">{s.label}</span>
                    <span className="text-[#003da5]">₹{s.amount.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full"
                      style={{ width: `${Math.max(4, (s.amount / servicePerf.max) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick HQ Navigation Modules */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Link
          href="/dashboard/hq/commissions"
          className="bg-white rounded-2xl p-4 border border-blue-900/10 hover:border-[#009e49] hover:shadow-md transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#009e49] flex items-center justify-center">
              <Percent className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[#001f5c]">Commission Rules</h3>
              <p className="text-xs text-slate-500">Configure splits &amp; ledger</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </Link>

        <Link
          href="/dashboard/hq/settlements"
          className="bg-white rounded-2xl p-4 border border-blue-900/10 hover:border-[#009e49] hover:shadow-md transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#003da5] flex items-center justify-center">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[#001f5c]">Settlements</h3>
              <p className="text-xs text-slate-500">3 payout models &amp; UTR</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </Link>

        <Link
          href="/dashboard/hq/wallet-approvals"
          className="bg-white rounded-2xl p-4 border border-blue-900/10 hover:border-emerald-500 hover:shadow-md transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[#001f5c]">
                UPI Wallet Approvals{" "}
                {pendingTopUpsCount > 0 && (
                  <span className="ml-1 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px]">
                    {pendingTopUpsCount}
                  </span>
                )}
              </h3>
              <p className="text-xs text-slate-500">Verify UTR &amp; credit</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </Link>

        <Link
          href={role === "super_admin" ? "/dashboard/hq/audit-logs" : "/dashboard/hq/services"}
          className="bg-white rounded-2xl p-4 border border-blue-900/10 hover:border-amber-400 hover:shadow-md transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
              {role === "super_admin" ? (
                <ShieldAlert className="w-5 h-5" />
              ) : (
                <ClipboardList className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[#001f5c]">
                {role === "super_admin" ? "Security Audit Logs" : "Master Services"}
              </h3>
              <p className="text-xs text-slate-500">
                {role === "super_admin" ? "Immutable compliance trail" : "Services & fees"}
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </Link>
      </div>

      {/* Incoming Franchise Applications Preview */}
      <div className="bg-white rounded-3xl p-6 border-2 border-emerald-500/20 shadow-sm overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-lg font-extrabold text-[#001f5c]">
            Incoming Franchise Applications (
            {franchiseApps.filter((f) => f.status === "pending").length} Pending)
          </h2>
          <Link
            href="/dashboard/hq/franchise-applications"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white text-xs font-extrabold inline-flex items-center gap-1"
          >
            Review &amp; Approve All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {franchiseApps.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">No franchise applications yet.</p>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600 text-xs">
                <th className="py-3 px-4 font-extrabold">Applicant</th>
                <th className="py-3 px-4 font-extrabold">Location</th>
                <th className="py-3 px-4 font-extrabold">Plan</th>
                <th className="py-3 px-4 font-extrabold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {franchiseApps.slice(0, 5).map((fa) => (
                <tr key={fa.id}>
                  <td className="py-3 px-4">
                    <div className="font-extrabold text-[#001f5c]">{fa.applicant_name}</div>
                    <div className="text-[11px] text-slate-500">{fa.phone}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-bold">{fa.location_city}</div>
                    <div className="text-[11px] text-slate-500">{fa.district}</div>
                  </td>
                  <td className="py-3 px-4 font-bold text-[#003da5]">{fa.plan_selected}</td>
                  <td className="py-3 px-4">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold capitalize bg-amber-100 text-amber-900">
                      {fa.status}
                    </span>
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
