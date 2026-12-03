"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CreditCard,
  Plus,
  ExternalLink,
  ShieldCheck,
  Search,
  Ticket,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import { createClient } from "@/lib/supabase/client";
import { isCenterScopedRole } from "@/lib/saas/rbac";
import { ALLOWED_PAN_TRANSITIONS } from "@/server/services/pan.service";
import type { PanApplication, WorkflowStatus } from "@/types/saas";

export default function CenterPanDashboardPage() {
  const { role, profile, center } = useSaaSAuth();
  const scoped = isCenterScopedRole(role);
  const franchiseId = profile?.center_id || center?.id || "";

  const [apps, setApps] = useState<PanApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Status update modal
  const [editingApp, setEditingApp] = useState<PanApplication | null>(null);
  const [nextStatus, setNextStatus] = useState<WorkflowStatus>("Submitted");
  const [ackNo, setAckNo] = useState("");
  const [portalRef, setPortalRef] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  const loadApps = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    let q = supabase
      .from("pan_applications")
      .select("*, customers(id, full_name, phone, customer_code)")
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(150);

    if (scoped && franchiseId) {
      q = q.eq("franchise_id", franchiseId);
    }

    const { data } = await q;
    setApps((data as PanApplication[]) || []);
    setLoading(false);
  }, [scoped, franchiseId]);

  useEffect(() => {
    loadApps();
  }, [loadApps]);

  function openStatusModal(app: PanApplication) {
    setEditingApp(app);
    const allowed = ALLOWED_PAN_TRANSITIONS[app.status] || [];
    setNextStatus(allowed[0] || app.status);
    setAckNo(app.official_ack_no || "");
    setPortalRef(app.official_portal_ref || "");
    setRejectionReason(app.rejection_reason || "");
    setRemarks("");
  }

  async function handleUpdateStatus(e: React.FormEvent) {
    e.preventDefault();
    if (!editingApp) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/pan/applications?id=${editingApp.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toStatus: nextStatus,
          officialAckNo: ackNo.trim() || null,
          officialPortalRef: portalRef.trim() || null,
          rejectionReason: rejectionReason.trim() || null,
          remarks: remarks.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error?.message || "Failed to update PAN status.");
      }
      showToast("success", `✅ Updated ${editingApp.pan_app_no} to '${nextStatus}'.`);
      setEditingApp(null);
      await loadApps();
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Status update failed");
    } finally {
      setSaving(false);
    }
  }

  const filtered = apps.filter((a) => {
    const matchStatus = statusFilter === "All" || a.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      a.pan_app_no.toLowerCase().includes(q) ||
      a.applicant_name.toLowerCase().includes(q) ||
      a.applicant_mobile.includes(q) ||
      (a.official_ack_no || "").toLowerCase().includes(q) ||
      a.form_code.toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  const totalOfficialFees = apps.reduce((s, a) => s + Number(a.official_fee || 0), 0);
  const totalServiceRevenue = apps.reduce((s, a) => s + Number(a.service_charge || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold text-[#009e49] uppercase">
            UTI PAN CARD SERVICE MODULE • യു.ടി.ഐ പാൻ കാർഡ് സേവന കേന്ദ്രം
          </span>
          <h1 className="text-2xl font-extrabold text-[#001f5c]">
            PAN Applications &amp; Authorized PSA Workbench
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="https://www.pan.utiitsl.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#003da5] text-[#003da5] text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-blue-50"
          >
            Official UTIITSL Portal <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <Link
            href="/dashboard/center/tokens"
            className="px-3.5 py-2.5 rounded-xl bg-amber-100 text-amber-900 border border-amber-300 text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            <Ticket className="w-4 h-4" /> PAN Token Queue
          </Link>
          <Link
            href="/dashboard/center/pan/new"
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow"
          >
            <Plus className="w-4 h-4" /> New PAN Application
          </Link>
        </div>
      </div>

      {/* Mode 1 Compliance Banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#003da5] shrink-0 mt-0.5" />
          <div>
            <div className="font-extrabold text-[#001f5c]">
              Active Mode: MODE 1 — Authorized Distributor / PSA Workflow (Forms 93, 94, 95, 96, CR-01, CR-02)
            </div>
            <p className="text-slate-600 mt-0.5">
              Zero external portal passwords stored. Record the official UTIITSL Acknowledgement Number after submitting through the authorized UTIITSL channel. Official fees are tracked separately from DIGITAL GRAMAM service revenue.
            </p>
          </div>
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
          {toast.type === "success" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{toast.text}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-6 gap-3">
        {[
          { label: "New PAN (93–96)", val: apps.filter((a) => a.service_type === "new_pan").length, cls: "text-[#001f5c]" },
          { label: "Corrections (CR)", val: apps.filter((a) => a.service_type === "correction").length, cls: "text-[#003da5]" },
          { label: "Docs Pending / Ready", val: apps.filter((a) => ["New", "Documents Pending", "Ready for Submission"].includes(a.status)).length, cls: "text-amber-700" },
          { label: "Submitted / Processing", val: apps.filter((a) => ["Submitted", "Processing"].includes(a.status)).length, cls: "text-indigo-700" },
          { label: "Completed", val: apps.filter((a) => a.status === "Completed").length, cls: "text-emerald-700" },
          { label: "Service Charge Rev", val: `₹${totalServiceRevenue.toLocaleString("en-IN")}`, sub: `Official Fee: ₹${totalOfficialFees.toLocaleString("en-IN")}`, cls: "text-[#009e49]" },
        ].map((k) => (
          <div key={k.label} className="bg-white rounded-2xl p-4 border border-blue-900/10 shadow-xs">
            <div className="text-[11px] font-bold text-slate-500">{k.label}</div>
            <div className={`text-2xl font-extrabold mt-1 ${k.cls}`}>{k.val}</div>
            {k.sub && <div className="text-[10px] font-semibold text-slate-400 mt-0.5">{k.sub}</div>}
          </div>
        ))}
      </div>

      {/* Filter & Search */}
      <div className="bg-white rounded-2xl p-4 border border-blue-900/10 shadow-xs flex flex-wrap gap-3 items-center justify-between">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by PAN App No, applicant name, mobile, Ack No, or Form 93/CR-01..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold bg-white"
        >
          <option value="All">All Statuses</option>
          {Object.keys(ALLOWED_PAN_TRANSITIONS).map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="h-44 animate-pulse bg-slate-50 rounded-2xl" />
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <CreditCard className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-500">
              No PAN applications found yet. Run migration <code>004_pan_module_and_tokens.sql</code> and create your first PAN application.
            </p>
            <Link
              href="/dashboard/center/pan/new"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#003da5] text-white text-xs font-extrabold"
            >
              <Plus className="w-4 h-4" /> Create New PAN Application
            </Link>
          </div>
        ) : (
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600">
                <th className="py-3 px-3 font-extrabold">PAN App No &amp; Form</th>
                <th className="py-3 px-3 font-extrabold">Applicant</th>
                <th className="py-3 px-3 font-extrabold">Official UTIITSL Ack No</th>
                <th className="py-3 px-3 font-extrabold">Fee Split (Official / Svc)</th>
                <th className="py-3 px-3 font-extrabold">Consent</th>
                <th className="py-3 px-3 font-extrabold">Status</th>
                <th className="py-3 px-3 font-extrabold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((app) => (
                <tr key={app.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3">
                    <div className="font-extrabold text-[#003da5]">{app.pan_app_no}</div>
                    <div className="text-[11px] font-bold text-slate-500">
                      {app.form_code} • {app.service_type}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-extrabold text-[#001f5c]">{app.applicant_name}</div>
                    <div className="text-[11px] text-slate-500">
                      {app.applicant_mobile}
                      {app.masked_existing_pan ? ` • Old PAN: ${app.masked_existing_pan}` : ""}
                    </div>
                  </td>
                  <td className="py-3 px-3 font-mono text-xs font-bold text-slate-700">
                    {app.official_ack_no || <span className="text-slate-400">Pending PSA Entry</span>}
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-extrabold text-emerald-700">
                      Total: ₹{Number(app.customer_total).toFixed(2)}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Official: ₹{Number(app.official_fee).toFixed(0)} + Svc: ₹
                      {Number(app.service_charge).toFixed(0)}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                        app.consent_accepted
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {app.consent_accepted ? "Verified" : "Missing"}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-blue-50 text-[#003da5]">
                      {app.status}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    {(ALLOWED_PAN_TRANSITIONS[app.status] || []).length > 0 && (
                      <button
                        type="button"
                        onClick={() => openStatusModal(app)}
                        className="px-3 py-1.5 rounded-lg bg-[#001f5c] text-white text-[11px] font-extrabold hover:bg-[#003da5]"
                      >
                        Update / Record Ack
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Status Transition & Official Ack Modal */}
      {editingApp && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingApp(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setEditingApp(null)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
            <div>
              <span className="text-[11px] font-extrabold text-[#009e49]">
                {editingApp.pan_app_no} • {editingApp.form_code}
              </span>
              <h3 className="text-lg font-extrabold text-[#001f5c]">
                Update PAN Status &amp; Official Reference
              </h3>
            </div>

            <form onSubmit={handleUpdateStatus} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">Next Status *</label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as WorkflowStatus)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold bg-white"
                >
                  {(ALLOWED_PAN_TRANSITIONS[editingApp.status] || []).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  Official UTIITSL Acknowledgement / Coupon No {nextStatus === "Submitted" ? "*" : ""}
                </label>
                <input
                  type="text"
                  required={nextStatus === "Submitted"}
                  value={ackNo}
                  onChange={(e) => setAckNo(e.target.value)}
                  placeholder="Enter official UTIITSL Acknowledgement No"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  Official Portal Reference / Fee Receipt Ref
                </label>
                <input
                  type="text"
                  value={portalRef}
                  onChange={(e) => setPortalRef(e.target.value)}
                  placeholder="Optional PSA reference"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              {nextStatus === "Rejected" && (
                <div>
                  <label className="block text-xs font-bold text-red-700 mb-1">
                    Rejection Reason *
                  </label>
                  <input
                    type="text"
                    required
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Reason for rejection"
                    className="w-full rounded-xl border border-red-300 px-3 py-2 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">Remarks</label>
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Audit note..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm disabled:opacity-60"
              >
                {saving ? "Updating..." : `Save Status: ${nextStatus}`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
