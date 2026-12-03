"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { Volume2, VolumeX, RefreshCw } from "lucide-react";
import type { PublicTokenDisplayItem } from "@/types/saas";

interface DisplayPayload {
  franchise: { code: string; name: string; district: string };
  date: string;
  nowServing: PublicTokenDisplayItem[];
  upNext: PublicTokenDisplayItem[];
  recentlyCompleted: PublicTokenDisplayItem[];
}

export default function LiveTokenTVDisplayPage() {
  const params = useParams();
  const franchiseCode = String(params?.franchiseCode || "DG-HQ-001");

  const [data, setData] = useState<DisplayPayload | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [clock, setClock] = useState("");
  const lastServingKeyRef = useRef<string>("");

  const playChime = useCallback(() => {
    if (!soundEnabled || typeof window === "undefined") return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } catch {
      // ignore autoplay restriction before user gesture
    }
  }, [soundEnabled]);

  const fetchBoard = useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/pan/tokens/display/${encodeURIComponent(franchiseCode)}`);
      const json = await res.json();
      if (json.ok && json.data) {
        const payload = json.data as DisplayPayload;
        const servingKey = payload.nowServing
          .map((t) => `${t.token_number}:${t.called_at}`)
          .join("|");
        if (lastServingKeyRef.current && servingKey !== lastServingKeyRef.current && payload.nowServing.length > 0) {
          playChime();
        }
        lastServingKeyRef.current = servingKey;
        setData(payload);
      }
    } catch {
      // silent retry on next poll
    }
  }, [franchiseCode, playChime]);

  useEffect(() => {
    fetchBoard();
    const timer = setInterval(fetchBoard, 6000);
    return () => clearInterval(timer);
  }, [fetchBoard]);

  useEffect(() => {
    const tick = () =>
      setClock(
        new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="min-h-screen bg-[#00143d] text-white p-6 sm:p-8 flex flex-col justify-between">
      {/* Top TV Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white p-2">
            <img src="/assets/dg-logo.png" alt="DIGITAL GRAMAM" className="w-full h-full object-contain" />
          </div>
          <div>
            <div className="text-xs font-extrabold uppercase tracking-widest text-emerald-300">
              DIGITAL GRAMAM CSC • LIVE TOKEN QUEUE DISPLAY
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">
              {data?.franchise.name || franchiseCode}{" "}
              {data?.franchise.district ? `(${data.franchise.district})` : ""}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-2xl font-mono font-extrabold text-amber-300">{clock}</div>
            <div className="text-xs text-blue-200">{data?.date || new Date().toISOString().slice(0, 10)}</div>
          </div>
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="p-3 rounded-xl bg-white/10 hover:bg-white/20"
            title="Toggle Call Chime"
          >
            {soundEnabled ? <Volume2 className="w-5 h-5 text-emerald-300" /> : <VolumeX className="w-5 h-5 text-red-300" />}
          </button>
          <button
            type="button"
            onClick={fetchBoard}
            className="p-3 rounded-xl bg-white/10 hover:bg-white/20"
            title="Refresh Now"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main TV Split Grid — ZERO PII SHOWN */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 my-6 flex-1">
        {/* NOW SERVING */}
        <div className="lg:col-span-7 bg-gradient-to-br from-[#003da5] to-[#009e49] rounded-3xl p-8 flex flex-col justify-between shadow-2xl">
          <div className="text-sm font-extrabold uppercase tracking-widest text-emerald-200">
            NOW SERVING • ഇപ്പോൾ സേവനം നൽകുന്ന ടോക്കൺ
          </div>

          {!data || data.nowServing.length === 0 ? (
            <div className="py-16 text-center text-2xl font-bold text-white/75">
              Please wait for the next token announcement...
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6">
              {data.nowServing.map((tk) => (
                <div
                  key={tk.id}
                  className="bg-white text-[#001f5c] rounded-3xl p-6 text-center shadow-xl"
                >
                  <div className="text-xs font-extrabold uppercase text-slate-500">TOKEN</div>
                  <div className="text-6xl font-extrabold tracking-wider text-[#003da5] my-1">
                    {tk.token_number}
                  </div>
                  <div className="inline-block px-4 py-1.5 rounded-full bg-emerald-100 text-emerald-900 font-extrabold text-lg">
                    Counter {tk.counter_code}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="text-xs text-blue-100/90 font-semibold">
            Privacy Notice: Only Token Numbers &amp; Counter Codes are shown on public displays.
          </div>
        </div>

        {/* UP NEXT & RECENTLY COMPLETED */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="bg-white/10 backdrop-blur-xs rounded-3xl p-6 border border-white/15 flex-1">
            <div className="text-xs font-extrabold uppercase tracking-widest text-amber-300 mb-4">
              NEXT TOKENS • അടുത്ത ടോക്കണുകൾ
            </div>
            <div className="flex flex-wrap gap-3">
              {data && data.upNext.length > 0 ? (
                data.upNext.map((tk) => (
                  <div
                    key={tk.id}
                    className="px-5 py-3 rounded-2xl bg-white/15 border border-white/20 text-2xl font-extrabold"
                  >
                    {tk.token_number}
                  </div>
                ))
              ) : (
                <p className="text-sm text-blue-200">No waiting tokens.</p>
              )}
            </div>
          </div>

          <div className="bg-white/5 rounded-3xl p-6 border border-white/10">
            <div className="text-xs font-extrabold uppercase tracking-widest text-emerald-300 mb-3">
              RECENTLY COMPLETED • പൂർത്തിയായവ
            </div>
            <div className="flex flex-wrap gap-2">
              {data && data.recentlyCompleted.length > 0 ? (
                data.recentlyCompleted.map((tk) => (
                  <span
                    key={tk.id}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-200 text-sm font-extrabold"
                  >
                    {tk.token_number}
                  </span>
                ))
              ) : (
                <span className="text-xs text-blue-200/70">—</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Footer Ticker */}
      <div className="text-center text-xs text-blue-200/80 border-t border-white/10 pt-3">
        DIGITAL GRAMAM PRIVATE LIMITED • Authorized Digital &amp; Citizen Service Network • Auto-refreshing Live Queue
      </div>
    </div>
  );
}
