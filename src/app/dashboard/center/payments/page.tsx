"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Wallet,
  Receipt,
  Printer,
  CheckCircle2,
  AlertCircle,
  QrCode,
  RefreshCw,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import { HQ_INFO } from "@/lib/constants";
import type { PaymentRecord } from "@/types/saas";

export default function CenterPaymentsPage() {
  const { center, profile } = useSaaSAuth();
  const franchiseId = profile?.center_id || center?.id || "";

  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState<"upi" | "qr" | "razorpay" | "cash">("upi");
  const [officialFee, setOfficialFee] = useState("107");
  const [serviceCharge, setServiceCharge] = useState("93");
  const [utrNumber, setUtrNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [printPayment, setPrintPayment] = useState<PaymentRecord | null>(null);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }
    let q = supabase
      .from("payments")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (franchiseId) q = q.eq("franchise_id", franchiseId);
    const { data } = await q;
    setPayments((data as PaymentRecord[]) || []);
    setLoading(false);
  }, [franchiseId]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const totalAmount = (Number(officialFee) || 0) + (Number(serviceCharge) || 0);
  const upiUri = `upi://pay?pa=${encodeURIComponent(HQ_INFO.upiId)}&pn=${encodeURIComponent(
    "DIGITAL GRAMAM"
  )}&am=${totalAmount.toFixed(2)}&cu=INR`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
    upiUri
  )}`;

  async function handleCollect(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const idempotencyKey = `PAY-${franchiseId.slice(0, 8)}-${Date.now()}-${Math.floor(
        1000 + Math.random() * 9000
      )}`;
      const res = await fetch("/api/v1/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          franchiseId: franchiseId || undefined,
          paymentMethod: method,
          officialFeeAmount: Number(officialFee) || 0,
          serviceChargeAmount: Number(serviceCharge) || 0,
          gatewayChargeAmount: 0,
          idempotencyKey,
          utrNumber: utrNumber.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error?.message || "Payment creation failed.");
      }

      setMsg({
        type: "success",
        text: `✅ Payment ${json.data.payment.payment_ref} recorded (${json.data.payment.status}). Official Fee ₹${officialFee} separated from Service Charge ₹${serviceCharge}.`,
      });
      setUtrNumber("");
      setPrintPayment(json.data.payment);
      await loadPayments();
    } catch (err: unknown) {
      setMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Payment error",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <span className="text-xs font-extrabold text-[#009e49] uppercase">
            PAYMENT MANAGEMENT &amp; RECEIPTS • പേയ്മെന്റ് &amp; രസീതുകൾ
          </span>
          <h1 className="text-2xl font-extrabold text-[#001f5c]">
            Collect Payments, Official Fee Split &amp; Verified Receipts
          </h1>
        </div>
        <button
          type="button"
          onClick={loadPayments}
          className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold inline-flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {msg && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 print:hidden ${
            msg.type === "success"
              ? "bg-emerald-50 text-emerald-900 border border-emerald-300"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {msg.type === "success" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{msg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 print:hidden">
        {/* Collection Form */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm space-y-4">
          <h2 className="text-base font-extrabold text-[#001f5c] inline-flex items-center gap-2">
            <Wallet className="w-5 h-5 text-[#009e49]" /> New Payment Request / Collection
          </h2>

          <form onSubmit={handleCollect} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Official Govt/UTIITSL Fee (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={officialFee}
                  onChange={(e) => setOfficialFee(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
                />
                <span className="text-[10px] text-slate-400">Pass-through (Not Revenue)</span>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  DIGITAL GRAMAM Service Chg (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={serviceCharge}
                  onChange={(e) => setServiceCharge(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
                />
                <span className="text-[10px] text-emerald-700">Commissionable Base</span>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#001f5c]">Total Customer Payable</span>
              <span className="text-2xl font-extrabold text-[#009e49]">
                ₹{totalAmount.toFixed(2)}
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#001f5c] mb-1">Payment Method</label>
              <div className="grid grid-cols-4 gap-1.5">
                {(["upi", "qr", "razorpay", "cash"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={`py-2 rounded-xl text-xs font-extrabold uppercase transition ${
                      method === m
                        ? "bg-[#003da5] text-white"
                        : "bg-slate-100 text-slate-700 hover:bg-blue-50"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {(method === "upi" || method === "qr") && (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-4">
                <img
                  src={qrUrl}
                  alt="UPI QR"
                  className="w-24 h-24 rounded-xl bg-white p-1 border"
                />
                <div className="text-xs space-y-1">
                  <div className="font-extrabold text-[#001f5c] inline-flex items-center gap-1">
                    <QrCode className="w-3.5 h-3.5 text-[#003da5]" /> Scan Dynamic UPI QR
                  </div>
                  <div className="font-bold text-emerald-700">{HQ_INFO.upiId}</div>
                  <input
                    type="text"
                    value={utrNumber}
                    onChange={(e) => setUtrNumber(e.target.value)}
                    placeholder="Enter UTR / Transaction ID"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white mt-1"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm disabled:opacity-60"
            >
              {busy
                ? "Processing Payment..."
                : method === "cash"
                ? `Record Cash Collection & Issue Receipt (₹${totalAmount.toFixed(2)})`
                : `Create ${method.toUpperCase()} Payment Order (₹${totalAmount.toFixed(2)})`}
            </button>
          </form>
        </div>

        {/* Payments Ledger */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm overflow-x-auto">
          <h2 className="text-base font-extrabold text-[#001f5c] mb-3 inline-flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#003da5]" /> Recent Payments &amp; Receipts ({payments.length})
          </h2>
          {loading ? (
            <div className="h-44 animate-pulse bg-slate-50 rounded-2xl" />
          ) : payments.length === 0 ? (
            <p className="text-xs text-slate-500 py-10 text-center">
              No payments logged in <code>payments</code> table yet.
            </p>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b text-slate-600">
                  <th className="py-2.5 px-3 font-extrabold">Ref &amp; Method</th>
                  <th className="py-2.5 px-3 font-extrabold">Official Fee</th>
                  <th className="py-2.5 px-3 font-extrabold">Service Chg</th>
                  <th className="py-2.5 px-3 font-extrabold">Total</th>
                  <th className="py-2.5 px-3 font-extrabold">Status</th>
                  <th className="py-2.5 px-3 font-extrabold">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 px-3">
                      <div className="font-extrabold text-[#001f5c]">{p.payment_ref}</div>
                      <div className="text-[10px] uppercase text-slate-500">
                        {p.payment_method} {p.utr_number ? `• ${p.utr_number}` : ""}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-600">
                      ₹{Number(p.official_fee_amount).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-[#003da5]">
                      ₹{Number(p.service_charge_amount).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 font-extrabold text-emerald-700">
                      ₹{Number(p.customer_amount).toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          p.status === "Success"
                            ? "bg-emerald-100 text-emerald-800"
                            : p.status === "Failed"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => setPrintPayment(p)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-[#001f5c] font-bold inline-flex items-center gap-1"
                      >
                        <Printer className="w-3 h-3" /> Print
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Printable Official Fee vs Service Charge Receipt */}
      {printPayment && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 print:static print:bg-white print:p-0">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 border print:shadow-none print:border-0">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2.5">
                <img src="/assets/dg-logo.png" alt="Logo" className="w-10 h-10 object-contain" />
                <div>
                  <div className="font-extrabold text-sm text-[#001f5c]">DIGITAL GRAMAM PRIVATE LIMITED</div>
                  <div className="text-[11px] text-slate-500">
                    {center?.center_name || "Authorized Franchise Center"}
                  </div>
                </div>
              </div>
              <span className="text-xs font-extrabold text-[#009e49]">PAYMENT RECEIPT</span>
            </div>

            <div className="text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Ref:</span>
                <strong>{printPayment.payment_ref}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date &amp; Method:</span>
                <strong>
                  {new Date(printPayment.created_at).toLocaleString("en-IN")} ({printPayment.payment_method.toUpperCase()})
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status:</span>
                <strong className="text-emerald-700">{printPayment.status}</strong>
              </div>
            </div>

            <div className="border-y py-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span>Official Govt / UTIITSL Application Fee (Pass-Through)</span>
                <strong>₹{Number(printPayment.official_fee_amount).toFixed(2)}</strong>
              </div>
              <div className="flex justify-between">
                <span>DIGITAL GRAMAM Service Charge</span>
                <strong>₹{Number(printPayment.service_charge_amount).toFixed(2)}</strong>
              </div>
              <div className="flex justify-between text-base font-extrabold text-[#001f5c] pt-2 border-t">
                <span>Total Collected</span>
                <span>₹{Number(printPayment.customer_amount).toFixed(2)}</span>
              </div>
            </div>

            <div className="flex gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-xl bg-[#001f5c] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => setPrintPayment(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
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
