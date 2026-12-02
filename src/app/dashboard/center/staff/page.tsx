"use client";

import React, { useEffect, useState } from "react";
import { UserCog, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import { ROLE_META, normalizeRole } from "@/lib/saas/rbac";
import type { SaaSProfile } from "@/types/saas";

export default function CenterStaffPage() {
  const { profile, center } = useSaaSAuth();
  const [staff, setStaff] = useState<SaaSProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const centerId = profile?.center_id || center?.id || "";

  useEffect(() => {
    async function loadStaff() {
      setLoading(true);
      const supabase = createClient();
      if (!supabase || !centerId) {
        setLoading(false);
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("center_id", centerId)
        .order("full_name", { ascending: true });

      setStaff((data as SaaSProfile[]) || []);
      setLoading(false);
    }
    loadStaff();
  }, [centerId]);

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-extrabold text-[#009e49] uppercase">
          CENTER TEAM • സെന്റർ സ്റ്റാഫ് മാനേജ്മെന്റ്
        </span>
        <h1 className="text-2xl font-extrabold text-[#001f5c]">
          Center Staff Directory ({center?.center_name || "My Center"})
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          Center Staff (<code>center_staff</code>) only have access to Customer CRM &amp; Online
          Service Applications — financial reports and profit/loss are hidden from them automatically.
        </p>
      </div>

      <div className="bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm">
        {loading ? (
          <div className="h-36 animate-pulse bg-slate-50 rounded-2xl" />
        ) : staff.length === 0 ? (
          <div className="py-10 text-center text-slate-500 text-sm">
            <UserCog className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            No staff accounts linked to this center yet. Ask HQ Super Admin to assign new staff emails to your center code.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {staff.map((member) => {
              const norm = normalizeRole(member.role);
              const meta = norm ? ROLE_META[norm] : null;
              return (
                <div
                  key={member.id}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="font-extrabold text-[#001f5c]">
                      {member.full_name || "Staff Member"}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {member.phone || "No phone"}
                    </div>
                    <div className="mt-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
                          meta?.badgeClass || "bg-slate-100 text-slate-700"
                        }`}
                      >
                        <ShieldCheck className="w-3 h-3" />
                        {meta?.labelEn || member.role}
                      </span>
                    </div>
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
