"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn, UserPlus, ShieldCheck, AlertCircle, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function CustomerLoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: "error" | "success"; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    const supabase = createClient();
    if (!supabase) {
      setMsg({ type: "error", text: "Supabase is not configured." });
      setLoading(false);
      return;
    }

    try {
      if (mode === "register") {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim(), phone: phone.trim() } },
        });
        if (error) throw error;
        setMsg({
          type: "success",
          text: "Account registered! Sign in below to access your Customer Portal.",
        });
        setMode("login");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        router.push("/portal");
        router.refresh();
      }
    } catch (err: unknown) {
      setMsg({
        type: "error",
        text: err instanceof Error ? err.message : "Authentication failed.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl p-7 shadow-xl border border-blue-900/10 space-y-5">
        <div className="text-center">
          <img src="/assets/dg-logo.png" alt="Logo" className="w-14 h-14 mx-auto mb-2 object-contain" />
          <h1 className="text-2xl font-extrabold text-[#001f5c]">Customer Portal Login</h1>
          <p className="text-xs text-slate-500 mt-1">
            Track your Service &amp; PAN Applications, Tokens and Payment Receipts
          </p>
        </div>

        <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`py-2 rounded-lg text-xs font-extrabold ${
              mode === "login" ? "bg-white text-[#001f5c] shadow-xs" : "text-slate-500"
            }`}
          >
            Customer Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`py-2 rounded-lg text-xs font-extrabold ${
              mode === "register" ? "bg-white text-[#001f5c] shadow-xs" : "text-slate-500"
            }`}
          >
            New Registration
          </button>
        </div>

        {msg && (
          <div
            className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
              msg.type === "success"
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                : "bg-red-50 text-red-700 border border-red-200"
            }`}
          >
            {msg.type === "success" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{msg.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === "register" && (
            <>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile Number"
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
              />
            </>
          )}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Address"
            className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm inline-flex items-center justify-center gap-2"
          >
            {mode === "login" ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            <span>{loading ? "Please wait..." : mode === "login" ? "Sign In to Portal" : "Create Customer Account"}</span>
          </button>
        </form>

        <div className="text-center text-xs text-slate-500 pt-2 border-t space-y-1">
          <div className="inline-flex items-center gap-1 text-emerald-700 font-bold">
            <ShieldCheck className="w-3.5 h-3.5" /> Strict Customer Data Isolation Enabled
          </div>
          <div>
            Are you a Franchise Partner or Staff?{" "}
            <Link href="/login" className="text-[#003da5] font-extrabold hover:underline">
              Franchise / HQ Login →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
