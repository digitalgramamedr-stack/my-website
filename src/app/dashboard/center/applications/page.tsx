"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  MessageCircle,
  CreditCard,
  LayoutGrid,
  List,
  CheckCircle2,
  AlertCircle,
  X,
  Search,
  Wallet,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import { isCenterScopedRole } from "@/lib/saas/rbac";
import type {
  Center,
  Customer,
  PaymentMode,
  ServiceAppStatus,
  ServiceApplication,
  ServiceCatalogItem,
} from "@/types/saas";

const STATUS_COLUMNS: { key: ServiceAppStatus; labelMl: string; color: string }[] = [
  { key: "New", labelMl: "പുതിയത് (New)", color: "bg-slate-100 text-slate-800 border-slate-300" },
  { key: "Documents Pending", labelMl: "രേഖകൾ ബാക്കി (Docs Pending)", color: "bg-orange-50 text-orange-900 border-orange-300" },
  { key: "Ready for Submission", labelMl: "സമർപ്പിക്കാൻ തയ്യാർ (Ready)", color: "bg-cyan-50 text-cyan-900 border-cyan-300" },
  { key: "Submitted", labelMl: "സമർപ്പിച്ചു (Submitted)", color: "bg-indigo-50 text-indigo-900 border-indigo-300" },
  { key: "Processing", labelMl: "നടപടിയിൽ (Processing)", color: "bg-amber-50 text-amber-900 border-amber-300" },
  { key: "On Hold", labelMl: "ഹോൾഡ് (On Hold)", color: "bg-yellow-50 text-yellow-900 border-yellow-300" },
  { key: "Approved", labelMl: "അംഗീകരിച്ചു (Approved)", color: "bg-blue-50 text-[#003da5] border-blue-300" },
  { key: "Completed", labelMl: "പൂർത്തിയായി (Completed)", color: "bg-emerald-50 text-emerald-900 border-emerald-300" },
  { key: "Rejected", labelMl: "നിരസിച്ചു (Rejected)", color: "bg-red-50 text-red-900 border-red-300" },
  { key: "Cancelled", labelMl: "റദ്ദാക്കി (Cancelled)", color: "bg-slate-200 text-slate-700 border-slate-300" },
  { key: "Received", labelMl: "ലഭിച്ചു (Legacy Received)", color: "bg-slate-100 text-slate-700 border-slate-200" },
  { key: "Delivered", labelMl: "നൽകി (Legacy Delivered)", color: "bg-teal-50 text-teal-900 border-teal-200" },
];

