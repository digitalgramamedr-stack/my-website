"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ClipboardList,
  Plus,
  Edit3,
  Trash2,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { logAuditAction } from "@/lib/saas/audit";
import { SERVICE_CATEGORIES_LIST } from "@/lib/saas/rbac";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import type { ServiceCatalogItem } from "@/types/saas";

export default function HQServicesCatalogPage() {
  const { profile } = useSaaSAuth();
  const [services, setServices] = useState<ServiceCatalogItem[]>([]);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceCatalogItem | null>(null);
  const [serviceName, setServiceName] = useState("");
  const [serviceNameMl, setServiceNameMl] = useState("");
  const [category, setCategory] = useState("Revenue");
  const [govtFee, setGovtFee] = useState("0");
  const [serviceCharge, setServiceCharge] = useState("50");
  const [hqCommissionPct, setHqCommissionPct] = useState("10");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const loadServices = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("services_catalog")
      .select("*")
      .order("category", { ascending: true })
      .order("service_name", { ascending: true });
    setServices((data as ServiceCatalogItem[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  function openNew() {
    setEditing(null);
    setServiceName("");
    setServiceNameMl("");
    setCategory("Revenue");
    setGovtFee("0");
    setServiceCharge("50");
    setHqCommissionPct("10");
    setIsActive(true);
    setModalOpen(true);
  }

  function openEdit(item: ServiceCatalogItem) {
    setEditing(item);
    setServiceName(item.service_name);
    setServiceNameMl(item.service_name_ml || "");
    setCategory(item.category);
    setGovtFee(String(item.govt_fee));
    setServiceCharge(String(item.service_charge));
    setHqCommissionPct(String(item.hq_commission_percent));
    setIsActive(item.is_active);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    setSaving(true);

    try {
      const payload: Record<string, unknown> = {
        service_name: serviceName.trim(),
        service_name_ml: serviceNameMl.trim() || null,
        category,
        govt_fee: Number(govtFee) || 0,
        service_charge: Number(serviceCharge) || 0,
        hq_commission_percent: Number(hqCommissionPct) || 0,
        is_active: isActive,
      };
      if (profile?.tenant_id) {
        payload.tenant_id = profile.tenant_id;
      }

      if (editing) {
        const { error } = await supabase
          .from("services_catalog")
          .update(payload)
          .eq("id", editing.id);
        if (error) throw error;

        await logAuditAction(supabase, {
          action: "UPDATE_SERVICE_PRICE",
          entity_type: "services_catalog",
          entity_id: editing.id,
          details: {
            service_name: payload.service_name,
            old_service_charge: editing.service_charge,
            new_service_charge: payload.service_charge,
            govt_fee: payload.govt_fee,
            hq_commission_percent: payload.hq_commission_percent,
          },
        });
        showToast("success", `✅ Service "${payload.service_name}" updated & audit logged.`);
      } else {
        const { data, error } = await supabase
          .from("services_catalog")
          .insert([payload])
          .select("id")
          .single();
        if (error) throw error;

        await logAuditAction(supabase, {
          action: "CREATE_SERVICE",
          entity_type: "services_catalog",
          entity_id: data?.id || null,
          details: payload,
        });
        showToast("success", `✅ Service "${payload.service_name}" added to Master Catalog.`);
      }

      setModalOpen(false);
      await loadServices();
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Failed to save service");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: ServiceCatalogItem) {
    if (!confirm(`Delete "${item.service_name}" from master catalog?`)) return;
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase.from("services_catalog").delete().eq("id", item.id);
    if (error) {
      showToast("error", error.message);
    } else {
      await logAuditAction(supabase, {
        action: "DELETE_SERVICE",
        entity_type: "services_catalog",
        entity_id: item.id,
        details: { service_name: item.service_name, category: item.category },
      });
      showToast("success", `Service "${item.service_name}" deleted & audit logged.`);
      await loadServices();
    }
  }

  const filtered = services.filter((s) => {
    const q = search.trim().toLowerCase();
    const matchCat = catFilter === "All" || s.category === catFilter;
    const matchQ =
      !q ||
      s.service_name.toLowerCase().includes(q) ||
      (s.service_name_ml || "").toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold text-[#009e49] uppercase">
            HQ PRICING &amp; COMMISSION • മാസ്റ്റർ സർവീസ് കാറ്റലോഗ്
          </span>
          <h1 className="text-2xl font-extrabold text-[#001f5c]">Master Service Catalog</h1>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow"
        >
          <Plus className="w-4 h-4" /> Add Master Service
        </button>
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

      {/* Search & Category Filter */}
      <div className="bg-white rounded-2xl p-4 border border-blue-900/10 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search service (e.g. Income Certificate, K-Smart, PAN, PVC ID)..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#009e49]"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="sm:w-56 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold bg-slate-50"
        >
          <option value="All">All Categories</option>
          {SERVICE_CATEGORIES_LIST.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="h-44 animate-pulse bg-slate-50 rounded-2xl" />
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-sm">
            <ClipboardList className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            No services in catalog yet. Add K-Smart, Revenue, PAN, DTP &amp; PVC ID services.
          </div>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600 text-xs">
                <th className="py-3 px-4 font-extrabold">Service Name</th>
                <th className="py-3 px-4 font-extrabold">Category</th>
                <th className="py-3 px-4 font-extrabold">Govt Fee</th>
                <th className="py-3 px-4 font-extrabold">Service Charge</th>
                <th className="py-3 px-4 font-extrabold">Total Fee</th>
                <th className="py-3 px-4 font-extrabold">HQ Commission</th>
                <th className="py-3 px-4 font-extrabold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => {
                const total = Number(s.govt_fee || 0) + Number(s.service_charge || 0);
                const hqCut =
                  (Number(s.service_charge || 0) * Number(s.hq_commission_percent || 0)) / 100;
                return (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-[#001f5c]">{s.service_name}</div>
                      {s.service_name_ml && (
                        <div className="text-[11px] text-emerald-700 font-semibold">
                          {s.service_name_ml}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#003da5] text-[11px] font-extrabold">
                        {s.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-bold">₹{Number(s.govt_fee).toFixed(2)}</td>
                    <td className="py-3.5 px-4 font-bold text-[#009e49]">
                      ₹{Number(s.service_charge).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-[#001f5c]">
                      ₹{total.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-extrabold text-amber-700">
                        {Number(s.hq_commission_percent)}%
                      </span>
                      <span className="text-[11px] text-slate-500 ml-1">
                        (₹{hqCut.toFixed(2)})
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="p-2 rounded-lg bg-blue-50 text-[#003da5] hover:bg-[#003da5] hover:text-white transition"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(s)}
                          className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {/* Add / Edit Service Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl relative space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-lg font-extrabold text-[#001f5c]">
              {editing ? "Update Master Service" : "Add Service to Master Catalog"}
            </h3>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  Service Name (English) *
                </label>
                <input
                  type="text"
                  required
                  value={serviceName}
                  onChange={(e) => setServiceName(e.target.value)}
                  placeholder="e.g., Income Certificate (e-District)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  Service Name (Malayalam)
                </label>
                <input
                  type="text"
                  value={serviceNameMl}
                  onChange={(e) => setServiceNameMl(e.target.value)}
                  placeholder="ഉദാ: വരുമാന സർട്ടിഫിക്കറ്റ്"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {SERVICE_CATEGORIES_LIST.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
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
                    required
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
                    required
                    value={serviceCharge}
                    onChange={(e) => setServiceCharge(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#001f5c] mb-1">
                    HQ Comm (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    required
                    value={hqCommissionPct}
                    onChange={(e) => setHqCommissionPct(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-sm font-bold"
                  />
                </div>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 text-xs flex justify-between font-bold text-[#001f5c]">
                <span>Customer Total:</span>
                <span className="text-[#009e49]">
                  ₹{((Number(govtFee) || 0) + (Number(serviceCharge) || 0)).toFixed(2)}
                </span>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 accent-[#009e49]"
                />
                Active in Service Catalog
              </label>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm disabled:opacity-60"
              >
                {saving ? "Saving..." : editing ? "Update Service Pricing" : "Save Service"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
