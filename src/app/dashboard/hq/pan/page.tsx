"use client";

import React, { useEffect, useState } from "react";
import { CreditCard, ShieldCheck, Lock, Save, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { DEFAULT_PAN_FORMS } from "@/server/services/pan.service";
import type { PanFormSetting } from "@/types/saas";

export default function HQPanControlPage() {
  const [forms, setForms] = useState<PanFormSetting[]>(DEFAULT_PAN_FORMS);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      if (!supabase) return;
      const { data } = await supabase.from("pan_fee_settings").select("*").order("form_code");
      if (data && data.length > 0) setForms(data as PanFormSetting[]);
    }
    load();
  }, []);

  async function handleSaveForm(f: PanFormSetting) {
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase
      .from("pan_fee_settings")
      .update({
        official_fee_amount: Number(f.official_fee_amount),
        default_service_charge: Number(f.default_service_charge),
        is_active: f.is_active,
        updated_at: new Date().toISOString(),
      })
      .eq("id", f.id);
    if (!error) {
      setToast(`✅ Saved ${f.form_code} fee settings.`);
      setTimeout(() => setToast(null), 3500);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-extrabold text-[#009e49] uppercase">
          HEAD OFFICE PAN GOVERNANCE • UTIITSL CONFIGURATION
        </span>
        <h1 className="text-2xl font-extrabold text-[#001f5c]">
          HQ PAN Form Rules, Fees &amp; Integration Modes
        </h1>
      </div>

      {/* Integration Modes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-emerald-50 border-2 border-emerald-400 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase text-emerald-800">
              MODE 1: AUTHORIZED DISTRIBUTOR / PSA
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold">
              ACTIVE
            </span>
          </div>
          <p className="text-xs text-slate-700">
            Franchises record intake, checklist, explicit customer consent, and payments inside DIGITAL GRAMAM, submit via their authorized UTIITSL PSA portal, and record the official acknowledgement reference. Zero external passwords stored.
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-300 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase text-slate-700 inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" /> MODE 2: DIRECT UTIITSL API
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-extrabold">
              LOCKED / READY
            </span>
          </div>
          <p className="text-xs text-slate-600">
            Adapter interface prepared (`DirectUtiitslApiAdapter`). Remains strictly disabled until DIGITAL GRAMAM PRIVATE LIMITED receives written UTIITSL authorization, official API docs, and approved credentials.
          </p>
        </div>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      {/* Configurable Form Rules Table */}
      <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm overflow-x-auto space-y-3">
        <div className="flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-[#003da5]" />
          <h2 className="text-base font-extrabold text-[#001f5c]">
            Configurable PAN Form Rules (Form 93, 94, 95, 96, CR-01, CR-02)
          </h2>
        </div>

        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b text-slate-600">
              <th className="py-3 px-3 font-extrabold">Form Code &amp; Scope</th>
              <th className="py-3 px-3 font-extrabold">Required Docs</th>
              <th className="py-3 px-3 font-extrabold">Official Fee (₹)</th>
              <th className="py-3 px-3 font-extrabold">Service Charge (₹)</th>
              <th className="py-3 px-3 font-extrabold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {forms.map((f, idx) => (
              <tr key={f.form_code}>
                <td className="py-3 px-3">
                  <div className="font-extrabold text-[#001f5c]">{f.form_title_en}</div>
                  <div className="text-[11px] text-emerald-700 font-bold">{f.form_title_ml}</div>
                  <div className="text-[10px] text-slate-500">{f.applicant_scope}</div>
                </td>
                <td className="py-3 px-3 text-[11px] text-slate-600 max-w-xs">
                  {(f.required_documents || []).join(" • ")}
                </td>
                <td className="py-3 px-3">
                  <input
                    type="number"
                    value={f.official_fee_amount}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setForms((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, official_fee_amount: val } : item
                        )
                      );
                    }}
                    className="w-24 rounded-lg border border-slate-300 px-2 py-1 font-bold"
                  />
                </td>
                <td className="py-3 px-3">
                  <input
                    type="number"
                    value={f.default_service_charge}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setForms((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, default_service_charge: val } : item
                        )
                      );
                    }}
                    className="w-24 rounded-lg border border-slate-300 px-2 py-1 font-bold"
                  />
                </td>
                <td className="py-3 px-3">
                  <button
                    type="button"
                    onClick={() => handleSaveForm(f)}
                    className="px-3 py-1.5 rounded-lg bg-[#003da5] text-white font-extrabold inline-flex items-center gap-1"
                  >
                    <Save className="w-3.5 h-3.5" /> Save
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-2">
          <ShieldCheck className="w-4 h-4 text-[#009e49]" />
          <span>
            Form rules are database-driven (`pan_fee_settings`) so future government updates never require rebuilding the platform.
          </span>
        </div>
      </div>
    </div>
  );
}
