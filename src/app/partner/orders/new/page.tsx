"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Upload, Wallet, Send, CheckCircle2, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { B2B_SERVICE_PRICING } from "@/lib/constants";
import type { B2BServiceType, Branch } from "@/types/database";

export default function NewB2BOrderPage() {
  const [branch, setBranch] = useState<Branch | null>(null);
  const [serviceType, setServiceType] = useState<B2BServiceType>("School ID Card");
  const [quantity, setQuantity] = useState<number>(10);
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    async function loadBranch() {
      const supabase = createClient();
      if (!supabase) return;
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, branch_id")
        .eq("id", user.id)
        .single();

      let query = supabase.from("branches").select("*");
      if (profile?.branch_id) {
        query = query.eq("id", profile.branch_id);
      } else {
        query = query.eq("owner_id", user.id);
      }
      let { data } = await query.limit(1);
      if ((!data || data.length === 0) && profile?.role === "admin") {
        const res = await supabase.from("branches").select("*").limit(1);
        data = res.data;
      }
      if (data && data.length > 0) setBranch(data[0] as Branch);
    }
    loadBranch();
  }, []);

  const pricing = B2B_SERVICE_PRICING[serviceType];
  const totalAmount = quantity * pricing.unitPrice;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!branch) {
      setErrorMsg("No active branch found for your account.");
      return;
    }

    if (Number(branch.wallet_balance) < totalAmount) {
      setErrorMsg(
        `Insufficient wallet balance. Required: ₹${totalAmount}, Available: ₹${Number(
          branch.wallet_balance
        ).toFixed(2)}.`
      );
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    setSubmitting(true);
    try {
      let designUrl: string | null = null;
      if (file) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `${branch.branch_code}/${Date.now()}-${safeName}`;
        const { error: upErr } = await supabase.storage
          .from("b2b-designs")
          .upload(path, file, { upsert: false });
        if (upErr) throw upErr;

        const {
          data: { publicUrl },
        } = supabase.storage.from("b2b-designs").getPublicUrl(path);
        designUrl = publicUrl;
      }

      const { error: rpcErr } = await supabase.rpc("place_b2b_order", {
        p_branch_id: branch.id,
        p_service_type: serviceType,
        p_quantity: quantity,
        p_unit_price: pricing.unitPrice,
        p_design_file_url: designUrl,
        p_notes: notes.trim() || null,
      });

      if (rpcErr) throw rpcErr;

      setBranch((prev) =>
        prev
          ? { ...prev, wallet_balance: Number(prev.wallet_balance) - totalAmount }
          : prev
      );
      setSuccessMsg(
        `✅ B2B Order placed successfully! ₹${totalAmount} deducted from wallet and sent to Edakkalathur HQ Production Queue.`
      );
      setNotes("");
      setFile(null);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to submit order");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-3xl p-6 sm:p-8 border border-blue-900/10 shadow-md space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-xl font-extrabold text-[#001f5c]">
            New Wholesale B2B Print / Service Order
          </h2>
          <p className="text-xs text-slate-500">
            Upload School ID batches, Rubber Stamp designs, Bulk DTP files or request PAN Coupons
          </p>
        </div>
        {branch && (
          <div className="px-4 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2">
            <Wallet className="w-4 h-4 text-[#009e49]" />
            <span className="text-xs font-extrabold text-[#001f5c]">
              Wallet: ₹{Number(branch.wallet_balance).toFixed(2)}
            </span>
          </div>
        )}
      </div>

      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <div>{successMsg}</div>
            <Link href="/partner/orders" className="underline mt-1 inline-block">
              Go to Order Tracking →
            </Link>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="block text-xs font-bold text-[#001f5c] mb-1.5">
            Select B2B Service Type *
          </label>
          <select
            value={serviceType}
            onChange={(e) => {
              const next = e.target.value as B2BServiceType;
              setServiceType(next);
              setQuantity(B2B_SERVICE_PRICING[next].minQty);
            }}
            className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold bg-slate-50 focus:outline-none focus:border-[#009e49]"
          >
            {(Object.keys(B2B_SERVICE_PRICING) as B2BServiceType[]).map((key) => (
              <option key={key} value={key}>
                {key} — ₹{B2B_SERVICE_PRICING[key].unitPrice} ({B2B_SERVICE_PRICING[key].unitLabel})
              </option>
            ))}
          </select>
          <p className="text-xs text-emerald-700 font-semibold mt-1">{pricing.descriptionMl}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#001f5c] mb-1.5">Quantity *</label>
            <input
              type="number"
              min={1}
              required
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold"
            />
          </div>
          <div className="bg-blue-50 rounded-2xl p-3.5 border border-blue-200 flex flex-col justify-center">
            <span className="text-[11px] font-bold text-slate-600">Estimated Total Cost</span>
            <span className="text-2xl font-extrabold text-[#001f5c]">
              ₹{totalAmount.toFixed(2)}
            </span>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#001f5c] mb-1.5">
            Upload Print Design File (PDF / PNG / JPG / ZIP / Excel)
          </label>
          <label className="flex flex-col items-center justify-center gap-2 py-6 px-4 rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50/40 cursor-pointer hover:bg-blue-50 transition">
            <Upload className="w-6 h-6 text-[#003da5]" />
            <span className="text-xs font-bold text-[#001f5c]">
              {file ? `Selected: ${file.name}` : "Click to upload design file to Supabase Storage"}
            </span>
            <input
              type="file"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="hidden"
            />
          </label>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#001f5c] mb-1.5">
            Specifications / Delivery Notes (e.g., PSA User ID, Stamp text, Lanyard color)
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Enter stamp wording, PSA ID, courier preference, etc."
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:border-[#009e49]"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm shadow-lg hover:opacity-95 disabled:opacity-60 inline-flex items-center justify-center gap-2"
        >
          <Send className="w-4 h-4" />
          <span>
            {submitting
              ? "Uploading & Placing Order..."
              : `Pay ₹${totalAmount} from Wallet & Submit to HQ`}
          </span>
        </button>
      </form>
    </div>
  );
}
