"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileCheck2,
  CreditCard,
  Receipt,
  LifeBuoy,
  LogOut,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { PanApplication, PaymentRecord, ServiceApplication } from "@/types/saas";

export default function CustomerPortalPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [serviceApps, setServiceApps] = useState<ServiceApplication[]>([]);
  const [panApps, setPanApps] = useState<PanApplication[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketMsg, setTicketMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPortal() {
      const supabase = createClient();
      if (!supabase) {
        setLoading(false);
        return;
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/customer-login");
        return;
      }
      setEmail(user.email || "");

      const { data: cust } = await supabase
        .from("customers")
        .select("id")
        .eq("auth_user_id", user.id)
        .maybeSingle();

      if (cust?.id) {
        const [sRes, pRes, payRes] = await Promise.all([
          supabase
            .from("service_applications")
            .select("*")
            .eq("customer_id", cust.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("pan_applications")
            .select("*")
            .eq("customer_id", cust.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("payments")
            .select("*")
            .eq("customer_id", cust.id)
            .order("created_at", { ascending: false }),
        ]);
        setServiceApps((sRes.data as ServiceApplication[]) || []);
        setPanApps((pRes.data as PanApplication[]) || []);
        setPayments((payRes.data as PaymentRecord[]) || []);
      }
      setLoading(false);
    }
    loadPortal();
  }, [router]);

  async function handleSupport(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase || !ticketSubject.trim()) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { error } = await supabase.from("support_tickets").insert([
      {
        ticket_no: `CTK-${Date.now().toString().slice(-6)}`,
        raised_by_user_id: user?.id || null,
        ticket_source: "customer",
        subject: ticketSubject.trim(),
        category: "Customer Inquiry",
        priority: "medium",
        status: "Open",
      },
    ]);
    if (!error) {
      setTicketMsg("✅ Your support request has been submitted to DIGITAL GRAMAM Helpdesk.");
      setTicketSubject("");
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    router.push("/customer-login");
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div className="bg-gradient-to-r from-[#001f5c] via-[#003da5] to-[#009e49] text-white rounded-3xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold uppercase text-emerald-300 inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> SECURE CUSTOMER PORTAL • കസ്റ്റമർ പോർട്ടൽ
          </span>
          <h1 className="text-2xl font-extrabold mt-0.5">Welcome to DIGITAL GRAMAM Portal</h1>
          <p className="text-xs text-blue-100 mt-0.5">{email}</p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-extrabold inline-flex items-center gap-1.5"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>

      {loading ? (
        <div className="h-44 bg-white rounded-3xl animate-pulse border" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* PAN Applications */}
          <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm space-y-3">
            <h2 className="text-sm font-extrabold text-[#001f5c] inline-flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#003da5]" /> My PAN Applications ({panApps.length})
            </h2>
            {panApps.length === 0 ? (
              <p className="text-xs text-slate-500">No PAN applications linked to your account.</p>
            ) : (
              panApps.map((p) => (
                <div key={p.id} className="p-3 rounded-xl bg-slate-50 border text-xs space-y-1">
                  <div className="font-extrabold text-[#003da5]">
                    {p.pan_app_no} ({p.form_code})
                  </div>
                  <div>Status: <strong>{p.status}</strong></div>
                  <div className="text-[11px] text-slate-500">
                    Ack: {p.official_ack_no || "Pending"}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Digital Service Applications */}
          <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm space-y-3">
            <h2 className="text-sm font-extrabold text-[#001f5c] inline-flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-[#009e49]" /> My Service Applications ({serviceApps.length})
            </h2>
            {serviceApps.length === 0 ? (
              <p className="text-xs text-slate-500">No service applications linked yet.</p>
            ) : (
              serviceApps.map((s) => (
                <div key={s.id} className="p-3 rounded-xl bg-slate-50 border text-xs space-y-1">
                  <div className="font-extrabold text-[#001f5c]">{s.service_name}</div>
                  <div>Status: <strong className="text-[#009e49]">{s.status}</strong></div>
                  <div className="text-[11px] text-slate-500">Ack: {s.govt_ack_no || "—"}</div>
                </div>
              ))
            )}
          </div>

          {/* Payment Receipts & Support */}
          <div className="space-y-4">
            <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm space-y-3">
              <h2 className="text-sm font-extrabold text-[#001f5c] inline-flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#003da5]" /> My Payment Receipts ({payments.length})
              </h2>
              {payments.length === 0 ? (
                <p className="text-xs text-slate-500">No payment receipts yet.</p>
              ) : (
                payments.map((pay) => (
                  <div key={pay.id} className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs flex justify-between">
                    <div>
                      <div className="font-extrabold text-[#001f5c]">{pay.payment_ref}</div>
                      <div className="text-[10px] text-slate-500">{pay.status}</div>
                    </div>
                    <strong className="text-emerald-700">₹{Number(pay.customer_amount).toFixed(2)}</strong>
                  </div>
                ))
              )}
            </div>

            <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm space-y-3">
              <h2 className="text-sm font-extrabold text-[#001f5c] inline-flex items-center gap-2">
                <LifeBuoy className="w-4 h-4 text-[#009e49]" /> Need Help? Submit Support Ticket
              </h2>
              {ticketMsg && (
                <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-900 text-xs font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> {ticketMsg}
                </div>
              )}
              <form onSubmit={handleSupport} className="space-y-2">
                <input
                  type="text"
                  required
                  value={ticketSubject}
                  onChange={(e) => setTicketSubject(e.target.value)}
                  placeholder="Describe your application query..."
                  className="w-full rounded-xl border px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="w-full py-2 rounded-xl bg-[#003da5] text-white text-xs font-extrabold"
                >
                  Submit Support Request
                </button>
              </form>
              <Link href="/branches" className="block text-center text-[11px] font-bold text-[#003da5] hover:underline">
                Find Nearest DIGITAL GRAMAM Center →
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
