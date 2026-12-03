"use client";

import React, { useCallback, useEffect, useState } from "react";
import { LifeBuoy, Plus, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import type { SupportTicket } from "@/types/saas";

export default function SupportTicketsPage() {
  const { center, profile, userId } = useSaaSAuth();
  const franchiseId = profile?.center_id || center?.id || null;

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("PAN / Service Support");
  const [priority, setPriority] = useState<"low" | "medium" | "high" | "urgent">("medium");
  const [toast, setToast] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    const supabase = createClient();
    if (!supabase) return;
    const { data } = await supabase
      .from("support_tickets")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    setTickets((data as SupportTicket[]) || []);
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    const ticketNo = `TKT-${Date.now().toString().slice(-6)}`;
    const { error } = await supabase.from("support_tickets").insert([
      {
        franchise_id: franchiseId,
        ticket_no: ticketNo,
        raised_by_user_id: userId,
        ticket_source: "franchise",
        subject: subject.trim(),
        category,
        priority,
        status: "Open",
      },
    ]);
    if (!error) {
      setToast(`✅ Support ticket ${ticketNo} opened.`);
      setSubject("");
      await loadTickets();
    }
  }

  async function updateStatus(id: string, status: SupportTicket["status"]) {
    const supabase = createClient();
    if (!supabase) return;
    await supabase
      .from("support_tickets")
      .update({
        status,
        resolved_at: status === "Resolved" ? new Date().toISOString() : null,
      })
      .eq("id", id);
    await loadTickets();
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-extrabold text-[#009e49] uppercase">
          SUPPORT &amp; COMPLAINT MANAGEMENT • സപ്പോർട്ട് ടിക്കറ്റുകൾ
        </span>
        <h1 className="text-2xl font-extrabold text-[#001f5c]">
          Support Ticket Desk (Customer &amp; Franchise Helpdesk)
        </h1>
      </div>

      {toast && (
        <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm space-y-3">
          <h2 className="text-base font-extrabold text-[#001f5c] inline-flex items-center gap-2">
            <Plus className="w-5 h-5 text-[#009e49]" /> Raise New Support Ticket
          </h2>
          <form onSubmit={handleCreate} className="space-y-3">
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Issue Subject / Complaint Summary"
              className="w-full rounded-xl border px-3 py-2 text-sm"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border px-3 py-2 text-sm bg-white font-semibold"
            >
              <option>PAN / Service Support</option>
              <option>Payment / Settlement</option>
              <option>Wallet / Technical</option>
              <option>Customer Complaint</option>
            </select>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as SupportTicket["priority"])}
              className="w-full rounded-xl border px-3 py-2 text-sm bg-white font-bold"
            >
              <option value="low">Low Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="high">High Priority</option>
              <option value="urgent">Urgent</option>
            </select>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm"
            >
              Submit Support Ticket
            </button>
          </form>
        </div>

        <div className="lg:col-span-8 bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm overflow-x-auto">
          <h2 className="text-base font-extrabold text-[#001f5c] mb-3 inline-flex items-center gap-2">
            <LifeBuoy className="w-5 h-5 text-[#003da5]" /> Active &amp; Resolved Tickets ({tickets.length})
          </h2>
          {tickets.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No support tickets found.</p>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b text-slate-600">
                  <th className="py-2.5 px-3">Ticket No</th>
                  <th className="py-2.5 px-3">Subject &amp; Category</th>
                  <th className="py-2.5 px-3">Priority</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {tickets.map((t) => (
                  <tr key={t.id}>
                    <td className="py-2.5 px-3 font-extrabold text-[#003da5]">{t.ticket_no}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-[#001f5c]">{t.subject}</div>
                      <div className="text-[10px] text-slate-500">{t.category}</div>
                    </td>
                    <td className="py-2.5 px-3 uppercase font-extrabold text-[10px]">
                      {t.priority}
                    </td>
                    <td className="py-2.5 px-3">
                      <select
                        value={t.status}
                        onChange={(e) =>
                          updateStatus(t.id, e.target.value as SupportTicket["status"])
                        }
                        className="rounded-lg border px-2 py-1 text-xs font-bold bg-white"
                      >
                        {(["Open", "Assigned", "In Progress", "Resolved", "Closed"] as const).map(
                          (st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          )
                        )}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
