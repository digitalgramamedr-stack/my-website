"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Truck, ExternalLink, PlusCircle, PackageCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { B2BOrder, B2BOrderStatus } from "@/types/database";

const STATUS_STEPS: { key: B2BOrderStatus; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "printing", label: "Printing at HQ" },
  { key: "dispatched", label: "Dispatched" },
  { key: "delivered", label: "Delivered" },
];

export default function PartnerOrdersPage() {
  const [orders, setOrders] = useState<B2BOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOrders() {
      const supabase = createClient();
      if (!supabase) {
        setLoading(false);
        return;
      }
      const { data } = await supabase
        .from("b2b_orders")
        .select("*")
        .order("created_at", { ascending: false });
      setOrders((data as B2BOrder[]) || []);
      setLoading(false);
    }
    loadOrders();
  }, []);

  return (
    <div className="bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#001f5c]">
            B2B Order Tracking (Live HQ Production Status)
          </h2>
          <p className="text-xs text-slate-500">
            Track your wholesale PVC cards, School IDs, Rubber Stamps &amp; courier dispatch details
          </p>
        </div>
        <Link
          href="/partner/orders/new"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white text-xs font-extrabold"
        >
          <PlusCircle className="w-4 h-4" /> New B2B Order
        </Link>
      </div>

      {loading ? (
        <div className="h-40 bg-slate-50 rounded-2xl animate-pulse" />
      ) : orders.length === 0 ? (
        <div className="py-12 text-center text-slate-500 text-sm">
          <PackageCheck className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          No B2B orders placed yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs">
                <th className="py-3 px-4 font-extrabold">Order / Date</th>
                <th className="py-3 px-4 font-extrabold">Service &amp; Qty</th>
                <th className="py-3 px-4 font-extrabold">Total</th>
                <th className="py-3 px-4 font-extrabold">Progress Tracker</th>
                <th className="py-3 px-4 font-extrabold">Courier Tracking &amp; File</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((order) => {
                const currentIdx = STATUS_STEPS.findIndex((s) => s.key === order.status);
                return (
                  <tr key={order.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-[#001f5c]">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {new Date(order.created_at).toLocaleString("en-IN")}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-800">{order.service_type}</div>
                      <div className="text-[11px] text-slate-500">
                        Qty: {order.quantity} × ₹{Number(order.unit_price)}
                      </div>
                      {order.notes && (
                        <div className="text-[11px] text-slate-500 max-w-xs truncate">
                          Note: {order.notes}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-extrabold text-[#009e49]">
                      ₹{Number(order.total_amount).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {STATUS_STEPS.map((step, idx) => (
                          <span
                            key={step.key}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              idx <= currentIdx
                                ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                : "bg-slate-100 text-slate-400"
                            }`}
                          >
                            {step.label}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 space-y-1">
                      {order.courier_tracking ? (
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-[#003da5] text-xs font-extrabold">
                          <Truck className="w-3.5 h-3.5" />
                          {order.courier_tracking}
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">Not dispatched yet</span>
                      )}
                      {order.design_file_url && (
                        <div>
                          <a
                            href={order.design_file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#009e49] hover:underline"
                          >
                            View Design File <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
