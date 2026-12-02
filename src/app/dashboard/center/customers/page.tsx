"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Plus,
  Search,
  History,
  MessageCircle,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  CreditCard,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import { isCenterScopedRole } from "@/lib/saas/rbac";
import { logAuditAction } from "@/lib/saas/audit";
import type { Center, Customer, ServiceApplication } from "@/types/saas";

export default function CenterCustomersCRMPage() {
  const { role, profile, center } = useSaaSAuth();
  const scoped = isCenterScopedRole(role);

  const [centersList, setCentersList] = useState<Center[]>([]);
  const [selectedCenterId, setSelectedCenterId] = useState<string>("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Add Customer Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // History Drawer Modal
  const [historyCustomer, setHistoryCustomer] = useState<Customer | null>(null);
  const [historyApps, setHistoryApps] = useState<ServiceApplication[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const effectiveCenterId = scoped
    ? profile?.center_id || center?.id || ""
    : selectedCenterId || center?.id || "";

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    async function initCenters() {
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
    initCenters();
  }, [scoped, profile?.center_id, center?.id, selectedCenterId]);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    if (!supabase || !effectiveCenterId) {
      setLoading(false);
      return;
    }

    // Strict center_id scoping reinforcing RLS
    const { data } = await supabase
      .from("customers")
      .select("*")
      .eq("center_id", effectiveCenterId)
      .order("created_at", { ascending: false });

    setCustomers((data as Customer[]) || []);
    setLoading(false);
  }, [effectiveCenterId]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  async function handleAddCustomer(e: React.FormEvent) {
    e.preventDefault();
    if (!effectiveCenterId) {
      showToast("error", "No center selected or assigned.");
      return;
    }
    const supabase = createClient();
    if (!supabase) return;

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        center_id: effectiveCenterId,
        full_name: fullName.trim(),
        phone: phone.trim(),
        whatsapp: whatsapp.trim() || phone.trim(),
        email: email.trim() || null,
        address: address.trim() || null,
        notes: notes.trim() || null,
      };
      if (profile?.tenant_id) {
        payload.tenant_id = profile.tenant_id;
      }

      const { error } = await supabase.from("customers").insert([payload]);
      if (error) throw error;

      showToast("success", `✅ Customer "${fullName.trim()}" added to CRM.`);
      setFullName("");
      setPhone("");
      setWhatsapp("");
      setEmail("");
      setAddress("");
      setNotes("");
      setModalOpen(false);
      await loadCustomers();
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Failed to add customer");
    } finally {
      setSaving(false);
    }
  }

  async function openHistory(c: Customer) {
    setHistoryCustomer(c);
    setHistoryLoading(true);
    const supabase = createClient();
    if (!supabase) {
      setHistoryLoading(false);
      return;
    }
    const { data } = await supabase
      .from("service_applications")
      .select("*")
      .eq("center_id", effectiveCenterId)
      .eq("customer_id", c.id)
      .order("created_at", { ascending: false });
    setHistoryApps((data as ServiceApplication[]) || []);
    setHistoryLoading(false);
  }

  async function handleDeleteCustomer(c: Customer) {
    if (!confirm(`Delete customer "${c.full_name}"?`)) return;
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase
      .from("customers")
      .delete()
      .eq("id", c.id)
      .eq("center_id", effectiveCenterId);

    if (error) {
      showToast("error", error.message);
    } else {
      await logAuditAction(supabase, {
        action: "DELETE_CUSTOMER",
        entity_type: "customers",
        entity_id: c.id,
        center_id: effectiveCenterId,
        details: { full_name: c.full_name, phone: c.phone },
      });
      showToast("success", `Deleted customer "${c.full_name}" (logged to audit trail).`);
      await loadCustomers();
    }
  }

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      c.full_name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      (c.whatsapp || "").toLowerCase().includes(q) ||
      (c.address || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold text-[#009e49] uppercase">
            CUSTOMER CRM • കസ്റ്റമർ മാനേജ്മെന്റ്
          </span>
          <h1 className="text-2xl font-extrabold text-[#001f5c]">
            Customer Directory &amp; Service History
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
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
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow"
          >
            <Plus className="w-4 h-4" /> Add Customer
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

      {/* Search by Phone or Name */}
      <div className="bg-white rounded-2xl p-4 border border-blue-900/10 shadow-sm">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by phone number or customer name..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#009e49]"
          />
        </div>
      </div>

      {/* Customer Table */}
      <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="h-44 animate-pulse bg-slate-50 rounded-2xl" />
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-sm">
            <Users className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            No customers found in this center. Click &quot;Add Customer&quot; to register a walk-in citizen.
          </div>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600 text-xs">
                <th className="py-3 px-4 font-extrabold">Customer Name</th>
                <th className="py-3 px-4 font-extrabold">Phone / WhatsApp</th>
                <th className="py-3 px-4 font-extrabold">Address</th>
                <th className="py-3 px-4 font-extrabold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c) => {
                const digits = (c.whatsapp || c.phone).replace(/\D/g, "");
                const waNum = digits.length === 10 ? `91${digits}` : digits;
                return (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-[#001f5c]">{c.full_name}</div>
                      {c.email && <div className="text-[11px] text-slate-500">{c.email}</div>}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-800">{c.phone}</div>
                      {c.whatsapp && c.whatsapp !== c.phone && (
                        <div className="text-[11px] text-emerald-700">WA: {c.whatsapp}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">
                      {c.address || "—"}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => openHistory(c)}
                          className="px-3 py-1.5 rounded-lg bg-blue-50 text-[#003da5] text-xs font-bold hover:bg-[#003da5] hover:text-white inline-flex items-center gap-1 transition"
                        >
                          <History className="w-3.5 h-3.5" /> History
                        </button>
                        {waNum && (
                          <a
                            href={`https://wa.me/${waNum}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white transition"
                            title="Open WhatsApp"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {(role === "franchise_owner" || role === "super_admin") && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomer(c)}
                            className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white transition"
                            title="Delete Customer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Customer Modal */}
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
              Add New Customer (പുതിയ കസ്റ്റമറെ ചേർക്കുക)
            </h3>

            <form onSubmit={handleAddCustomer} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Customer Name"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#001f5c] mb-1">Phone *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#001f5c] mb-1">WhatsApp</label>
                  <input
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="Same as phone"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House Name, Place, PIN"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">Notes</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional reference notes"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Customer"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Customer Service History Modal */}
      {historyCustomer && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setHistoryCustomer(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 bg-gradient-to-r from-[#001f5c] to-[#003da5] text-white flex items-center justify-between">
              <div>
                <div className="text-[11px] text-emerald-300 font-bold uppercase">
                  CUSTOMER SERVICE HISTORY
                </div>
                <h3 className="text-lg font-extrabold">{historyCustomer.full_name}</h3>
                <p className="text-xs text-blue-200">
                  {historyCustomer.phone} • {historyCustomer.address || "No address"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryCustomer(null)}
                className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3">
              {historyLoading ? (
                <div className="h-32 bg-slate-50 rounded-2xl animate-pulse" />
              ) : historyApps.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">
                  No service applications recorded for this customer yet.
                </p>
              ) : (
                historyApps.map((app) => (
                  <div
                    key={app.id}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="font-extrabold text-sm text-[#001f5c]">
                        {app.service_name || "Service"}
                      </div>
                      <div className="text-xs text-slate-500">
                        Ack No: <strong>{app.govt_ack_no || "—"}</strong> •{" "}
                        {new Date(app.created_at).toLocaleDateString("en-IN")}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-extrabold text-sm text-emerald-700">
                        ₹{Number(app.total_amount).toFixed(2)} ({app.payment_mode})
                      </div>
                      <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full bg-blue-100 text-[#003da5] text-[11px] font-extrabold">
                        {app.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
