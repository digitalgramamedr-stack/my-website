"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Ticket,
  Monitor,
  Printer,
  Megaphone,
  Play,
  CheckCircle2,
  SkipForward,
  XCircle,
  Plus,
  RefreshCw,
} from "lucide-react";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import type { PanToken } from "@/types/saas";

export default function CenterTokensQueuePage() {
  const { center, profile } = useSaaSAuth();
  const franchiseId = profile?.center_id || center?.id || "";
  const centerCode = center?.center_code || "DG-HQ-001";

  const [tokens, setTokens] = useState<PanToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [customerName, setCustomerName] = useState("");
  const [customerMobile, setCustomerMobile] = useState("");
  const [serviceType, setServiceType] = useState("New PAN (Form 93)");
  const [counterCode, setCounterCode] = useState("C1");
  const [prefix, setPrefix] = useState<"P" | "S">("P");
  const [busy, setBusy] = useState(false);
  const [printToken, setPrintToken] = useState<PanToken | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const loadTokens = useCallback(async () => {
    setLoading(true);
    try {
      const qs = franchiseId ? `?franchiseId=${franchiseId}` : "";
      const res = await fetch(`/api/v1/pan/tokens${qs}`);
      const json = await res.json();
      if (json.ok) setTokens(json.data || []);
    } finally {
      setLoading(false);
    }
  }, [franchiseId]);

  useEffect(() => {
    loadTokens();
  }, [loadTokens]);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!customerName.trim()) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/v1/pan/tokens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          franchiseId: franchiseId || undefined,
          customerName: customerName.trim(),
          customerMobile: customerMobile.trim() || null,
          serviceType,
          counterCode,
          prefix,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error?.message || "Failed to generate token");
      }
      setCustomerName("");
      setCustomerMobile("");
      setPrintToken(json.data);
      setMsg(`✅ Token ${json.data.token_number} generated!`);
      await loadTokens();
    } catch (err: unknown) {
      setMsg(`❌ ${err instanceof Error ? err.message : "Error generating token"}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleAction(
    tokenId: string,
    action: "call" | "recall" | "skip" | "start" | "complete" | "cancel" | "no_show"
  ) {
    const res = await fetch(`/api/v1/pan/tokens?id=${tokenId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, counterCode }),
    });
    const json = await res.json();
    if (json.ok) {
      await loadTokens();
    } else {
      setMsg(`❌ ${json.error?.message || "Action failed"}`);
    }
  }

  const waitingTokens = tokens.filter((t) => t.status === "Waiting");
  const activeTokens = tokens.filter((t) => t.status === "Called" || t.status === "Processing");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <span className="text-xs font-extrabold text-[#009e49] uppercase">
            PAN TOKEN &amp; QUEUE MANAGEMENT • ടോക്കൺ ക്യൂ സിസ്റ്റം
          </span>
          <h1 className="text-2xl font-extrabold text-[#001f5c]">
            Daily Token Desk, Slip Printing &amp; Live TV Display
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadTokens}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <Link
            href={`/display/${encodeURIComponent(centerCode)}`}
            target="_blank"
            className="px-4 py-2 rounded-xl bg-[#001f5c] text-white text-xs font-extrabold inline-flex items-center gap-1.5 hover:bg-[#003da5]"
          >
            <Monitor className="w-4 h-4 text-emerald-400" /> Open Full-Screen TV Display
          </Link>
        </div>
      </div>

      {msg && (
        <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200 text-xs font-bold text-[#001f5c] print:hidden">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 print:hidden">
        {/* Generate New Token Form */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm space-y-4">
          <h2 className="text-base font-extrabold text-[#001f5c] inline-flex items-center gap-2">
            <Ticket className="w-5 h-5 text-[#009e49]" /> Issue Daily Token
          </h2>
          <form onSubmit={handleGenerate} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-[#001f5c] mb-1">Customer Name *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Walk-in Customer Name"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#001f5c] mb-1">Mobile Number</label>
              <input
                type="tel"
                value={customerMobile}
                onChange={(e) => setCustomerMobile(e.target.value)}
                placeholder="10-digit mobile"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#001f5c] mb-1">Service Type *</label>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold bg-white"
              >
                <option value="New PAN (Form 93)">New PAN (Form 93)</option>
                <option value="PAN Correction (CR-01)">PAN Correction (CR-01)</option>
                <option value="PAN Reprint / e-PAN">PAN Reprint / e-PAN</option>
                <option value="e-District Certificate">e-District Certificate</option>
                <option value="K-SMART / Revenue">K-SMART / Revenue</option>
                <option value="Utility Bill / Print">Utility Bill / Print</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">Sequence</label>
                <select
                  value={prefix}
                  onChange={(e) => setPrefix(e.target.value as "P" | "S")}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold bg-white"
                >
                  <option value="P">PAN (P-001)</option>
                  <option value="S">Service (S-001)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">Counter</label>
                <select
                  value={counterCode}
                  onChange={(e) => setCounterCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold bg-white"
                >
                  <option value="C1">Counter 1 (C1)</option>
                  <option value="C2">Counter 2 (C2)</option>
                  <option value="C3">Counter 3 (C3)</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{busy ? "Generating..." : "Generate Token & Print Slip"}</span>
            </button>
          </form>

          {waitingTokens.length > 0 && (
            <button
              type="button"
              onClick={() => handleAction(waitingTokens[0].id, "call")}
              className="w-full py-3 rounded-xl bg-amber-400 text-[#001f5c] font-extrabold text-sm hover:bg-amber-300 inline-flex items-center justify-center gap-2 shadow"
            >
              <Megaphone className="w-4 h-4" /> Call Next Token ({waitingTokens[0].token_number})
            </button>
          )}
        </div>

        {/* Active & Today Queue */}
        <div className="lg:col-span-8 space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-blue-900/10">
              <div className="text-[11px] font-bold text-slate-500">Today&apos;s Tokens</div>
              <div className="text-2xl font-extrabold text-[#001f5c]">{tokens.length}</div>
            </div>
            <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200">
              <div className="text-[11px] font-bold text-amber-800">Waiting Queue</div>
              <div className="text-2xl font-extrabold text-amber-900">{waitingTokens.length}</div>
            </div>
            <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-200">
              <div className="text-[11px] font-bold text-emerald-800">Now Serving</div>
              <div className="text-2xl font-extrabold text-emerald-900">
                {activeTokens.map((t) => t.token_number).join(", ") || "—"}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm overflow-x-auto">
            <h3 className="text-sm font-extrabold text-[#001f5c] mb-3">
              Today&apos;s Token Queue ({tokens.length})
            </h3>
            {loading ? (
              <div className="h-36 animate-pulse bg-slate-50 rounded-2xl" />
            ) : tokens.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">
                No tokens issued today. Generate the first token on the left.
              </p>
            ) : (
              <div className="space-y-2.5">
                {tokens.map((tk) => (
                  <div
                    key={tk.id}
                    className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="px-3 py-2 rounded-xl bg-[#001f5c] text-white font-extrabold text-base">
                        {tk.token_number}
                      </div>
                      <div>
                        <div className="font-extrabold text-sm text-[#001f5c]">
                          {tk.customer_name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {tk.pan_service_type} • Counter <strong>{tk.counter_code}</strong> •{" "}
                          <span className="font-extrabold text-[#003da5]">{tk.status}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(tk.status === "Waiting" || tk.status === "Skipped") && (
                        <button
                          type="button"
                          onClick={() => handleAction(tk.id, "call")}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-400 text-[#001f5c] text-[11px] font-extrabold inline-flex items-center gap-1"
                        >
                          <Megaphone className="w-3 h-3" /> Call
                        </button>
                      )}
                      {tk.status === "Called" && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAction(tk.id, "recall")}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-100 text-amber-900 text-[11px] font-extrabold"
                          >
                            Recall
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAction(tk.id, "start")}
                            className="px-2.5 py-1.5 rounded-lg bg-[#003da5] text-white text-[11px] font-extrabold inline-flex items-center gap-1"
                          >
                            <Play className="w-3 h-3" /> Start
                          </button>
                        </>
                      )}
                      {(tk.status === "Processing" || tk.status === "Called") && (
                        <button
                          type="button"
                          onClick={() => handleAction(tk.id, "complete")}
                          className="px-2.5 py-1.5 rounded-lg bg-[#009e49] text-white text-[11px] font-extrabold inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Complete
                        </button>
                      )}
                      {(tk.status === "Waiting" || tk.status === "Called") && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAction(tk.id, "skip")}
                            className="px-2 py-1.5 rounded-lg bg-slate-200 text-slate-700 text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            <SkipForward className="w-3 h-3" /> Skip
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAction(tk.id, "no_show")}
                            className="px-2 py-1.5 rounded-lg bg-orange-100 text-orange-800 text-[11px] font-bold"
                          >
                            No Show
                          </button>
                        </>
                      )}
                      {tk.status !== "Completed" && tk.status !== "Cancelled" && (
                        <button
                          type="button"
                          onClick={() => handleAction(tk.id, "cancel")}
                          className="px-2 py-1.5 rounded-lg bg-red-50 text-red-700 text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <XCircle className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setPrintToken(tk)}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 text-[11px] font-extrabold inline-flex items-center gap-1"
                      >
                        <Printer className="w-3 h-3" /> Slip
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Printable Token Slip Modal */}
      {printToken && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 print:static print:bg-white print:p-0">
          <div className="bg-white rounded-3xl max-w-xs w-full p-6 text-center space-y-3 shadow-2xl border-2 border-dashed border-slate-300 print:shadow-none print:border-0">
            <img
              src="/assets/dg-logo.png"
              alt="DIGITAL GRAMAM"
              className="w-12 h-12 mx-auto object-contain"
            />
            <div>
              <div className="text-xs font-extrabold text-[#001f5c]">DIGITAL GRAMAM CSC</div>
              <div className="text-[11px] font-bold text-slate-500">
                {center?.center_name || "Authorized Franchise Center"}
              </div>
            </div>
            <div className="py-3 border-y border-dashed border-slate-300">
              <div className="text-[10px] font-bold uppercase text-slate-500">TOKEN NUMBER</div>
              <div className="text-5xl font-extrabold text-[#003da5] tracking-wider">
                {printToken.token_number}
              </div>
              <div className="text-xs font-extrabold text-[#009e49] mt-1">
                Counter: {printToken.counter_code}
              </div>
            </div>
            <div className="text-xs text-slate-700 space-y-1">
              <div>
                <strong>Customer:</strong> {printToken.customer_name}
              </div>
              <div>
                <strong>Service:</strong> {printToken.pan_service_type}
              </div>
              <div className="text-[11px] text-slate-500">
                {new Date(printToken.created_at).toLocaleString("en-IN")}
              </div>
              <div className="text-[11px] text-amber-800 font-bold">
                Est. Wait: ~{Math.max(5, waitingTokens.length * 6)} mins
              </div>
            </div>
            <div className="flex gap-2 pt-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2 rounded-xl bg-[#001f5c] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1"
              >
                <Printer className="w-3.5 h-3.5" /> Print Slip
              </button>
              <button
                type="button"
                onClick={() => setPrintToken(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
