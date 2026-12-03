"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Percent, Plus, Calculator, CheckCircle2, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { CommissionLedgerEntry, CommissionRule, SettlementModel } from "@/types/saas";

export default function HQCommissionsPage() {
  const [rules, setRules] = useState<CommissionRule[]>([]);
  const [ledger, setLedger] = useState<CommissionLedgerEntry[]>([]);
  const [ruleName, setRuleName] = useState("");
  const [ruleType, setRuleType] = useState<"fixed" | "percentage" | "hybrid">("percentage");
  const [franchiseVal, setFranchiseVal] = useState("60");
  const [hoVal, setHoVal] = useState("0");
  const [staffInc, setStaffInc] = useState("0");
  const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().slice(0, 10));
  const [isPromo, setIsPromo] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Interactive test preview (example only — never hardcoded into transactions)
  const [simCustomer, setSimCustomer] = useState("500");
  const [simOfficial, setSimOfficial] = useState("350");
  const [simModel, setSimModel] = useState<SettlementModel>("central_collection");
  const [simResult, setSimResult] = useState<{
    franchiseShare: number;
    hoShare: number;
    staffIncentive: number;
    serviceCharge: number;
  } | null>(null);

  const loadData = useCallback(async () => {
    const supabase = createClient();
    if (!supabase) return;
    const [rRes, lRes] = await Promise.all([
      supabase.from("pan_commission_rules").select("*").order("priority", { ascending: false }),
      supabase.from("pan_commission_ledger").select("*").order("created_at", { ascending: false }).limit(100),
    ]);
    setRules((rRes.data as CommissionRule[]) || []);
    setLedger((lRes.data as CommissionLedgerEntry[]) || []);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAddRule(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase.from("pan_commission_rules").insert([
      {
        rule_name: ruleName.trim(),
        rule_type: ruleType,
        franchise_value: Number(franchiseVal) || 0,
        ho_value: Number(hoVal) || 0,
        staff_incentive_value: Number(staffInc) || 0,
        is_promotional: isPromo,
        priority: isPromo ? 100 : 10,
        effective_from: effectiveFrom,
        is_active: true,
      },
    ]);
    if (error) {
      setMsg({ type: "error", text: error.message });
    } else {
      setMsg({ type: "success", text: `✅ Commission rule '${ruleName}' saved.` });
      setRuleName("");
      await loadData();
    }
  }

  async function runPreview() {
    const cust = Number(simCustomer) || 0;
    const off = Number(simOfficial) || 0;
    const svc = Math.max(0, cust - off);
    const res = await fetch("/api/v1/commissions/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerAmount: cust,
        officialFee: off,
        serviceCharge: svc,
        ruleType,
        franchiseValue: Number(franchiseVal) || 0,
        hoValue: Number(hoVal) || 0,
        staffIncentiveValue: Number(staffInc) || 0,
        settlementModel: simModel,
      }),
    });
    const json = await res.json();
    if (json.ok) {
      setSimResult(json.data.split);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-extrabold text-[#009e49] uppercase">
          HEAD OFFICE COMMISSION ENGINE • കമ്മീഷൻ മാനേജ്മെന്റ്
        </span>
        <h1 className="text-2xl font-extrabold text-[#001f5c]">
          Configurable Commission Rules &amp; Auditable Ledger
        </h1>
      </div>

      {msg && (
        <div
          className={`p-3 rounded-2xl text-xs font-bold flex items-center gap-2 ${
            msg.type === "success"
              ? "bg-emerald-50 text-emerald-900 border border-emerald-300"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {msg.type === "success" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{msg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Create Rule Form */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm space-y-4">
          <h2 className="text-base font-extrabold text-[#001f5c] inline-flex items-center gap-2">
            <Percent className="w-5 h-5 text-[#009e49]" /> Create Commission Rule
          </h2>
          <form onSubmit={handleAddRule} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-[#001f5c] mb-1">Rule Name *</label>
              <input
                type="text"
                required
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                placeholder="e.g., Standard PAN Franchise Share"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">Rule Type</label>
                <select
                  value={ruleType}
                  onChange={(e) => setRuleType(e.target.value as "fixed" | "percentage" | "hybrid")}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold bg-white"
                >
                  <option value="percentage">Percentage (% of Service Chg)</option>
                  <option value="fixed">Fixed Amount (₹)</option>
                  <option value="hybrid">Hybrid (Fixed + %)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  Franchise Value ({ruleType === "percentage" ? "%" : "₹"})
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={franchiseVal}
                  onChange={(e) => setFranchiseVal(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  Staff Incentive (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={staffInc}
                  onChange={(e) => setStaffInc(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">Effective From</label>
                <input
                  type="date"
                  value={effectiveFrom}
                  onChange={(e) => setEffectiveFrom(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={isPromo}
                onChange={(e) => setIsPromo(e.target.checked)}
              />
              <span>Promotional Priority Rule</span>
            </label>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Save Commission Rule
            </button>
          </form>

          {/* Test Preview Simulator */}
          <div className="pt-4 border-t space-y-2.5">
            <div className="text-xs font-extrabold text-[#001f5c] inline-flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-[#003da5]" /> Rule Test Simulator (Official Fee Excluded)
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                value={simCustomer}
                onChange={(e) => setSimCustomer(e.target.value)}
                placeholder="Customer ₹"
                className="rounded-lg border px-2 py-1.5 text-xs font-bold"
              />
              <input
                type="number"
                value={simOfficial}
                onChange={(e) => setSimOfficial(e.target.value)}
                placeholder="Official Fee ₹"
                className="rounded-lg border px-2 py-1.5 text-xs font-bold"
              />
              <select
                value={simModel}
                onChange={(e) => setSimModel(e.target.value as SettlementModel)}
                className="rounded-lg border px-2 py-1.5 text-[11px] font-bold bg-white"
              >
                <option value="central_collection">Central</option>
                <option value="franchise_collection">Franchise</option>
                <option value="automatic_split">Split</option>
              </select>
            </div>
            <button
              type="button"
              onClick={runPreview}
              className="w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold"
            >
              Test Commission Split
            </button>
            {simResult && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs space-y-1">
                <div>Commissionable Service Charge: <strong>₹{simResult.serviceCharge.toFixed(2)}</strong></div>
                <div>Franchise Share: <strong className="text-emerald-700">₹{simResult.franchiseShare.toFixed(2)}</strong></div>
                <div>DIGITAL GRAMAM HO Share: <strong className="text-[#003da5]">₹{simResult.hoShare.toFixed(2)}</strong></div>
                <div>Staff Incentive: <strong>₹{simResult.staffIncentive.toFixed(2)}</strong></div>
              </div>
            )}
          </div>
        </div>

        {/* Active Rules + Commission Ledger */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm overflow-x-auto">
            <h3 className="text-sm font-extrabold text-[#001f5c] mb-3">
              Configured Commission Rules ({rules.length})
            </h3>
            {rules.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No rules configured yet.</p>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b text-slate-600">
                    <th className="py-2 px-3">Rule</th>
                    <th className="py-2 px-3">Type</th>
                    <th className="py-2 px-3">Franchise</th>
                    <th className="py-2 px-3">Effective</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {rules.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2 px-3 font-bold text-[#001f5c]">
                        {r.rule_name}{" "}
                        {r.is_promotional && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px]">
                            PROMO
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 capitalize">{r.rule_type}</td>
                      <td className="py-2 px-3 font-extrabold text-emerald-700">
                        {r.rule_type === "percentage" ? `${r.franchise_value}%` : `₹${r.franchise_value}`}
                      </td>
                      <td className="py-2 px-3 text-slate-500">{r.effective_from}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm overflow-x-auto">
            <h3 className="text-sm font-extrabold text-[#001f5c] mb-3">
              Auditable Commission Ledger ({ledger.length} entries)
            </h3>
            {ledger.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Commission entries appear automatically after verified payments.
              </p>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b text-slate-600">
                    <th className="py-2 px-3">Kind</th>
                    <th className="py-2 px-3">Svc Chg</th>
                    <th className="py-2 px-3">Franchise Share</th>
                    <th className="py-2 px-3">HO Share</th>
                    <th className="py-2 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {ledger.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2 px-3 font-bold capitalize">{l.entry_kind}</td>
                      <td className="py-2 px-3">₹{Number(l.service_charge).toFixed(2)}</td>
                      <td className="py-2 px-3 font-extrabold text-emerald-700">
                        ₹{Number(l.franchise_share).toFixed(2)}
                      </td>
                      <td className="py-2 px-3 font-extrabold text-[#003da5]">
                        ₹{Number(l.ho_share).toFixed(2)}
                      </td>
                      <td className="py-2 px-3 capitalize font-bold">{l.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
