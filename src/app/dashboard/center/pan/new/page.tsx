"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  FileCheck2,
  Ticket,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import { DEFAULT_PAN_FORMS } from "@/server/services/pan.service";
import type { Customer, PanFormCode, PanFormSetting, PanServiceType } from "@/types/saas";

export default function NewPanApplicationPage() {
  const router = useRouter();
  const { profile, center } = useSaaSAuth();
  const franchiseId = profile?.center_id || center?.id || "";

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [forms, setForms] = useState<PanFormSetting[]>(DEFAULT_PAN_FORMS);
  const [customerId, setCustomerId] = useState("");
  const [formCode, setFormCode] = useState<PanFormCode>("FORM_93");
  const [serviceType, setServiceType] = useState<PanServiceType>("new_pan");
  const [applicantName, setApplicantName] = useState("");
  const [applicantMobile, setApplicantMobile] = useState("");
  const [existingPan, setExistingPan] = useState("");
  const [officialFee, setOfficialFee] = useState("107");
  const [serviceCharge, setServiceCharge] = useState("93");
  const [checklist, setChecklist] = useState<Record<string, boolean>>({});
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [generateToken, setGenerateToken] = useState(true);
  const [counterCode, setCounterCode] = useState("C1");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<{
    panAppNo: string;
    tokenNo?: string | null;
  } | null>(null);

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      if (!supabase) return;

      const [custRes, formRes] = await Promise.all([
        franchiseId
          ? supabase
              .from("customers")
              .select("*")
              .eq("center_id", franchiseId)
              .order("full_name", { ascending: true })
          : supabase.from("customers").select("*").order("full_name", { ascending: true }).limit(100),
        supabase.from("pan_fee_settings").select("*").eq("is_active", true),
      ]);

      setCustomers((custRes.data as Customer[]) || []);
      if (formRes.data && formRes.data.length > 0) {
        setForms(formRes.data as PanFormSetting[]);
      }
    }
    load();
  }, [franchiseId]);

  const activeForm = forms.find((f) => f.form_code === formCode) || forms[0];

  function handleSelectForm(code: PanFormCode) {
    setFormCode(code);
    const f = forms.find((item) => item.form_code === code);
    if (f) {
      setServiceType(f.service_type);
      setOfficialFee(String(f.official_fee_amount));
      setServiceCharge(String(f.default_service_charge));
      setChecklist({});
    }
  }

  function handleSelectCustomer(id: string) {
    setCustomerId(id);
    const c = customers.find((item) => item.id === id);
    if (c) {
      setApplicantName(c.full_name);
      setApplicantMobile(c.phone);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!customerId) {
      setErrorMsg("Please select a registered customer from CRM.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/v1/pan/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          franchiseId: franchiseId || undefined,
          customerId,
          serviceType,
          formCode,
          applicantName: applicantName.trim(),
          applicantMobile: applicantMobile.trim(),
          existingPan: existingPan.trim() || null,
          consentAccepted,
          documentChecklistState: checklist,
          officialFee: Number(officialFee) || 0,
          serviceCharge: Number(serviceCharge) || 0,
          generateToken,
          counterCode,
          notes: notes.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error?.message || "Failed to create PAN application.");
      }

      setCreatedResult({
        panAppNo: json.data.application.pan_app_no,
        tokenNo: json.data.token?.token_number || null,
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save PAN application.");
    } finally {
      setSaving(false);
    }
  }

  const totalAmount = (Number(officialFee) || 0) + (Number(serviceCharge) || 0);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/dashboard/center/pan"
            className="text-xs font-extrabold text-[#003da5] inline-flex items-center gap-1 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to UTI PAN Desk
          </Link>
          <h1 className="text-2xl font-extrabold text-[#001f5c] mt-1">
            New UTI PAN Application (Forms 93–96 / CR-01 / CR-02)
          </h1>
        </div>
      </div>

      {createdResult ? (
        <div className="bg-white rounded-3xl p-8 border-2 border-emerald-400 shadow-lg text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-[#009e49] mx-auto" />
          <h2 className="text-xl font-extrabold text-[#001f5c]">
            PAN Application Registered: {createdResult.panAppNo}
          </h2>
          {createdResult.tokenNo && (
            <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-amber-100 border border-amber-300 text-amber-950 font-extrabold text-lg">
              <Ticket className="w-5 h-5" /> Daily Token Issued: {createdResult.tokenNo}
            </div>
          )}
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Proceed to collect verified customer payment, submit on the official UTIITSL PSA portal,
            and record the official UTIITSL Acknowledgement Number.
          </p>
          <div className="flex flex-wrap gap-2 justify-center pt-2">
            <Link
              href="/dashboard/center/payments"
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white text-xs font-extrabold"
            >
              Collect Payment &amp; Print Receipt →
            </Link>
            <Link
              href="/dashboard/center/tokens"
              className="px-4 py-2.5 rounded-xl bg-amber-400 text-[#001f5c] text-xs font-extrabold"
            >
              Open Token Queue &amp; Slip Print
            </Link>
            <button
              type="button"
              onClick={() => router.push("/dashboard/center/pan")}
              className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold"
            >
              Go to PAN Dashboard
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm space-y-5"
        >
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Step 1: Select Customer */}
          <div>
            <label className="block text-xs font-extrabold text-[#001f5c] mb-1">
              1. Select Registered Customer (CRM) *
            </label>
            <select
              required
              value={customerId}
              onChange={(e) => handleSelectCustomer(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold bg-white"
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
                No customers in CRM yet.{" "}
                <Link href="/dashboard/center/customers" className="underline font-bold">
                  Add customer first →
                </Link>
              </p>
            )}
          </div>

          {/* Step 2 & 3: Select Configurable PAN Form */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-extrabold text-[#001f5c] mb-1">
                2. Applicable PAN Form (Configurable Rules) *
              </label>
              <select
                value={formCode}
                onChange={(e) => handleSelectForm(e.target.value as PanFormCode)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-bold bg-white"
              >
                {forms.map((f) => (
                  <option key={f.form_code} value={f.form_code}>
                    {f.form_title_en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-extrabold text-[#001f5c] mb-1">
                3. PAN Service Type *
              </label>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value as PanServiceType)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-bold bg-white"
              >
                <option value="new_pan">New PAN Application</option>
                <option value="correction">PAN Correction / Change</option>
                <option value="reprint">PAN Card Reprint</option>
                <option value="epan_assist">e-PAN Assistance</option>
              </select>
            </div>
          </div>

          {/* Step 4: Applicant Minimal Details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#001f5c] mb-1">
                Applicant Full Name *
              </label>
              <input
                type="text"
                required
                value={applicantName}
                onChange={(e) => setApplicantName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#001f5c] mb-1">Mobile *</label>
              <input
                type="tel"
                required
                value={applicantMobile}
                onChange={(e) => setApplicantMobile(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#001f5c] mb-1">
                Existing PAN (for CR-01/CR-02, auto-masked)
              </label>
              <input
                type="text"
                value={existingPan}
                onChange={(e) => setExistingPan(e.target.value.toUpperCase())}
                placeholder="ABCDE1234F"
                maxLength={10}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono uppercase"
              />
            </div>
          </div>

          {/* Step 5: Dynamic Required Document Checklist */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#001f5c]">
              <FileCheck2 className="w-4 h-4 text-[#009e49]" />
              <span>
                5. Required Document Checklist — {activeForm.form_title_ml}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {activeForm.required_documents.map((doc) => (
                <label
                  key={doc}
                  className="flex items-start gap-2 text-xs font-semibold text-slate-700 bg-white p-2.5 rounded-xl border border-slate-200 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(checklist[doc])}
                    onChange={(e) =>
                      setChecklist((prev) => ({ ...prev, [doc]: e.target.checked }))
                    }
                    className="mt-0.5 rounded text-[#009e49]"
                  />
                  <span>{doc}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Step 6: Transparent Financial Separation */}
          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-4 space-y-3">
            <div className="text-xs font-extrabold text-[#001f5c]">
              6. Separate Financial Breakdown (Official Pass-Through Fee vs. Service Charge)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Official UTIITSL Fee (₹ — Not Revenue)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={officialFee}
                  onChange={(e) => setOfficialFee(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold bg-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  DIGITAL GRAMAM Service Charge (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={serviceCharge}
                  onChange={(e) => setServiceCharge(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold bg-white"
                />
              </div>
              <div className="bg-white rounded-xl p-2.5 border border-emerald-300 flex flex-col justify-center">
                <span className="text-[10px] font-bold text-slate-500">Customer Total Payable</span>
                <span className="text-xl font-extrabold text-[#009e49]">
                  ₹{totalAmount.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Step 7 & 8: Customer Consent + Token Option */}
          <div className="space-y-3">
            <label className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-blue-50 border border-blue-200 text-xs font-bold text-[#001f5c] cursor-pointer">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-0.5 rounded text-[#003da5]"
              />
              <span>
                <ShieldCheck className="w-4 h-4 inline text-[#003da5] mr-1" />
                7. Explicit Customer Consent Confirmed: Customer authorized DIGITAL GRAMAM CSC to
                collect minimal required details for official UTIITSL PAN application processing.
              </span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-amber-50 border border-amber-200">
              <label className="flex items-center gap-2 text-xs font-extrabold text-amber-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={generateToken}
                  onChange={(e) => setGenerateToken(e.target.checked)}
                />
                <span>8. Auto-Generate Daily Franchise PAN Token (P-001...)</span>
              </label>
              {generateToken && (
                <div className="flex items-center gap-2 text-xs font-bold">
                  <span>Counter:</span>
                  <select
                    value={counterCode}
                    onChange={(e) => setCounterCode(e.target.value)}
                    className="rounded-lg border border-amber-300 px-2.5 py-1 bg-white font-extrabold"
                  >
                    <option value="C1">Counter 1 (C1)</option>
                    <option value="C2">Counter 2 (C2)</option>
                    <option value="C3">Counter 3 (C3)</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#001f5c] mb-1">Remarks / Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional instructions..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm shadow-md disabled:opacity-60"
          >
            {saving
              ? "Registering PAN Application & Token..."
              : `Register ${formCode} Application (₹${totalAmount.toFixed(2)})`}
          </button>
        </form>
      )}
    </div>
  );
}
