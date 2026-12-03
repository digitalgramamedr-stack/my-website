"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Users,
  Wallet,
  Printer,
  Building2,
  CheckCircle2,
  XCircle,
  Download,
  Truck,
  AlertCircle,
  RefreshCw,
  X,
  Ban,
  Trash2,
} from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { KERALA_DISTRICTS } from "@/lib/constants";
import type {
  B2BOrder,
  B2BOrderStatus,
  Branch,
  FranchiseApplication,
  WalletTransaction,
} from "@/types/database";

type AdminTab = "applications" | "wallet" | "orders" | "branches";

export default function AdminFranchisePage() {
  const [activeTab, setActiveTab] = useState<AdminTab>("applications");
  const [applications, setApplications] = useState<FranchiseApplication[]>([]);
  const [walletTxs, setWalletTxs] = useState<WalletTransaction[]>([]);
  const [orders, setOrders] = useState<B2BOrder[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Approve Application -> Create Branch Modal
  const [approvingApp, setApprovingApp] = useState<FranchiseApplication | null>(null);
  const [newBranchCode, setNewBranchCode] = useState("");
  const [newBranchName, setNewBranchName] = useState("");
  const [newBranchAddress, setNewBranchAddress] = useState("");
  const [newOwnerEmail, setNewOwnerEmail] = useState("");
  const [actionBusy, setActionBusy] = useState(false);

  // Order edits state (status + tracking per order)
  const [orderEdits, setOrderEdits] = useState<
    Record<string, { status: B2BOrderStatus; tracking: string }>
  >({});

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  };

  const loadAllAdminData = useCallback(async () => {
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
      setNotice("Please sign in with an HQ Admin account (role = 'admin').");
      setLoading(false);
      return;
    }

    const [appsRes, txRes, ordersRes, branchesRes] = await Promise.all([
      supabase
        .from("franchise_applications")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("wallet_transactions")
        .select("*, branches(branch_code, branch_name, district, phone)")
        .eq("type", "credit")
        .order("created_at", { ascending: false }),
      supabase
        .from("b2b_orders")
        .select("*, branches(branch_code, branch_name, district, location, phone)")
        .order("created_at", { ascending: false }),
      supabase.from("branches").select("*").order("branch_code", { ascending: true }),
    ]);

    setApplications((appsRes.data as FranchiseApplication[]) || []);
    setWalletTxs((txRes.data as WalletTransaction[]) || []);
    const loadedOrders = (ordersRes.data as B2BOrder[]) || [];
    setOrders(loadedOrders);
    setBranches((branchesRes.data as Branch[]) || []);

    const editMap: Record<string, { status: B2BOrderStatus; tracking: string }> = {};
    loadedOrders.forEach((o) => {
      editMap[o.id] = { status: o.status, tracking: o.courier_tracking || "" };
    });
    setOrderEdits(editMap);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  function openApproveModal(app: FranchiseApplication) {
    const distObj = KERALA_DISTRICTS.find(
      (d) => d.en.toLowerCase() === app.district.toLowerCase()
    );
    const codePrefix = distObj ? distObj.code : "KER";
    const nextNum = String(branches.length + 1).padStart(2, "0");

    setApprovingApp(app);
    setNewBranchCode(`DG-${codePrefix}-${nextNum}`);
    setNewBranchName(`Digital Gramam CSC - ${app.location_city}`);
    setNewBranchAddress(`${app.location_city}, ${app.district}, Kerala`);
    setNewOwnerEmail("");
  }

  async function handleConfirmApprove(e: React.FormEvent) {
    e.preventDefault();
    if (!approvingApp) return;
    const supabase = createClient();
    if (!supabase) return;

    setActionBusy(true);
    try {
      const { error } = await supabase.rpc("approve_franchise_application", {
        p_application_id: approvingApp.id,
        p_branch_code: newBranchCode.trim(),
        p_branch_name: newBranchName.trim(),
        p_address: newBranchAddress.trim(),
        p_owner_email: newOwnerEmail.trim() || null,
      });
      if (error) throw error;

      showToast(
        "success",
        `✅ Approved ${approvingApp.applicant_name} & created active branch ${newBranchCode.toUpperCase()}!`
      );
      setApprovingApp(null);
      await loadAllAdminData();
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Approval failed");
    } finally {
      setActionBusy(false);
    }
  }

  async function handleRejectApplication(appId: string) {
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase
      .from("franchise_applications")
      .update({ status: "rejected" })
      .eq("id", appId);

    if (error) {
      showToast("error", error.message);
    } else {
      showToast("success", "Application marked as rejected.");
      await loadAllAdminData();
    }
  }

  async function handleWalletDecision(txId: string, decision: "approve" | "reject") {
    const supabase = createClient();
    if (!supabase) return;
    const rpcName =
      decision === "approve" ? "approve_wallet_recharge" : "reject_wallet_recharge";
    const { error } = await supabase.rpc(rpcName, { p_transaction_id: txId });
    if (error) {
      showToast("error", error.message);
    } else {
      showToast(
        "success",
        decision === "approve"
          ? "✅ Wallet top-up approved & balance credited!"
          : "Wallet recharge request rejected."
      );
      await loadAllAdminData();
    }
  }

  async function handleUpdateOrder(orderId: string) {
    const supabase = createClient();
    if (!supabase) return;
    const edit = orderEdits[orderId];
    if (!edit) return;

    const { error } = await supabase
      .from("b2b_orders")
      .update({
        status: edit.status,
        courier_tracking: edit.tracking.trim() || null,
      })
      .eq("id", orderId);

    if (error) {
      showToast("error", error.message);
    } else {
      showToast("success", `✅ Order #${orderId.slice(0, 8).toUpperCase()} updated to "${edit.status}"!`);
      await loadAllAdminData();
    }
  }

  async function handleToggleBranchActive(branch: Branch) {
    const nextActive = !branch.is_active;
    if (
      !confirm(
        `${nextActive ? "Unban / Activate" : "Ban / Suspend"} branch "${branch.branch_name}" (${
          branch.branch_code
        })?`
      )
    ) {
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase
      .from("branches")
      .update({ is_active: nextActive })
      .eq("id", branch.id);
    if (error) {
      showToast("error", error.message);
    } else {
      await supabase
        .from("centers")
        .update({ is_active: nextActive })
        .eq("center_code", branch.branch_code);
      showToast(
        "success",
        nextActive
          ? `✅ Branch ${branch.branch_code} reactivated.`
          : `🚫 Branch ${branch.branch_code} has been BANNED.`
      );
      await loadAllAdminData();
    }
  }

  async function handleDeleteBranch(branch: Branch) {
    if (
      !confirm(
        `⚠️ Permanently delete branch "${branch.branch_name}" (${branch.branch_code})?`
      )
    ) {
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase.from("branches").delete().eq("id", branch.id);
    if (error) {
      showToast("error", error.message);
    } else {
      await supabase.from("centers").delete().eq("center_code", branch.branch_code);
      showToast("success", `🗑️ Branch ${branch.branch_code} deleted.`);
      await loadAllAdminData();
    }
  }

  const pendingAppsCount = applications.filter((a) => a.status === "pending").length;
  const pendingWalletCount = walletTxs.filter((t) => t.status === "pending").length;
  const activeOrdersCount = orders.filter(
    (o) => o.status === "pending" || o.status === "printing"
  ).length;

  return (
    <div className="min-h-[82vh] pb-16">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#001f5c] via-slate-900 to-[#003da5] text-white py-7">
        <div className="max-w-7xl mx-auto px-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-300 uppercase">
              <ShieldCheck className="w-4 h-4" /> EDAKKALATHUR HQ MASTER ADMIN CONSOLE
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
              Franchise &amp; B2B Operations Control Panel
            </h1>
          </div>
          <button
            type="button"
            onClick={loadAllAdminData}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold"
          >
            <RefreshCw className="w-4 h-4" /> Refresh Data
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 pt-6 space-y-6">
        {notice && (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 text-amber-950 text-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
            <Link
              href="/login?redirect=/admin/franchise"
              className="px-4 py-2 rounded-xl bg-[#001f5c] text-white text-xs font-bold"
            >
              Admin Sign In
            </Link>
          </div>
        )}

        {toast && (
          <div
            className={`p-4 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm ${
              toast.type === "success"
                ? "bg-emerald-50 text-emerald-900 border border-emerald-300"
                : "bg-red-50 text-red-800 border border-red-200"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600" />
            )}
            <span>{toast.text}</span>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-blue-900/10 shadow-sm">
            <div className="text-xs font-bold text-slate-500">Pending Applications</div>
            <div className="text-3xl font-extrabold text-[#003da5] mt-1">{pendingAppsCount}</div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-blue-900/10 shadow-sm">
            <div className="text-xs font-bold text-slate-500">Pending Wallet Top-ups</div>
            <div className="text-3xl font-extrabold text-amber-600 mt-1">{pendingWalletCount}</div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-blue-900/10 shadow-sm">
            <div className="text-xs font-bold text-slate-500">HQ Print Queue</div>
            <div className="text-3xl font-extrabold text-[#009e49] mt-1">{activeOrdersCount}</div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-blue-900/10 shadow-sm">
            <div className="text-xs font-bold text-slate-500">Active Branches</div>
            <div className="text-3xl font-extrabold text-[#001f5c] mt-1">
              {branches.filter((b) => b.is_active).length}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {(
            [
              ["applications", `Franchise Applications (${pendingAppsCount})`, Users],
              ["wallet", `Wallet Top-up Approvals (${pendingWalletCount})`, Wallet],
              ["orders", `HQ Production & Dispatch (${orders.length})`, Printer],
              ["branches", `Branches (${branches.length})`, Building2],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${
                activeTab === id
                  ? "bg-gradient-to-r from-[#001f5c] to-[#003da5] text-white shadow"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-blue-50"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Tab Contents */}
        {loading ? (
          <div className="h-56 bg-white rounded-3xl border animate-pulse" />
        ) : (
          <>
            {/* TAB 1: FRANCHISE APPLICATIONS */}
            {activeTab === "applications" && (
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-blue-900/10 shadow-sm overflow-x-auto">
                <h2 className="text-lg font-extrabold text-[#001f5c] mb-4">
                  Incoming Franchise Applications
                </h2>
                {applications.length === 0 ? (
                  <p className="text-sm text-slate-500 py-8 text-center">
                    No franchise applications received yet.
                  </p>
                ) : (
                  <table className="w-full text-left text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b text-slate-600 text-xs">
                        <th className="py-3 px-4 font-extrabold">Applicant</th>
                        <th className="py-3 px-4 font-extrabold">Location</th>
                        <th className="py-3 px-4 font-extrabold">Selected Plan</th>
                        <th className="py-3 px-4 font-extrabold">Status</th>
                        <th className="py-3 px-4 font-extrabold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {applications.map((app) => (
                        <tr key={app.id}>
                          <td className="py-3.5 px-4">
                            <div className="font-extrabold text-[#001f5c]">
                              {app.applicant_name}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Ph: {app.phone} | WA: {app.whatsapp}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-bold">{app.location_city}</div>
                            <div className="text-[11px] text-slate-500">
                              {app.district} • Shop: {app.has_shop ? "Yes" : "No"}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-bold text-[#003da5]">
                            {app.plan_selected}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold capitalize ${
                                app.status === "approved"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : app.status === "rejected"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {app.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            {app.status === "pending" ? (
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => openApproveModal(app)}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 inline-flex items-center gap-1"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve &amp; Create Branch
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRejectApplication(app.id)}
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
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* TAB 2: WALLET TOP-UP APPROVALS */}
            {activeTab === "wallet" && (
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-blue-900/10 shadow-sm overflow-x-auto">
                <h2 className="text-lg font-extrabold text-[#001f5c] mb-4">
                  Partner Wallet Recharge Approvals (UPI UTR Verification)
                </h2>
                {walletTxs.length === 0 ? (
                  <p className="text-sm text-slate-500 py-8 text-center">
                    No wallet top-up requests found.
                  </p>
                ) : (
                  <table className="w-full text-left text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b text-slate-600 text-xs">
                        <th className="py-3 px-4 font-extrabold">Branch</th>
                        <th className="py-3 px-4 font-extrabold">Amount</th>
                        <th className="py-3 px-4 font-extrabold">UTR / Reference</th>
                        <th className="py-3 px-4 font-extrabold">Status</th>
                        <th className="py-3 px-4 font-extrabold">Verify</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {walletTxs.map((tx) => (
                        <tr key={tx.id}>
                          <td className="py-3.5 px-4">
                            <div className="font-extrabold text-[#001f5c]">
                              {tx.branches?.branch_name || tx.branch_id.slice(0, 8)}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {tx.branches?.branch_code} •{" "}
                              {new Date(tx.created_at).toLocaleString("en-IN")}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-extrabold text-emerald-700 text-base">
                            +₹{Number(tx.amount).toFixed(2)}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-800">
                              {tx.reference_id || "—"}
                            </div>
                            <div className="text-[11px] text-slate-500">{tx.description}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold capitalize ${
                                tx.status === "approved"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : tx.status === "rejected"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {tx.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            {tx.status === "pending" ? (
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleWalletDecision(tx.id, "approve")}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                                >
                                  Verify &amp; Credit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleWalletDecision(tx.id, "reject")}
                                  className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-bold"
                                >
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">Completed</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* TAB 3: HQ PRODUCTION & DISPATCH QUEUE */}
            {activeTab === "orders" && (
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-blue-900/10 shadow-sm overflow-x-auto">
                <h2 className="text-lg font-extrabold text-[#001f5c] mb-4">
                  HQ Production &amp; Dispatch Queue (B2B Wholesale Orders)
                </h2>
                {orders.length === 0 ? (
                  <p className="text-sm text-slate-500 py-8 text-center">
                    No B2B print orders in queue.
                  </p>
                ) : (
                  <table className="w-full text-left text-xs sm:text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b text-slate-600 text-xs">
                        <th className="py-3 px-4 font-extrabold">Branch &amp; Order</th>
                        <th className="py-3 px-4 font-extrabold">Job Details</th>
                        <th className="py-3 px-4 font-extrabold">Design File</th>
                        <th className="py-3 px-4 font-extrabold">Status &amp; Tracking</th>
                        <th className="py-3 px-4 font-extrabold">Save</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {orders.map((order) => {
                        const edit = orderEdits[order.id] || {
                          status: order.status,
                          tracking: order.courier_tracking || "",
                        };
                        return (
                          <tr key={order.id}>
                            <td className="py-3.5 px-4">
                              <div className="font-extrabold text-[#001f5c]">
                                {order.branches?.branch_code || "BRANCH"} —{" "}
                                {order.branches?.branch_name}
                              </div>
                              <div className="text-[11px] text-slate-500">
                                #{order.id.slice(0, 8).toUpperCase()} •{" "}
                                {order.branches?.district} •{" "}
                                {new Date(order.created_at).toLocaleDateString("en-IN")}
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="font-bold text-slate-800">
                                {order.service_type} × {order.quantity}
                              </div>
                              <div className="text-xs font-extrabold text-[#009e49]">
                                ₹{Number(order.total_amount).toFixed(2)}
                              </div>
                              {order.notes && (
                                <div className="text-[11px] text-slate-500 max-w-xs">
                                  {order.notes}
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              {order.design_file_url ? (
                                <a
                                  href={order.design_file_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  download
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-[#003da5] text-xs font-bold hover:bg-[#003da5] hover:text-white transition"
                                >
                                  <Download className="w-3.5 h-3.5" /> Download
                                </a>
                              ) : (
                                <span className="text-[11px] text-slate-400">No file</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 space-y-2 min-w-[210px]">
                              <select
                                value={edit.status}
                                onChange={(e) =>
                                  setOrderEdits((prev) => ({
                                    ...prev,
                                    [order.id]: {
                                      ...edit,
                                      status: e.target.value as B2BOrderStatus,
                                    },
                                  }))
                                }
                                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold bg-white"
                              >
                                <option value="pending">Pending</option>
                                <option value="printing">Printing at HQ</option>
                                <option value="dispatched">Dispatched</option>
                                <option value="delivered">Delivered</option>
                              </select>
                              <div className="relative">
                                <Truck className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                                <input
                                  type="text"
                                  value={edit.tracking}
                                  onChange={(e) =>
                                    setOrderEdits((prev) => ({
                                      ...prev,
                                      [order.id]: { ...edit, tracking: e.target.value },
                                    }))
                                  }
                                  placeholder="DTDC / India Post Tracking #"
                                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                                />
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              <button
                                type="button"
                                onClick={() => handleUpdateOrder(order.id)}
                                className="px-3.5 py-2 rounded-xl bg-[#009e49] text-white text-xs font-extrabold hover:bg-emerald-700"
                              >
                                Save
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* TAB 4: ACTIVE BRANCHES */}
            {activeTab === "branches" && (
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-blue-900/10 shadow-sm overflow-x-auto">
                <h2 className="text-lg font-extrabold text-[#001f5c] mb-4">
                  Approved Digital Gramam Branches
                </h2>
                <table className="w-full text-left text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b text-slate-600 text-xs">
                      <th className="py-3 px-4 font-extrabold">Code &amp; Name</th>
                      <th className="py-3 px-4 font-extrabold">District / Location</th>
                      <th className="py-3 px-4 font-extrabold">Phone</th>
                      <th className="py-3 px-4 font-extrabold">Wallet Balance</th>
                      <th className="py-3 px-4 font-extrabold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {branches.map((b) => (
                      <tr key={b.id}>
                        <td className="py-3.5 px-4">
                          <span className="font-extrabold text-[#003da5]">{b.branch_code}</span>
                          <div className="font-bold text-slate-800">{b.branch_name}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          {b.location}, <strong>{b.district}</strong>
                        </td>
                        <td className="py-3.5 px-4">{b.phone}</td>
                        <td className="py-3.5 px-4 font-extrabold text-emerald-700">
                          ₹{Number(b.wallet_balance).toFixed(2)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleBranchActive(b)}
                              className={`px-3 py-1 rounded-lg text-xs font-extrabold inline-flex items-center gap-1 ${
                                b.is_active
                                  ? "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-600 hover:text-white"
                                  : "bg-emerald-100 text-emerald-800 hover:bg-emerald-600 hover:text-white"
                              }`}
                            >
                              <Ban className="w-3.5 h-3.5" />
                              {b.is_active ? "Ban" : "Unban"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBranch(b)}
                              className="px-3 py-1 rounded-lg bg-red-50 text-red-600 border border-red-200 text-xs font-extrabold hover:bg-red-600 hover:text-white inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      {/* Approve Application -> Create Active Branch Modal */}
      {approvingApp && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setApprovingApp(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setApprovingApp(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <span className="text-[11px] font-extrabold text-[#009e49]">
                CONVERT APPLICATION TO ACTIVE BRANCH
              </span>
              <h3 className="text-lg font-extrabold text-[#001f5c]">
                Approve {approvingApp.applicant_name}
              </h3>
              <p className="text-xs text-slate-500">
                Plan: <strong>{approvingApp.plan_selected}</strong>
                {approvingApp.plan_selected.includes("14999") &&
                  " (Auto-credits ₹1,000 welcome wallet bonus!)"}
              </p>
            </div>

            <form onSubmit={handleConfirmApprove} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  Branch Code *
                </label>
                <input
                  type="text"
                  required
                  value={newBranchCode}
                  onChange={(e) => setNewBranchCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-extrabold uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  Branch Name *
                </label>
                <input
                  type="text"
                  required
                  value={newBranchName}
                  onChange={(e) => setNewBranchName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  Full Branch Address *
                </label>
                <input
                  type="text"
                  required
                  value={newBranchAddress}
                  onChange={(e) => setNewBranchAddress(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  Partner Registered Email (Optional — auto-links &amp; sets role=&apos;partner&apos;)
                </label>
                <input
                  type="email"
                  value={newOwnerEmail}
                  onChange={(e) => setNewOwnerEmail(e.target.value)}
                  placeholder="partner@gmail.com"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={actionBusy}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm disabled:opacity-60"
              >
                {actionBusy ? "Creating Branch..." : "Confirm Approval & Activate Branch"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
