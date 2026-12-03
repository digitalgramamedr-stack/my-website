"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileSpreadsheet,
  Clock,
  IndianRupee,
  Wallet,
  Users,
  CreditCard,
  MessageCircle,
  Plus,
  Building2,
  Globe,
  Ticket,
  Receipt,
  TrendingDown,
  Percent,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import { isCenterScopedRole } from "@/lib/saas/rbac";
import PortalLauncherGrid from "@/components/dashboard/PortalLauncherGrid";
import type { AccountEntry, Center, ServiceApplication } from "@/types/saas";

export default function CenterOverviewPage() {
  const { role, profile, center } = useSaaSAuth();
  const [centersList, setCentersList] = useState<Center[]>([]);
  const [activeCenterId, setActiveCenterId] = useState<string>("");
  const [applications, setApplications] = useState<ServiceApplication[]>([]);
  const [todayEntries, setTodayEntries] = useState<AccountEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const scoped = isCenterScopedRole(role);
  const effectiveCenterId = scoped
    ? profile?.center_id || center?.id || ""
    : activeCenterId || center?.id || "";

  useEffect(() => {
    async function loadCenters() {
      if (scoped) {
        if (profile?.center_id || center?.id) {
          setActiveCenterId(profile?.center_id || center?.id || "");
        }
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
    loadCenters();
  }, [scoped, profile?.center_id, center?.id, activeCenterId]);

  useEffect(() => {
    async function loadMetrics() {
      setLoading(true);
      const supabase = createClient();
      if (!supabase || !effectiveCenterId) {
        setLoading(false);
        return;
      }

      const todayISO = new Date().toISOString().slice(0, 10);
      const monthStartISO = `${todayISO.slice(0, 7)}-01`;

      const [appsRes, accRes] = await Promise.all([
        supabase
          .from("service_applications")
          .select("*, customers(full_name, phone, whatsapp)")
          .eq("center_id", effectiveCenterId)
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("account_entries")
          .select("*")
          .eq("center_id", effectiveCenterId)
          .eq("entry_type", "income")
          .gte("entry_date", monthStartISO),
      ]);

      setApplications((appsRes.data as ServiceApplication[]) || []);
      setTodayEntries((accRes.data as AccountEntry[]) || []);
      setLoading(false);
    }
    loadMetrics();
  }, [effectiveCenterId]);

  const todayISO = new Date().toISOString().slice(0, 10);
  const todaysApps = applications.filter((a) => a.created_at?.slice(0, 10) === todayISO);
  const pendingDeliveries = applications.filter((a) => a.status !== "Delivered");
  const todayCollection = todayEntries
    .filter((e) => !(e.category || "").startsWith("Wallet Top-Up") && e.entry_date === todayISO)
    .reduce((s, e) => s + Number(e.amount || 0), 0);
  const monthRevenue = todayEntries
    .filter((e) => !(e.category || "").startsWith("Wallet Top-Up"))
    .reduce((s, e) => s + Number(e.amount || 0), 0);
  const currentCenterObj =
    centersList.find((c) => c.id === effectiveCenterId) || center;

  return (
    <div className="space-y-6">
      {/* Header + Optional HQ Center Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold text-[#009e49] uppercase">
            FRANCHISE CENTER OPERATIONS • സെന്റർ ഡാഷ്‌ബോർഡ്
          </span>
          <h1 className="text-2xl font-extrabold text-[#001f5c]">
            {currentCenterObj
              ? `${currentCenterObj.center_name} (${currentCenterObj.center_code})`
              : "Franchise Center Overview"}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
          <Link
            href="/dashboard/center/online-services"
            className="px-4 py-2.5 rounded-xl bg-white border-2 border-[#003da5] text-[#003da5] text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-blue-50 transition"
          >
            <Globe className="w-4 h-4" /> Online Services
          </Link>
          <Link
            href="/dashboard/center/applications"
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow"
          >
            <Plus className="w-4 h-4" /> New Application
          </Link>
        </div>
      </div>

      {!effectiveCenterId && !loading && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 text-sm font-semibold text-amber-900">
          No center is currently assigned to your profile. Please ask HQ Super Admin to link your{" "}
          <code>center_id</code>.
        </div>
      )}

      {/* Franchise Quick Actions Bar (Section 6 Specification) */}
      <div className="bg-white rounded-2xl p-4 border border-blue-900/10 shadow-xs space-y-2.5">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
          Quick Counter Actions • വേഗത്തിലുള്ള പ്രവർത്തനങ്ങൾ
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { href: "/dashboard/center/customers", label: "+ Add Customer", icon: Users, cls: "bg-blue-50 text-[#003da5] border-blue-200" },
            { href: "/dashboard/center/tokens", label: "Generate Token", icon: Ticket, cls: "bg-amber-50 text-amber-900 border-amber-300" },
            { href: "/dashboard/center/pan/new", label: "+ New PAN App", icon: CreditCard, cls: "bg-emerald-50 text-emerald-900 border-emerald-300" },
            { href: "/dashboard/center/applications", label: "+ New Service", icon: FileSpreadsheet, cls: "bg-indigo-50 text-indigo-900 border-indigo-200" },
            { href: "/dashboard/center/payments", label: "Collect Payment / Receipt", icon: Receipt, cls: "bg-teal-50 text-teal-900 border-teal-200" },
            { href: "/dashboard/accounts", label: "+ Add Expense", icon: TrendingDown, cls: "bg-rose-50 text-rose-800 border-rose-200" },
            { href: "/dashboard/center/commissions", label: "My Commissions", icon: Percent, cls: "bg-purple-50 text-purple-900 border-purple-200" },
          ].map((act) => {
            const Icon = act.icon;
            return (
              <Link
                key={act.href}
                href={act.href}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-extrabold hover:shadow-xs transition ${act.cls}`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{act.label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-blue-900/10 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500">
              Today&apos;s Applications / ഇന്നത്തെ അപേക്ഷകൾ
            </span>
            <FileSpreadsheet className="w-5 h-5 text-[#003da5]" />
          </div>
          <div className="text-3xl font-extrabold text-[#001f5c]">
            {loading ? "..." : todaysApps.length}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-blue-900/10 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500">
              Pending Deliveries / നൽകാനുള്ളവ
            </span>
            <Clock className="w-5 h-5 text-amber-500" />
          </div>
          <div className="text-3xl font-extrabold text-amber-600">
            {loading ? "..." : pendingDeliveries.length}
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-blue-900/10 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-500">
              Revenue Tracker / വരുമാനം
            </span>
            <IndianRupee className="w-5 h-5 text-[#009e49]" />
          </div>
          <div className="text-3xl font-extrabold text-[#009e49]">
            {loading ? "..." : `₹${todayCollection.toLocaleString("en-IN")}`}
          </div>
          <div className="text-[11px] font-bold text-slate-500 mt-1">
            This Month: ₹{monthRevenue.toLocaleString("en-IN")}
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#001f5c] via-[#003da5] to-[#009e49] text-white rounded-2xl p-5 shadow-md flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-emerald-200">
                Center Wallet Balance / വാലറ്റ്
              </span>
              <Wallet className="w-5 h-5 text-amber-300" />
            </div>
            <div className="text-3xl font-extrabold">
              ₹{Number(currentCenterObj?.wallet_balance || 0).toFixed(2)}
            </div>
          </div>
          <Link
            href="/dashboard/center/wallet"
            className="mt-3 w-full py-2 rounded-xl bg-amber-400 text-[#001f5c] text-xs font-extrabold text-center hover:bg-amber-300 transition"
          >
            + Add Money via UPI / Pay PAN
          </Link>
        </div>
      </div>

      {/* Direct Govt, Revenue, K-SMART & Utility Portal Thumbnails */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-blue-900/10 shadow-sm">
        <PortalLauncherGrid compact />
      </div>

      {/* Quick Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          href="/dashboard/center/customers"
          className="bg-white rounded-2xl p-5 border border-blue-900/10 hover:border-[#009e49] transition flex items-center gap-3.5 shadow-sm"
        >
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#003da5] flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="font-extrabold text-sm text-[#001f5c]">Customer CRM</div>
            <div className="text-xs text-slate-500">Search &amp; add walk-in customers</div>
          </div>
        </Link>

        <Link
          href="/partner/orders/new"
          className="bg-white rounded-2xl p-5 border border-blue-900/10 hover:border-[#009e49] transition flex items-center gap-3.5 shadow-sm"
        >
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#009e49] flex items-center justify-center">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <div className="font-extrabold text-sm text-[#001f5c]">Send to HQ for B2B Print</div>
            <div className="text-xs text-slate-500">Order PVC Cards, Stamps &amp; Bulk Print</div>
          </div>
        </Link>

        <Link
          href="/dashboard/accounts"
          className="bg-white rounded-2xl p-5 border border-blue-900/10 hover:border-[#009e49] transition flex items-center gap-3.5 shadow-sm"
        >
          <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
            <IndianRupee className="w-5 h-5" />
          </div>
          <div>
            <div className="font-extrabold text-sm text-[#001f5c]">Center Profit &amp; Loss</div>
            <div className="text-xs text-slate-500">Log expenses &amp; download reports</div>
          </div>
        </Link>
      </div>

      {/* Pending Deliveries List */}
      <div className="bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-extrabold text-[#001f5c]">
            Pending Deliveries &amp; Active Jobs (തീർപ്പാക്കാനുള്ള അപേക്ഷകൾ)
          </h2>
          <Link
            href="/dashboard/center/applications"
            className="text-xs font-extrabold text-[#003da5] hover:underline"
          >
            Open Kanban Board →
          </Link>
        </div>

        {pendingDeliveries.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">
            All applications are delivered! Great job.
          </p>
        ) : (
          <div className="space-y-2.5">
            {pendingDeliveries.slice(0, 8).map((app) => {
              const rawPhone = (app.customers?.whatsapp || app.customers?.phone || "").replace(
                /\D/g,
                ""
              );
              const waPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
              const waText = encodeURIComponent(
                `നമസ്കാരം ${app.customers?.full_name || ""},\nനിങ്ങളുടെ "${
                  app.service_name || "Service"
                }" അപേക്ഷയുടെ (Ack No: ${app.govt_ack_no || "N/A"}) ഇപ്പോഴത്തെ സ്റ്റാറ്റസ്: *${
                  app.status
                }*.\n— ${currentCenterObj?.center_name || "Digital Gramam CSC"}`
              );

              return (
                <div
                  key={app.id}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-extrabold text-sm text-[#001f5c]">
                      {app.customers?.full_name || "Customer"} — {app.service_name}
                    </div>
                    <div className="text-xs text-slate-500">
                      Ack: {app.govt_ack_no || "—"} • ₹{Number(app.total_amount).toFixed(2)} (
                      {app.payment_mode})
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900">
                      {app.status}
                    </span>
                    {waPhone && (
                      <a
                        href={`https://wa.me/${waPhone}?text=${waText}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1 hover:bg-emerald-700"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                    )}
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
