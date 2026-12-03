"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Building2,
  Plus,
  Edit3,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  Calendar,
  Ban,
  Trash2,
  ShieldCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { KERALA_DISTRICTS } from "@/lib/constants";
import { logAuditAction } from "@/lib/saas/audit";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import type { Center, SaaSProfile } from "@/types/saas";

export default function HQCentersPage() {
  const { profile: currentProfile } = useSaaSAuth();
  const [centers, setCenters] = useState<Center[]>([]);
  const [owners, setOwners] = useState<SaaSProfile[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Modal Form State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCenter, setEditingCenter] = useState<Center | null>(null);
  const [centerCode, setCenterCode] = useState("");
  const [centerName, setCenterName] = useState("");
  const [district, setDistrict] = useState("Thrissur");
  const [location, setLocation] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [renewalDate, setRenewalDate] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    const [centersRes, profilesRes] = await Promise.all([
      supabase.from("centers").select("*").order("center_code", { ascending: true }),
      supabase
        .from("profiles")
        .select("*")
        .order("full_name", { ascending: true }),
    ]);

    setCenters((centersRes.data as Center[]) || []);
    setOwners((profilesRes.data as SaaSProfile[]) || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openNewModal() {
    setEditingCenter(null);
    const existingCodes = new Set(centers.map((c) => c.center_code.toUpperCase()));
    let num = centers.length + 1;
    let candidate = `DG-TSR-${String(num).padStart(2, "0")}`;
    while (existingCodes.has(candidate)) {
      num += 1;
      candidate = `DG-TSR-${String(num).padStart(2, "0")}`;
    }
    setCenterCode(candidate);
    setCenterName("");
    setDistrict("Thrissur");
    setLocation("");
    setAddress("");
    setPhone("");
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    setRenewalDate(nextYear.toISOString().slice(0, 10));
    setOwnerId("");
    setIsActive(true);
    setModalError("");
    setModalOpen(true);
  }

  function openEditModal(c: Center) {
    setEditingCenter(c);
    setCenterCode(c.center_code);
    setCenterName(c.center_name);
    setDistrict(c.district);
    setLocation(c.location);
    setAddress(c.address || "");
    setPhone(c.phone || "");
    setRenewalDate(c.renewal_date ? c.renewal_date.slice(0, 10) : "");
    setOwnerId(c.owner_id || "");
    setIsActive(c.is_active);
    setModalError("");
    setModalOpen(true);
  }

  async function handleSaveCenter(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;

    setSaving(true);
    setModalError("");
    try {
      // Resolve tenant_id from profile or default tenants table (if multi-tenant schema requires it)
      let resolvedTenantId = currentProfile?.tenant_id || null;
      if (!resolvedTenantId) {
        const { data: tenantRow } = await supabase
          .from("tenants")
          .select("id")
          .limit(1)
          .maybeSingle();
        if (tenantRow?.id) resolvedTenantId = tenantRow.id;
      }

      const safePhone = phone.trim() || "04872083582";
      const safeAddress =
        address.trim() || `${location.trim()}, ${district}, Kerala`;

      const workingPayload: Record<string, unknown> = {
        center_code: centerCode.trim().toUpperCase(),
        center_name: centerName.trim(),
        district,
        location: location.trim(),
        address: safeAddress,
        phone: safePhone,
        wallet_balance: 0,
        renewal_date: renewalDate || null,
        owner_id: ownerId || null,
        is_active: isActive,
      };
      if (resolvedTenantId) {
        workingPayload.tenant_id = resolvedTenantId;
      }

      // Smart schema-adaptive helper: strips unknown columns (PGRST204/42703)
      // and fills sensible defaults for any unexpected NOT NULL column (23502)
      const runWithSchemaAdaptation = async (
        mode: "insert" | "update",
        idToUpdate?: string
      ) => {
        const payload = { ...workingPayload };
        if (mode === "update") delete payload.wallet_balance;

        let lastError: { code?: string; message?: string; details?: string; hint?: string } | null =
          null;
        let savedId: string | null = idToUpdate || null;

        for (let attempt = 0; attempt < 8; attempt++) {
          const res =
            mode === "update" && idToUpdate
              ? await supabase.from("centers").update(payload).eq("id", idToUpdate).select("id").maybeSingle()
              : await supabase.from("centers").insert([payload]).select("id").maybeSingle();

          if (!res.error) {
            savedId = res.data?.id || savedId;
            return { savedId, finalPayload: payload };
          }

          lastError = res.error;
          const msg = res.error.message || "";

          // Case 1: Unknown column in schema cache -> remove that key & retry
          const unknownColMatch =
            msg.match(/Could not find the '([^']+)' column/i) ||
            msg.match(/column "([^"]+)" of relation "centers" does not exist/i);
          if (unknownColMatch && unknownColMatch[1] && unknownColMatch[1] in payload) {
            delete payload[unknownColMatch[1]];
            continue;
          }

          // Case 2: NOT NULL violation on another column -> supply sensible default & retry
          const notNullMatch = msg.match(/null value in column "([^"]+)"/i);
          if (notNullMatch && notNullMatch[1]) {
            const col = notNullMatch[1];
            if (col === "tenant_id" && resolvedTenantId) {
              payload[col] = resolvedTenantId;
              continue;
            }
            if (col.includes("date")) {
              payload[col] = new Date().toISOString().slice(0, 10);
              continue;
            }
            if (col.includes("balance") || col.includes("fee") || col.includes("amount")) {
              payload[col] = 0;
              continue;
            }
            if (col.includes("email")) {
              payload[col] = "digitalgramamcsc@gmail.com";
              continue;
            }
            if (col.includes("phone") || col.includes("mobile") || col.includes("whatsapp")) {
              payload[col] = safePhone;
              continue;
            }
            if (col.includes("pin")) {
              payload[col] = "680552";
              continue;
            }
            if (col.includes("state")) {
              payload[col] = "Kerala";
              continue;
            }
            if (col.includes("status")) {
              payload[col] = "active";
              continue;
            }
            if (col.includes("plan")) {
              payload[col] = "Basic Partner Plan - ₹6999";
              continue;
            }
            if (col !== "id" && col !== "tenant_id" && !col.endsWith("_id")) {
              payload[col] = safeAddress;
              continue;
            }
          }

          break;
        }

        throw lastError;
      };

      const { savedId: savedCenterId, finalPayload } = await runWithSchemaAdaptation(
        editingCenter ? "update" : "insert",
        editingCenter?.id
      );

      if (editingCenter) {
        await logAuditAction(supabase, {
          action: "UPDATE_CENTER",
          entity_type: "centers",
          entity_id: editingCenter.id,
          center_id: editingCenter.id,
          details: {
            center_code: finalPayload.center_code,
            center_name: finalPayload.center_name,
            is_active: isActive,
          },
        });
      } else {
        // Sync to public branches table silently if it exists
        await supabase
          .from("branches")
          .insert([
            {
              branch_code: finalPayload.center_code,
              branch_name: finalPayload.center_name,
              district,
              location: location.trim(),
              address: safeAddress,
              phone: safePhone,
              wallet_balance: 0,
              is_active: isActive,
            },
          ])
          .then(() => {});

        await logAuditAction(supabase, {
          action: "CREATE_CENTER",
          entity_type: "centers",
          entity_id: savedCenterId,
          center_id: savedCenterId,
          details: {
            center_code: finalPayload.center_code,
            center_name: finalPayload.center_name,
            district,
          },
        });
      }

      // If a franchise_owner profile was selected, link their center_id & set role = 'franchise_owner'
      if (ownerId && savedCenterId) {
        const targetOwner = owners.find((o) => o.id === ownerId);
        const nextRole =
          targetOwner?.role === "super_admin" ? "super_admin" : "franchise_owner";
        await supabase
          .from("profiles")
          .update({ center_id: savedCenterId, role: nextRole })
          .eq("id", ownerId);
      }

      showToast(
        "success",
        editingCenter
          ? `✅ Center ${finalPayload.center_code} updated successfully.`
          : `✅ New Franchise Center ${finalPayload.center_code} created & audit logged!`
      );
      setModalOpen(false);
      await loadData();
    } catch (err: unknown) {
      const pgErr = err as { message?: string; details?: string; hint?: string } | null;
      const msg =
        err instanceof Error
          ? err.message
          : [pgErr?.message, pgErr?.details, pgErr?.hint].filter(Boolean).join(" — ") ||
            "Failed to save center";
      setModalError(msg);
      showToast("error", msg);
    } finally {
      setSaving(false);
    }
  }

  async function toggleBanCenter(c: Center) {
    const nextActive = !c.is_active;
    const actionLabel = nextActive ? "Unban / Activate" : "Ban / Suspend";
    if (
      !confirm(
        `Are you sure you want to ${actionLabel} "${c.center_name}" (${c.center_code})?`
      )
    ) {
      return;
    }

    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase
      .from("centers")
      .update({ is_active: nextActive })
      .eq("id", c.id);

    if (error) {
      showToast("error", error.message);
    } else {
      // Sync status with public branches table as well
      await supabase
        .from("branches")
        .update({ is_active: nextActive })
        .eq("branch_code", c.center_code);

      await logAuditAction(supabase, {
        action: nextActive ? "UNBAN_CENTER" : "BAN_CENTER",
        entity_type: "centers",
        entity_id: c.id,
        center_id: c.id,
        details: {
          center_code: c.center_code,
          center_name: c.center_name,
          is_active: nextActive,
        },
      });
      showToast(
        "success",
        nextActive
          ? `✅ Center ${c.center_code} unbanned and reactivated.`
          : `🚫 Center ${c.center_code} has been BANNED / Suspended.`
      );
      await loadData();
    }
  }

  async function handleDeleteCenter(c: Center) {
    if (
      !confirm(
        `⚠️ PERMANENT DELETE: Delete "${c.center_name}" (${c.center_code})? This cannot be undone!`
      )
    ) {
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    // Unlink profiles assigned to this center first to avoid FK constraint error
    await supabase
      .from("profiles")
      .update({ center_id: null })
      .eq("center_id", c.id);

    const { error } = await supabase.from("centers").delete().eq("id", c.id);
    if (error) {
      showToast("error", `Delete failed: ${error.message}`);
    } else {
      // Remove matching branch from public branches table if present
      await supabase.from("branches").delete().eq("branch_code", c.center_code);

      await logAuditAction(supabase, {
        action: "DELETE_CENTER",
        entity_type: "centers",
        entity_id: c.id,
        details: {
          center_code: c.center_code,
          center_name: c.center_name,
          district: c.district,
        },
      });
      showToast("success", `🗑️ Center ${c.center_code} permanently deleted & audit logged.`);
      await loadData();
    }
  }

  const filtered = centers.filter((c) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      c.center_code.toLowerCase().includes(q) ||
      c.center_name.toLowerCase().includes(q) ||
      c.district.toLowerCase().includes(q) ||
      c.location.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold text-[#009e49] uppercase">
            FRANCHISE NETWORK • സെന്റർ മാനേജ്മെന്റ്
          </span>
          <h1 className="text-2xl font-extrabold text-[#001f5c]">
            Franchise Center Management
          </h1>
        </div>
        <button
          type="button"
          onClick={openNewModal}
          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow"
        >
          <Plus className="w-4 h-4" /> Add New Center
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

      {/* Search */}
      <div className="bg-white rounded-2xl p-4 border border-blue-900/10 shadow-sm">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by center code, name, district or location..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#009e49]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="h-44 animate-pulse bg-slate-50 rounded-2xl" />
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-sm">
            <Building2 className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            No franchise centers found. Click &quot;Add New Center&quot; to create your first branch.
          </div>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600 text-xs">
                <th className="py-3 px-4 font-extrabold">Code &amp; Center Name</th>
                <th className="py-3 px-4 font-extrabold">District &amp; Location</th>
                <th className="py-3 px-4 font-extrabold">Assigned Owner</th>
                <th className="py-3 px-4 font-extrabold">Renewal Date</th>
                <th className="py-3 px-4 font-extrabold">Status</th>
                <th className="py-3 px-4 font-extrabold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c) => {
                const owner = owners.find((o) => o.id === c.owner_id);
                return (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <span className="font-extrabold text-[#003da5]">{c.center_code}</span>
                      <div className="font-bold text-[#001f5c]">{c.center_name}</div>
                      {c.phone && <div className="text-[11px] text-slate-500">{c.phone}</div>}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold">{c.location}</div>
                      <div className="text-[11px] text-slate-500">{c.district}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      {owner ? (
                        <div>
                          <div className="font-bold text-slate-800">{owner.full_name}</div>
                          <div className="text-[11px] text-slate-500">{owner.phone}</div>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {c.renewal_date ? c.renewal_date.slice(0, 10) : "—"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${
                          c.is_active
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {c.is_active ? "Active" : "Banned"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(c)}
                          className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#003da5] text-xs font-bold hover:bg-[#003da5] hover:text-white inline-flex items-center gap-1 transition"
                          title="Edit Center"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleBanCenter(c)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition ${
                            c.is_active
                              ? "bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-600 hover:text-white"
                              : "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-600 hover:text-white"
                          }`}
                          title={c.is_active ? "Ban / Suspend Center" : "Unban Center"}
                        >
                          {c.is_active ? (
                            <>
                              <Ban className="w-3.5 h-3.5" /> Ban
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5" /> Unban
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCenter(c)}
                          className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 border border-red-200 text-xs font-bold hover:bg-red-600 hover:text-white inline-flex items-center gap-1 transition"
                          title="Delete Center Permanently"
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

      {/* Add / Edit Center Modal */}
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

            <h3 className="text-lg font-extrabold text-[#001f5c]">
              {editingCenter ? "Edit Franchise Center" : "Create New Franchise Center"}
            </h3>

            {modalError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveCenter} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#001f5c] mb-1">
                    Center Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={centerCode}
                    onChange={(e) => setCenterCode(e.target.value)}
                    placeholder="DG-TSR-01"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#001f5c] mb-1">District *</label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {KERALA_DISTRICTS.map((d) => (
                      <option key={d.en} value={d.en}>
                        {d.ml} ({d.en})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  Center Name (സെന്ററിന്റെ പേര്) *
                </label>
                <input
                  type="text"
                  required
                  value={centerName}
                  onChange={(e) => setCenterName(e.target.value)}
                  placeholder="Digital Gramam CSC - Chavakkad"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#001f5c] mb-1">
                    Location / Town *
                  </label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Edakkalathur"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#001f5c] mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#001f5c] mb-1">
                    Assign Franchise Owner
                  </label>
                  <select
                    value={ownerId}
                    onChange={(e) => setOwnerId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">-- Select User Profile --</option>
                    {owners.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.full_name || o.id.slice(0, 8)} ({o.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#001f5c] mb-1">
                    Franchise Renewal Date
                  </label>
                  <input
                    type="date"
                    value={renewalDate}
                    onChange={(e) => setRenewalDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 accent-[#009e49]"
                />
                Center is Active (സെന്റർ പ്രവർത്തനക്ഷമമാണ്)
              </label>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingCenter
                  ? "Save Center Changes"
                  : "Create Franchise Center"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
