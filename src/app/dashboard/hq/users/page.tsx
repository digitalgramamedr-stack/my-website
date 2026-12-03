"use client";

import React, { useCallback, useEffect, useState } from "react";
import { UserCog, CheckCircle2, AlertCircle, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { SAAS_ROLES, ROLE_META } from "@/lib/saas/rbac";
import { logAuditAction } from "@/lib/saas/audit";
import type { CanonicalRole, Center, SaaSProfile } from "@/types/saas";

export default function HQUsersRoleManagementPage() {
  const [users, setUsers] = useState<SaaSProfile[]>([]);
  const [centers, setCenters] = useState<Center[]>([]);
  const [edits, setEdits] = useState<Record<string, { role: string; center_id: string }>>({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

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

    const [profRes, centerRes] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("centers").select("*").order("center_code", { ascending: true }),
    ]);

    const loadedUsers = (profRes.data as SaaSProfile[]) || [];
    setUsers(loadedUsers);
    setCenters((centerRes.data as Center[]) || []);

    const map: Record<string, { role: string; center_id: string }> = {};
    loadedUsers.forEach((u) => {
      map[u.id] = { role: u.role || "center_staff", center_id: u.center_id || "" };
    });
    setEdits(map);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSaveUser(u: SaaSProfile) {
    const supabase = createClient();
    if (!supabase) return;
    const edit = edits[u.id];
    if (!edit) return;

    const { error } = await supabase
      .from("profiles")
      .update({
        role: edit.role,
        center_id: edit.center_id || null,
      })
      .eq("id", u.id);

    if (error) {
      showToast("error", error.message);
    } else {
      await logAuditAction(supabase, {
        action: "UPDATE_USER_ROLE",
        entity_type: "profiles",
        entity_id: u.id,
        center_id: edit.center_id || null,
        details: {
          user_name: u.full_name,
          old_role: u.role,
          new_role: edit.role,
          center_id: edit.center_id || null,
        },
      });
      showToast("success", `✅ Updated role for ${u.full_name || u.id.slice(0, 8)} to ${edit.role}`);
      await loadData();
    }
  }

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      (u.full_name || "").toLowerCase().includes(q) ||
      (u.phone || "").toLowerCase().includes(q) ||
      (u.role || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-extrabold text-[#009e49] uppercase">
          RBAC SECURITY • സ്റ്റാഫ് &amp; റോൾ മാനേജ്മെന്റ്
        </span>
        <h1 className="text-2xl font-extrabold text-[#001f5c]">
          Staff &amp; User Role Management (Super Admin)
        </h1>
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

      <div className="bg-white rounded-2xl p-4 border border-blue-900/10 shadow-sm">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone or role..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#009e49]"
          />
        </div>
      </div>

      <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="h-44 animate-pulse bg-slate-50 rounded-2xl" />
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-sm">
            <UserCog className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            No user profiles found.
          </div>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600 text-xs">
                <th className="py-3 px-4 font-extrabold">User</th>
                <th className="py-3 px-4 font-extrabold">Assign Role</th>
                <th className="py-3 px-4 font-extrabold">Assigned Center</th>
                <th className="py-3 px-4 font-extrabold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((u) => {
                const edit = edits[u.id] || { role: u.role, center_id: u.center_id || "" };
                return (
                  <tr key={u.id}>
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-[#001f5c]">
                        {u.full_name || "Unnamed User"}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {u.phone || "No phone"} • ID: {u.id.slice(0, 8)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={edit.role}
                        onChange={(e) =>
                          setEdits((prev) => ({
                            ...prev,
                            [u.id]: { ...edit, role: e.target.value },
                          }))
                        }
                        className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold bg-white"
                      >
                        {SAAS_ROLES.map((r: CanonicalRole) => (
                          <option key={r} value={r}>
                            {ROLE_META[r].labelEn} ({r})
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={edit.center_id}
                        onChange={(e) =>
                          setEdits((prev) => ({
                            ...prev,
                            [u.id]: { ...edit, center_id: e.target.value },
                          }))
                        }
                        className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold bg-white"
                      >
                        <option value="">All / HQ (No specific center)</option>
                        {centers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.center_code} — {c.center_name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleSaveUser(u)}
                        className="px-4 py-1.5 rounded-xl bg-[#009e49] text-white text-xs font-extrabold hover:bg-emerald-700"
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
    </div>
  );
}
