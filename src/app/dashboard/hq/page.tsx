"use client";

import React, { useEffect, useState } from "react";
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
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import type { AccountEntry, Center, ServiceApplication } from "@/types/saas";
import type { FranchiseApplication } from "@/types/database";

export default function HQOverviewPage() {
  const { role } = useSaaSAuth();
  const [centers, setCenters] = useState<Center[]>([]);
  const [applications, setApplications] = useState<ServiceApplication[]>([]);
  const [franchiseApps, setFranchiseApps] = useState<FranchiseApplication[]>([]);
  const [entries, setEntries] = useState<AccountEntry[]>([]);
  const [loading, setLoading] = useState(true);

  async function fetchOverview() {
    setLoading(true);
    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    const [centersRes, appsRes, entriesRes, franchiseRes] = await Promise.all([
      supabase.from("centers").select("*").order("created_at", { ascending: false }),
      supabase
        .from("service_applications")
        .select("*, customers(full_name, phone), centers(center_code, center_name)")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("account_entries")
        .select("*")
        .order("entry_date", { ascending: false })
        .limit(500),
      supabase
        .from("franchise_applications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    setCenters((centersRes.data as Center[]) || []);
    setApplications((appsRes.data as ServiceApplication[]) || []);
    setEntries((entriesRes.data as AccountEntry[]) || []);
    setFranchiseApps((franchiseRes.data as FranchiseApplication[]) || []);
    setLoading(false);
  }

  useEffect(() => {
    fetchOverview();
  }, []);

  const todayISO = new Date().toISOString().slice(0, 10);

  const activeCentersCount = centers.filter((c) => c.is_active).length;

  const isWalletTopUp = (e: AccountEntry) =>
    (e.category || "").toLowerCase().startsWith("wallet top-up");

  const pendingTopUpsCount = entries.filter(
    (e) => (e.category || "").toLowerCase() === "wallet top-up (pending)"
  ).length;

  const pnlEntries = entries.filter((e) => !isWalletTopUp(e));

  const todayRevenue = pnlEntries
    .filter(
      (e) =>
        e.entry_type === "income" &&
        (e.entry_date?.slice(0, 10) === todayISO || e.created_at?.slice(0, 10) === todayISO)
    )
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const totalIncome = pnlEntries
    .filter((e) => e.entry_type === "income")
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const totalExpense = pnlEntries
    .filter((e) => e.entry_type === "expense")
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const netProfit = totalIncome - totalExpense;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold text-[#009e49] uppercase">
            HEAD OFFICE COMMAND CENTER • ഹെഡ് ഓഫീസ് ഡാഷ്‌ബോർഡ്
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#001f5c]">
            Digital Gramam HQ Overview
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
            <Plus className="w-4 h-4" /> Add Center
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-blue-900/10 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500">
              Total Active Centers / ആക്ടീവ് സെന്ററുകൾ
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#003da5] flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-[#001f5c]">
            {loading ? "..." : activeCentersCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Total registered: {centers.length}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-blue-900/10 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500">
              Today&apos;s Network Revenue / ഇന്നത്തെ വരുമാനം
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#009e49] flex items-center justify-center">
              <IndianRupee className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-[#009e49]">
            {loading ? "..." : `₹${todayRevenue.toLocaleString("en-IN")}`}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Date: {todayISO}</div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-blue-900/10 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500">
              Applications Processed / അപേക്ഷകൾ
            </span>
            <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <FileCheck2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-[#001f5c]">
            {loading ? "..." : applications.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Pending:{" "}
            {applications.filter((a) => a.status === "Received" || a.status === "Processing").length}
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#001f5c] via-[#003da5] to-[#009e49] text-white rounded-2xl p-5 shadow-md">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-emerald-200">
              Network Net Profit / അറ്റ ലാഭം
            </span>
            <TrendingUp className="w-5 h-5 text-amber-300" />
          </div>
          <div className="text-3xl font-extrabold">
            {loading ? "..." : `₹${netProfit.toLocaleString("en-IN")}`}
          </div>
          <div className="text-[11px] text-blue-100 mt-1">
            Income ₹{totalIncome.toLocaleString("en-IN")} − Expense ₹
            {totalExpense.toLocaleString("en-IN")}
          </div>
        </div>
      </div>

      {/* Quick HQ Navigation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Link
          href="/dashboard/hq/centers"
          className="bg-white rounded-2xl p-5 border border-blue-900/10 hover:border-[#009e49] hover:shadow-md transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#003da5] flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[#001f5c]">Center Management</h3>
              <p className="text-xs text-slate-500">Add/Edit centers &amp; renewal dates</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </Link>

        <Link
          href="/dashboard/hq/wallet-approvals"
          className="bg-white rounded-2xl p-5 border border-blue-900/10 hover:border-emerald-500 hover:shadow-md transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#009e49] flex items-center justify-center">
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
              <p className="text-xs text-slate-500">Verify UTR &amp; credit center wallets</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </Link>

        <Link
          href="/dashboard/hq/services"
          className="bg-white rounded-2xl p-5 border border-blue-900/10 hover:border-[#009e49] hover:shadow-md transition flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[#001f5c]">Master Service Catalog</h3>
              <p className="text-xs text-slate-500">Fees, service charges &amp; HQ commission</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </Link>

        {role === "super_admin" && (
          <Link
            href="/dashboard/hq/audit-logs"
            className="bg-white rounded-2xl p-5 border border-blue-900/10 hover:border-amber-400 hover:shadow-md transition flex items-center justify-between"
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm text-[#001f5c]">Security Audit Logs</h3>
                <p className="text-xs text-slate-500">Track critical admin &amp; owner actions</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </Link>
        )}
      </div>

      {/* Incoming Franchise Applications Preview */}
      <div className="bg-white rounded-3xl p-6 border-2 border-emerald-500/25 shadow-sm overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <span className="text-[11px] font-extrabold text-[#009e49] uppercase">
              FRANCHISE INQUIRIES • ഫ്രാഞ്ചൈസി അപേക്ഷകൾ
            </span>
            <h2 className="text-lg font-extrabold text-[#001f5c]">
              Incoming Franchise Applications (
              {franchiseApps.filter((f) => f.status === "pending").length} Pending)
            </h2>
          </div>
          <Link
            href="/dashboard/hq/franchise-applications"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white text-xs font-extrabold inline-flex items-center gap-1"
          >
            Review &amp; Approve All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {franchiseApps.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            No franchise applications submitted yet (or check RLS SELECT policy on{" "}
            <code>franchise_applications</code>).
          </p>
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
                <tr key={fa.id} className="hover:bg-slate-50/70">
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
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold capitalize ${
                        fa.status === "approved"
                          ? "bg-emerald-100 text-emerald-800"
                          : fa.status === "rejected"
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {fa.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Recent Network Applications Table */}
      <div className="bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm overflow-x-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-extrabold text-[#001f5c]">
            Recent Network Service Applications (സമീപകാല അപേക്ഷകൾ)
          </h2>
          <Link
            href="/dashboard/center/applications"
            className="text-xs font-extrabold text-[#003da5] hover:underline"
          >
            Manage All →
          </Link>
        </div>

        {applications.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">
            No service applications logged yet.
          </p>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600 text-xs">
                <th className="py-3 px-4 font-extrabold">Center</th>
                <th className="py-3 px-4 font-extrabold">Customer</th>
                <th className="py-3 px-4 font-extrabold">Service &amp; Ack No</th>
                <th className="py-3 px-4 font-extrabold">Amount</th>
                <th className="py-3 px-4 font-extrabold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {applications.slice(0, 10).map((app) => (
                <tr key={app.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-bold text-[#003da5]">
                    {app.centers?.center_code || app.center_id.slice(0, 8)}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-800">
                      {app.customers?.full_name || "Customer"}
                    </div>
                    <div className="text-[11px] text-slate-500">{app.customers?.phone}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-[#001f5c]">
                      {app.service_name || "Service"}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Ack: {app.govt_ack_no || "—"}
                    </div>
                  </td>
                  <td className="py-3 px-4 font-extrabold text-emerald-700">
                    ₹{Number(app.total_amount || 0).toFixed(2)} ({app.payment_mode})
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-blue-50 text-[#003da5]">
                      {app.status}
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