export default function CenterApplicationsPage() {
  const { role, profile, center, userId, refreshAuth } = useSaaSAuth();
  const scoped = isCenterScopedRole(role);

  const [centersList, setCentersList] = useState<Center[]>([]);
  const [selectedCenterId, setSelectedCenterId] = useState<string>("");
  const [walletBalance, setWalletBalance] = useState<number>(Number(center?.wallet_balance || 0));
  const [applications, setApplications] = useState<ServiceApplication[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [catalog, setCatalog] = useState<ServiceCatalogItem[]>([]);
  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // New Application Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [customServiceName, setCustomServiceName] = useState("");
  const [govtAckNo, setGovtAckNo] = useState("");
  const [govtFee, setGovtFee] = useState("0");
  const [serviceCharge, setServiceCharge] = useState("50");
  const [hqCommPercent, setHqCommPercent] = useState("10");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("UPI");
  const [deductFromWallet, setDeductFromWallet] = useState(true);
  const [modalError, setModalError] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const effectiveCenterId = scoped
    ? profile?.center_id || center?.id || ""
    : selectedCenterId || center?.id || "";

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  };

  useEffect(() => {
    async function loadInitialCenters() {
      if (scoped) {
        setSelectedCenterId(profile?.center_id || center?.id || "");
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
      if (list.length > 0 && !selectedCenterId) {
        setSelectedCenterId(list[0].id);
      }
    }
    loadInitialCenters();
  }, [scoped, profile?.center_id, center?.id, selectedCenterId]);

  const loadData = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    if (!supabase || !effectiveCenterId) {
      setLoading(false);
      return;
    }

    const [appsRes, custRes, catRes, centerRes] = await Promise.all([
      supabase
        .from("service_applications")
        .select("*, customers(id, full_name, phone, whatsapp, address)")
        .eq("center_id", effectiveCenterId)
        .order("created_at", { ascending: false }),
      supabase
        .from("customers")
        .select("*")
        .eq("center_id", effectiveCenterId)
        .order("full_name", { ascending: true }),
      supabase
        .from("services_catalog")
        .select("*")
        .eq("is_active", true)
        .order("service_name", { ascending: true }),
      supabase
        .from("centers")
        .select("wallet_balance")
        .eq("id", effectiveCenterId)
        .maybeSingle(),
    ]);

    setApplications((appsRes.data as ServiceApplication[]) || []);
    setCustomers((custRes.data as Customer[]) || []);
    setCatalog((catRes.data as ServiceCatalogItem[]) || []);
    if (centerRes.data && typeof centerRes.data.wallet_balance !== "undefined") {
      setWalletBalance(Number(centerRes.data.wallet_balance || 0));
    }
    setLoading(false);
  }, [effectiveCenterId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleSelectService(id: string) {
    setServiceId(id);
    const found = catalog.find((s) => s.id === id);
    if (found) {
      setCustomServiceName(found.service_name);
      setGovtFee(String(found.govt_fee));
      setServiceCharge(String(found.service_charge));
      setHqCommPercent(String(found.hq_commission_percent));
      if (Number(found.govt_fee) > 0 || found.service_name.toLowerCase().includes("pan")) {
        setDeductFromWallet(true);
      }
    }
  }

  async function handleCreateApplication(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);
    if (!effectiveCenterId || !customerId) {
      setModalError("Please select a customer.");
      showToast("error", "Please select a customer.");
      return;
    }

    const supabase = createClient();
    if (!supabase) return;
    setSaving(true);

    try {
      const gFee = Number(govtFee) || 0;
      const sCharge = Number(serviceCharge) || 0;
      const total = gFee + sCharge;
      const commPct = Number(hqCommPercent) || 0;
      const hqCommAmount = Number(((sCharge * commPct) / 100).toFixed(2));
      const finalServiceName = customServiceName.trim() || "Online Service";
      const shouldDeductWallet = deductFromWallet && gFee > 0;
      let newBalance = walletBalance;

      // 1. Verify & Deduct Govt/PAN Fee from Center Wallet if enabled
      if (shouldDeductWallet) {
        const { data: liveCenter, error: fetchBalErr } = await supabase
          .from("centers")
          .select("wallet_balance")
          .eq("id", effectiveCenterId)
          .single();

        if (fetchBalErr) throw fetchBalErr;

        const currentBal = Number(liveCenter?.wallet_balance || 0);
        setWalletBalance(currentBal);

        if (currentBal < gFee) {
          const msg = `വാലറ്റിൽ മതിയായ ബാലൻസ് ഇല്ല! നിലവിലുള്ള ബാലൻസ്: ₹${currentBal.toFixed(
            2
          )}, ആവശ്യമുള്ള തുക: ₹${gFee.toFixed(2)}. ദയവായി Center Wallet-ൽ UPI വഴി പൈസ ആഡ് ചെയ്യുക.`;
          setModalError(msg);
          showToast("error", msg);
          setSaving(false);
          return;
        }

        newBalance = Number((currentBal - gFee).toFixed(2));
        const { error: deductErr } = await supabase
          .from("centers")
          .update({ wallet_balance: newBalance })
          .eq("id", effectiveCenterId);

        if (deductErr) throw deductErr;
        setWalletBalance(newBalance);
      }

      const appPayload: Record<string, unknown> = {
        center_id: effectiveCenterId,
        customer_id: customerId,
        service_id: serviceId || null,
        service_name: finalServiceName,
        govt_ack_no: govtAckNo.trim() || null,
        govt_fee: gFee,
        service_charge: sCharge,
        total_amount: total,
        hq_commission_amount: hqCommAmount,
        payment_mode: paymentMode,
        payment_status: paymentMode === "Credit" ? "unpaid" : "paid",
        status: "Received",
        notes: notes.trim() || null,
        created_by: userId || null,
      };
      if (profile?.tenant_id) appPayload.tenant_id = profile.tenant_id;

      const { data: createdApp, error: appErr } = await supabase
        .from("service_applications")
        .insert([appPayload])
        .select("id")
        .single();

      if (appErr) throw appErr;

      // 2. Automatically record Customer Payment ('income') & Wallet Fee Deduction ('expense') in account_entries
      const custObj = customers.find((c) => c.id === customerId);
      const todayISO = new Date().toISOString().slice(0, 10);
      const entriesToInsert: Record<string, unknown>[] = [
        {
          center_id: effectiveCenterId,
          entry_type: "income",
          category: "Service Application",
          description: `${finalServiceName} — ${custObj?.full_name || "Customer"}${
            govtAckNo.trim() ? ` (Ack: ${govtAckNo.trim()})` : ""
          }`,
          amount: total,
          hq_commission: hqCommAmount,
          payment_mode: paymentMode,
          application_id: createdApp?.id || null,
          entry_date: todayISO,
          created_by: userId || null,
          ...(profile?.tenant_id ? { tenant_id: profile.tenant_id } : {}),
        },
      ];

      if (shouldDeductWallet) {
        entriesToInsert.push({
          center_id: effectiveCenterId,
          entry_type: "expense",
          category: "Wallet Deduction - Service",
          description: `Wallet Fee Deducted: ${finalServiceName} — ${
            custObj?.full_name || "Customer"
          }${govtAckNo.trim() ? ` (Ack: ${govtAckNo.trim()})` : ""}`,
          amount: gFee,
          hq_commission: 0,
          payment_mode: "UPI",
          application_id: createdApp?.id || null,
          entry_date: todayISO,
          created_by: userId || null,
          ...(profile?.tenant_id ? { tenant_id: profile.tenant_id } : {}),
        });
      }

      const { error: accErr } = await supabase.from("account_entries").insert(entriesToInsert);
      if (accErr) {
        console.warn("Account entry warning:", accErr.message);
      }

      if (shouldDeductWallet) {
        await refreshAuth();
      }

      showToast(
        "success",
        shouldDeductWallet
          ? `✅ Application saved! ₹${gFee.toFixed(
              2
            )} deducted from Center Wallet (Bal: ₹${newBalance.toFixed(
              2
            )}) & ₹${total.toFixed(2)} logged in Accounts.`
          : `✅ Application created & ₹${total.toFixed(2)} automatically logged as Income in Accounts!`
      );
      setModalOpen(false);
      setGovtAckNo("");
      setNotes("");
      setModalError(null);
      await loadData();
    } catch (err: unknown) {
      const msg =
        (err as { message?: string })?.message ||
        (err instanceof Error ? err.message : "Failed to save application");
      setModalError(msg);
      showToast("error", msg);
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(app: ServiceApplication, nextStatus: ServiceAppStatus) {
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase
      .from("service_applications")
      .update({ status: nextStatus })
      .eq("id", app.id)
      .eq("center_id", effectiveCenterId);

    if (error) {
      showToast("error", error.message);
    } else {
      setApplications((prev) =>
        prev.map((a) => (a.id === app.id ? { ...a, status: nextStatus } : a))
      );
    }
  }

  function buildWhatsAppUrl(app: ServiceApplication) {
    const digits = (app.customers?.whatsapp || app.customers?.phone || "").replace(/\D/g, "");
    const waNum = digits.length === 10 ? `91${digits}` : digits;
    if (!waNum) return null;
    const msg = `നമസ്കാരം ${app.customers?.full_name || ""},\nനിങ്ങളുടെ *${
      app.service_name || "ഓൺലൈൻ സേവനം"
    }* അപേക്ഷയുടെ (Ack No: ${app.govt_ack_no || "N/A"}) ഇപ്പോഴത്തെ സ്റ്റാറ്റസ്: *${
      app.status
    }*.\nതുക: ₹${Number(app.total_amount).toFixed(2)} (${app.payment_mode}).\n— ${
      center?.center_name || "Digital Gramam CSC"
    }`;
    return `https://wa.me/${waNum}?text=${encodeURIComponent(msg)}`;
  }

  const filteredApps = applications.filter((a) => {
    const matchStatus = statusFilter === "All" || a.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      (a.service_name || "").toLowerCase().includes(q) ||
      (a.govt_ack_no || "").toLowerCase().includes(q) ||
      (a.customers?.full_name || "").toLowerCase().includes(q) ||
      (a.customers?.phone || "").toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  const computedTotal = (Number(govtFee) || 0) + (Number(serviceCharge) || 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold text-[#009e49] uppercase">
            ONLINE SERVICE DESK • ഓൺലൈൻ അപേക്ഷാ മാനേജ്മെന്റ്
          </span>
          <h1 className="text-2xl font-extrabold text-[#001f5c]">
            Service Applications &amp; Status Board
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!scoped && centersList.length > 0 && (
            <select
              value={effectiveCenterId}
              onChange={(e) => setSelectedCenterId(e.target.value)}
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
            href="/partner/orders/new"
            className="px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#003da5] text-[#003da5] text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-blue-50"
          >
            <CreditCard className="w-4 h-4" /> Send B2B Print Order to HQ
          </Link>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow"
          >
            <Plus className="w-4 h-4" /> New Service Application
          </button>
        </div>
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

      {/* Search, Status Filter & View Switcher */}
      <div className="bg-white rounded-2xl p-4 border border-blue-900/10 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer, phone, service or Ack No..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#009e49]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {["All", "Received", "Processing", "Completed", "Delivered"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                statusFilter === st
                  ? "bg-[#003da5] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-blue-50"
              }`}
            >
              {st}
            </button>
          ))}
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={`p-1.5 rounded-lg ${
                viewMode === "kanban" ? "bg-white text-[#003da5] shadow-xs" : "text-slate-500"
              }`}
              title="Kanban View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded-lg ${
                viewMode === "table" ? "bg-white text-[#003da5] shadow-xs" : "text-slate-500"
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Kanban or Table */}
      {loading ? (
        <div className="h-60 bg-white rounded-3xl animate-pulse border" />
      ) : viewMode === "kanban" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {STATUS_COLUMNS.map((col) => {
            const colItems = filteredApps.filter((a) => a.status === col.key);
            return (
              <div
                key={col.key}
                className="bg-white rounded-3xl p-4 border border-blue-900/10 shadow-sm flex flex-col gap-3"
              >
                <div
                  className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-between ${col.color}`}
                >
                  <span>{col.labelMl}</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/80 text-[11px]">
                    {colItems.length}
                  </span>
                </div>

                <div className="space-y-3 min-h-[140px]">
                  {colItems.map((app) => {
                    const waUrl = buildWhatsAppUrl(app);
                    return (
                      <div
                        key={app.id}
                        className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 hover:border-[#009e49] transition space-y-2.5"
                      >
                        <div>
                          <div className="font-extrabold text-sm text-[#001f5c]">
                            {app.customers?.full_name || "Customer"}
                          </div>
                          <div className="text-xs font-bold text-[#003da5]">
                            {app.service_name}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Ack: <strong>{app.govt_ack_no || "—"}</strong> • ₹
                            {Number(app.total_amount).toFixed(0)} ({app.payment_mode})
                          </div>
                        </div>

                        <select
                          value={app.status}
                          onChange={(e) =>
                            handleStatusChange(app, e.target.value as ServiceAppStatus)
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                        >
                          {STATUS_COLUMNS.map((s) => (
                            <option key={s.key} value={s.key}>
                              Move to: {s.key}
                            </option>
                          ))}
                        </select>

                        <div className="flex gap-1.5">
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 py-1.5 px-2 rounded-lg bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 hover:bg-emerald-700"
                            >
                              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {colItems.length === 0 && (
                    <div className="text-center text-xs text-slate-400 py-8">No items</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600 text-xs">
                <th className="py-3 px-4 font-extrabold">Customer</th>
                <th className="py-3 px-4 font-extrabold">Service &amp; Ack No</th>
                <th className="py-3 px-4 font-extrabold">Payment</th>
                <th className="py-3 px-4 font-extrabold">Status</th>
                <th className="py-3 px-4 font-extrabold">Quick Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredApps.map((app) => {
                const waUrl = buildWhatsAppUrl(app);
                return (
                  <tr key={app.id}>
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-[#001f5c]">
                        {app.customers?.full_name}
                      </div>
                      <div className="text-[11px] text-slate-500">{app.customers?.phone}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-800">{app.service_name}</div>
                      <div className="text-[11px] text-slate-500">
                        Ack: {app.govt_ack_no || "—"}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-emerald-700">
                      ₹{Number(app.total_amount).toFixed(2)}{" "}
                      <span className="text-[11px] text-slate-500 font-semibold">
                        ({app.payment_mode})
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={app.status}
                        onChange={(e) =>
                          handleStatusChange(app, e.target.value as ServiceAppStatus)
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-bold"
                      >
                        {STATUS_COLUMNS.map((s) => (
                          <option key={s.key} value={s.key}>
                            {s.key}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex gap-2">
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* New Online Service Application Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-6 shadow-2xl relative space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <span className="text-[11px] font-extrabold text-[#009e49]">
                AUTO-LOGS INCOME IN ACCOUNTS
              </span>
              <h3 className="text-lg font-extrabold text-[#001f5c]">
                New Online Service Application
              </h3>
            </div>

            <form onSubmit={handleCreateApplication} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  1. Select Customer (കസ്റ്റമറെ തിരഞ്ഞെടുക്കുക) *
                </label>
                <select
                  required
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white font-semibold"
                >
                  <option value="">-- Choose Customer --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.full_name} ({c.phone})
                    </option>
                  ))}
                </select>
                {customers.length === 0 && (
                  <p className="text-[11px] text-amber-700 mt-1">
                    No customers yet.{" "}
                    <Link href="/dashboard/center/customers" className="underline font-bold">
                      Add a customer in CRM first →
                    </Link>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  2. Select Service from Master Catalog
                </label>
                <select
                  value={serviceId}
                  onChange={(e) => handleSelectService(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white font-semibold"
                >
                  <option value="">-- Choose from Master Catalog (or type custom below) --</option>
                  {catalog.map((s) => (
                    <option key={s.id} value={s.id}>
                      [{s.category}] {s.service_name} — ₹
                      {Number(s.govt_fee) + Number(s.service_charge)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  Service Name *
                </label>
                <input
                  type="text"
                  required
                  value={customServiceName}
                  onChange={(e) => setCustomServiceName(e.target.value)}
                  placeholder="e.g., Income Certificate / K-Smart Birth"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#001f5c] mb-1">
                    Govt Application / Ack No
                  </label>
                  <input
                    type="text"
                    value={govtAckNo}
                    onChange={(e) => setGovtAckNo(e.target.value)}
                    placeholder="e.g., EDIST-2026-9910"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#001f5c] mb-1">
                    Payment Mode *
                  </label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold bg-white"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                    <option value="Credit">Credit (Pay Later)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#001f5c] mb-1">
                    Govt Fee (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={govtFee}
                    onChange={(e) => setGovtFee(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#001f5c] mb-1">
                    Service Chg (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={serviceCharge}
                    onChange={(e) => setServiceCharge(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-bold"
                  />
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-2.5 py-1.5 flex flex-col justify-center">
                  <span className="text-[10px] font-bold text-slate-500">Total Amount</span>
                  <span className="text-base font-extrabold text-[#009e49]">
                    ₹{computedTotal.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Wallet Deduction Box for Govt / PAN Fee */}
              <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#001f5c] inline-flex items-center gap-1.5">
                    <Wallet className="w-4 h-4 text-[#003da5]" /> Center Wallet Balance:
                  </span>
                  <span className="text-sm font-extrabold text-[#009e49]">
                    ₹{walletBalance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <label className="flex items-start gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={deductFromWallet}
                    onChange={(e) => setDeductFromWallet(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-[#003da5]"
                  />
                  <span>
                    Deduct Govt / PAN Fee (<strong>₹{(Number(govtFee) || 0).toFixed(2)}</strong>)
                    from Center Wallet automatically (വാലറ്റിൽ നിന്ന് ഫീസ് കുറയ്ക്കുക)
                  </span>
                </label>
                {deductFromWallet && (Number(govtFee) || 0) > walletBalance && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-[11px] font-bold text-amber-900 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      ⚠️ Insufficient wallet balance (need ₹{(Number(govtFee) || 0).toFixed(2)})
                    </span>
                    <Link
                      href="/dashboard/center/wallet"
                      className="px-2.5 py-1 rounded-lg bg-[#003da5] text-white font-extrabold"
                    >
                      + Add Money via UPI
                    </Link>
                  </div>
                )}
              </div>

              {modalError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{modalError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional remarks..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm disabled:opacity-60"
              >
                {saving
                  ? "Processing Wallet & Saving Application..."
                  : deductFromWallet && (Number(govtFee) || 0) > 0
                  ? `Deduct ₹${(Number(govtFee) || 0).toFixed(2)} Wallet & Submit (₹${computedTotal.toFixed(2)})`
                  : `Submit Application & Log ₹${computedTotal.toFixed(2)} Income`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
