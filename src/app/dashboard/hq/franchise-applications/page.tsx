"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  FileText,
  CheckCircle2,
  XCircle,
  Phone,
  MessageCircle,
  RefreshCw,
  AlertCircle,
  X,
  Building2,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { KERALA_DISTRICTS } from "@/lib/constants";
import { logAuditAction } from "@/lib/saas/audit";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import type { FranchiseApplication } from "@/types/database";

export default function HQFranchiseApplicationsPage() {
  const { profile } = useSaaSAuth();
  const [applications, setApplications] = useState<FranchiseApplication[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Approve -> Create Center Modal
  const [approvingApp, setApprovingApp] = useState<FranchiseApplication | null>(null);
  const [centerCode, setCenterCode] = useState("");
  const [centerName, setCenterName] = useState("");
  const [address, setAddress] = useState("");
  const [saving, setSaving] = useState(false);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  };

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("franchise_applications")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setErrorMsg(
        `Unable to load franchise_applications: ${error.message}. Ensure your role is 'super_admin' or 'ho_staff' and RLS select policy is enabled.`
      );
      setApplications([]);
    } else {
      setApplications((data as FranchiseApplication[]) || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  function openApproveModal(app: FranchiseApplication) {
    const dist = KERALA_DISTRICTS.find(
      (d) => d.en.toLowerCase() === app.district.toLowerCase()
    );
    const prefix = dist ? dist.code : "KER";
    const randSuffix = String(Math.floor(10 + Math.random() * 89));

    setApprovingApp(app);
    setCenterCode(`DG-${prefix}-${randSuffix}`);
    setCenterName(`Digital Gramam CSC - ${app.location_city}`);
    setAddress(`${app.location_city}, ${app.district}, Kerala`);
  }

  async function handleApproveAndCreateCenter(e: React.FormEvent) {
    e.preventDefault();
    if (!approvingApp) return;
    const supabase = createClient();
    if (!supabase) return;

    setSaving(true);
    try {
      const code = centerCode.trim().toUpperCase();
      const name = centerName.trim();
      const addr = address.trim();
      const bonus = approvingApp.plan_selected.includes("14999") ? 1000 : 0;

      // 1. Mark franchise application approved
      const { error: appErr } = await supabase
        .from("franchise_applications")
        .update({ status: "approved" })
        .eq("id", approvingApp.id);
      if (appErr) throw appErr;

      // 2. Create center in SaaS `centers` table
      const nextYear = new Date();
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      const centerPayload: Record<string, unknown> = {
        center_code: code,
        center_name: name,
        district: approvingApp.district,
        location: approvingApp.location_city,
        address: addr,
        phone: approvingApp.phone,
        wallet_balance: bonus,
        renewal_date: nextYear.toISOString().slice(0, 10),
        is_active: true,
      };
      if (profile?.tenant_id) centerPayload.tenant_id = profile.tenant_id;

      const { error: centerErr } = await supabase.from("centers").insert([centerPayload]);
      if (centerErr) {
        console.warn("centers insert note:", centerErr.message);
      }

      // 3. Also sync to `branches` table for public Branch Locator if present
      await supabase
        .from("branches")
        .insert([
          {
            branch_code: code,
            branch_name: name,
            district: approvingApp.district,
            location: approvingApp.location_city,
            address: addr,
            phone: approvingApp.phone,
            wallet_balance: bonus,
            is_active: true,
          },
        ])
        .then(() => {});

      await logAuditAction(supabase, {
        action: "APPROVE_FRANCHISE_APPLICATION",
        entity_type: "franchise_applications",
        entity_id: approvingApp.id,
        details: {
          applicant_name: approvingApp.applicant_name,
          center_code: code,
          plan: approvingApp.plan_selected,
        },
      });

      showToast(
        "success",
        `✅ Approved ${approvingApp.applicant_name} & activated center ${code}!`
      );
      setApprovingApp(null);
      await loadApplications();
    } catch (err: unknown) {
      const pgErr = err as { message?: string } | null;
      showToast("error", pgErr?.message || "Failed to approve application");
    } finally {
      setSaving(false);
    }
  }

  async function handleReject(app: FranchiseApplication) {
    if (!confirm(`Reject franchise application from ${app.applicant_name}?`)) return;
    const supabase = createClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("franchise_applications")
      .update({ status: "rejected" })
      .eq("id", app.id);

    if (error) {
      showToast("error", error.message);
    } else {
      await logAuditAction(supabase, {
        action: "REJECT_FRANCHISE_APPLICATION",
        entity_type: "franchise_applications",
        entity_id: app.id,
        details: { applicant_name: app.applicant_name, district: app.district },
      });
      showToast("success", `Application from ${app.applicant_name} marked as rejected.`);
      await loadApplications();
    }
  }

  async function handleDeleteApplication(app: FranchiseApplication) {
    if (!confirm(`Delete franchise application from "${app.applicant_name}" permanently?`)) {
      return;
    }
    const supabase = createClient();
    if (!supabase) return;

    const { error } = await supabase
      .from("franchise_applications")
      .delete()
      .eq("id", app.id);

    if (error) {
      showToast("error", error.message);
    } else {
      await logAuditAction(supabase, {
        action: "DELETE_FRANCHISE_APPLICATION",
        entity_type: "franchise_applications",
        entity_id: app.id,
        details: { applicant_name: app.applicant_name, phone: app.phone },
      });
      showToast("success", `🗑️ Application from ${app.applicant_name} deleted.`);
      await loadApplications();
    }
  }

  const filtered = applications.filter(
    (a) => statusFilter === "all" || a.status === statusFilter
  );

  const pendingCount = applications.filter((a) => a.status === "pending").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold text-[#009e49] uppercase">
            NEW FRANCHISE LEADS • ഫ്രാഞ്ചൈസി അപേക്ഷകൾ
          </span>
          <h1 className="text-2xl font-extrabold text-[#001f5c]">
            Franchise Applications ({pendingCount} Pending)
          </h1>
        </div>
        <button
          type="button"
          onClick={loadApplications}
          className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-slate-50"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs font-bold flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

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

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          ["all", `All (${applications.length})`],
          ["pending", `Pending (${pendingCount})`],
          ["approved", `Approved (${applications.filter((a) => a.status === "approved").length})`],
          ["rejected", `Rejected (${applications.filter((a) => a.status === "rejected").length})`],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setStatusFilter(key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
              statusFilter === key
                ? "bg-gradient-to-r from-[#003da5] to-[#009e49] text-white shadow"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-blue-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Applications Table */}
      <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="h-44 animate-pulse bg-slate-50 rounded-2xl" />
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-sm">
            <FileText className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            No franchise applications found for this filter.
          </div>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600 text-xs">
                <th className="py-3 px-4 font-extrabold">Applicant &amp; Date</th>
                <th className="py-3 px-4 font-extrabold">Contact</th>
                <th className="py-3 px-4 font-extrabold">District &amp; Place</th>
                <th className="py-3 px-4 font-extrabold">Plan &amp; Shop</th>
                <th className="py-3 px-4 font-extrabold">Status</th>
                <th className="py-3 px-4 font-extrabold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((app) => {
                const waDigits = (app.whatsapp || app.phone).replace(/\D/g, "");
                const waNum = waDigits.length === 10 ? `91${waDigits}` : waDigits;
                return (
                  <tr key={app.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-[#001f5c]">{app.applicant_name}</div>
                      <div className="text-[11px] text-slate-500">
                        {new Date(app.created_at).toLocaleString("en-IN")}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col gap-1">
                        <a
                          href={`tel:${app.phone}`}
                          className="inline-flex items-center gap-1 font-bold text-[#003da5] hover:underline"
                        >
                          <Phone className="w-3.5 h-3.5" /> {app.phone}
                        </a>
                        {waNum && (
                          <a
                            href={`https://wa.me/${waNum}?text=${encodeURIComponent(
                              `നമസ്കാരം ${app.applicant_name}, ഡിജിറ്റൽ ഗ്രാമം ഫ്രാഞ്ചൈസി അപേക്ഷ ലഭിച്ചു. കൂടുതൽ വിവരങ്ങൾക്കായി ബന്ധപ്പെടുന്നു.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-800">{app.location_city}</div>
                      <div className="text-[11px] text-slate-500">{app.district}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-[#003da5]">{app.plan_selected}</div>
                      <div className="text-[11px] text-slate-500">
                        Shop Space: {app.has_shop ? "Yes (ഉണ്ട്)" : "Planning (ഇല്ല)"}
                      </div>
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
                      <div className="flex flex-wrap gap-1.5">
                        {app.status === "pending" && (
                          <>
                            <button
                              type="button"
                              onClick={() => openApproveModal(app)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 inline-flex items-center gap-1"
                            >
                              <Building2 className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReject(app)}
                              className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold hover:bg-amber-100 inline-flex items-center gap-1"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteApplication(app)}
                          className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 border border-red-200 text-xs font-bold hover:bg-red-600 hover:text-white inline-flex items-center gap-1 transition"
                          title="Delete Application"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Approve Modal */}
      {approvingApp && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setApprovingApp(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl relative space-y-4"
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
                APPROVE &amp; CREATE CENTER
              </span>
              <h3 className="text-lg font-extrabold text-[#001f5c]">
                {approvingApp.applicant_name}
              </h3>
              <p className="text-xs text-slate-500">
                {approvingApp.plan_selected} • {approvingApp.location_city}, {approvingApp.district}
              </p>
            </div>

            <form onSubmit={handleApproveAndCreateCenter} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  New Center Code *
                </label>
                <input
                  type="text"
                  required
                  value={centerCode}
                  onChange={(e) => setCenterCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-extrabold uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  Center Name *
                </label>
                <input
                  type="text"
                  required
                  value={centerName}
                  onChange={(e) => setCenterName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  Full Address *
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm disabled:opacity-60"
              >
                {saving ? "Activating Center..." : "Approve & Activate Franchise Center"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
