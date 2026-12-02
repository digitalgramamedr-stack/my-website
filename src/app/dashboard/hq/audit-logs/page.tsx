"use client";

import React, { useEffect, useState } from "react";
import { ShieldAlert, Search, RefreshCw } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { AuditLog } from "@/types/saas";

export default function HQAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadLogs() {
    setLoading(true);
    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(150);
    setLogs((data as AuditLog[]) || []);
    setLoading(false);
  }

  useEffect(() => {
    loadLogs();
  }, []);

  const filtered = logs.filter((l) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      (l.action || "").toLowerCase().includes(q) ||
      (l.entity_type || "").toLowerCase().includes(q) ||
      (l.actor_name || "").toLowerCase().includes(q) ||
      JSON.stringify(l.details || {})
        .toLowerCase()
        .includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-extrabold text-amber-700 uppercase">
            SECURITY &amp; COMPLIANCE • ഓഡിറ്റ് ലോഗുകൾ
          </span>
          <h1 className="text-2xl font-extrabold text-[#001f5c]">
            System Audit Logs Viewer (Super Admin Only)
          </h1>
        </div>
        <button
          type="button"
          onClick={loadLogs}
          className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold inline-flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh Logs
        </button>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-blue-900/10 shadow-sm">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by action (CREATE_CENTER, UPDATE_SERVICE_PRICE, DELETE)..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#009e49]"
          />
        </div>
      </div>

      <div className="bg-white rounded-3xl p-5 border border-blue-900/10 shadow-sm overflow-x-auto">
        {loading ? (
          <div className="h-44 animate-pulse bg-slate-50 rounded-2xl" />
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-sm">
            <ShieldAlert className="w-10 h-10 mx-auto text-slate-300 mb-2" />
            No audit events recorded yet. Critical admin/owner actions will appear here automatically.
          </div>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b text-slate-600 text-xs">
                <th className="py-3 px-4 font-extrabold">Timestamp</th>
                <th className="py-3 px-4 font-extrabold">Actor</th>
                <th className="py-3 px-4 font-extrabold">Action</th>
                <th className="py-3 px-4 font-extrabold">Target Entity</th>
                <th className="py-3 px-4 font-extrabold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                    {new Date(log.created_at).toLocaleString("en-IN")}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-[#001f5c]">
                      {log.actor_name || log.actor_id?.slice(0, 8) || "System"}
                    </div>
                    {log.actor_role && (
                      <div className="text-[10px] font-bold uppercase text-slate-500">
                        {log.actor_role}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                        log.action.includes("DELETE")
                          ? "bg-red-100 text-red-800"
                          : log.action.includes("CREATE")
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-blue-100 text-[#003da5]"
                      }`}
                    >
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-700">
                    {log.entity_type}
                    {log.entity_id ? ` #${log.entity_id.slice(0, 8)}` : ""}
                  </td>
                  <td className="py-3 px-4">
                    <pre className="text-[11px] text-slate-600 bg-slate-50 rounded-lg p-2 max-w-md overflow-x-auto">
                      {JSON.stringify(log.details || {}, null, 2)}
                    </pre>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
