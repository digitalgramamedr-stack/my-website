"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { LogIn, UserPlus, AlertCircle, CheckCircle2, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getDefaultDashboardPath, normalizeRole } from "@/lib/saas/rbac";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get("redirect");
  const errorParam = searchParams.get("error");

  const [mode, setMode] = useState<"login" | "signup">("login");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(
    errorParam === "admin_only"
      ? "HQ Admin role (super_admin) is required to access that section."
      : errorParam === "partner_only"
      ? "Approved Franchise Partner role is required to access that section."
      : errorParam === "unauthorized_role"
      ? "Your account does not have a SaaS staff/owner/admin role assigned yet. Contact Edakkalathur HQ."
      : ""
  );
  const [successMsg, setSuccessMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    const supabase = createClient();
    if (!supabase) {
      setErrorMsg(
        "Supabase credentials are missing in .env.local. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to enable authentication."
      );
      setLoading(false);
      return;
    }

    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              phone: phone.trim(),
            },
          },
        });
        if (error) throw error;
        setSuccessMsg(
          "Account created! Check your email if confirmation is enabled, or sign in now. Note: HQ Admin will upgrade your role to 'partner' once your franchise is approved."
        );
        setMode("login");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;

        // Fetch profile role & center_id for role-based SaaS routing
        const { data: profile } = await supabase
          .from("profiles")
          .select("role, center_id")
          .eq("id", data.user.id)
          .single();

        const saasRole = normalizeRole(profile?.role);
        if (redirectPath) {
          router.push(redirectPath);
        } else if (saasRole) {
          router.push(getDefaultDashboardPath(saasRole));
        } else {
          router.push("/");
        }
        router.refresh();
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-3xl p-7 sm:p-8 shadow-xl border-2 border-blue-900/10">
        <div className="text-center mb-6">
          <img
            src="/assets/dg-logo.png"
            alt="Digital Gramam Logo"
            className="w-16 h-16 mx-auto object-contain mb-3"
          />
          <h1 className="text-2xl font-extrabold text-[#001f5c]">
            Partner &amp; HQ Portal Login
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            ഡിജിറ്റൽ ഗ്രാമം ഫ്രാഞ്ചൈസി പാർട്ണർമാർക്കും അഡ്മിനും ലോഗിൻ ചെയ്യാം
          </p>
        </div>

        <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl mb-5">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setErrorMsg("");
            }}
            className={`py-2 rounded-lg text-xs font-extrabold transition ${
              mode === "login"
                ? "bg-white text-[#001f5c] shadow-sm"
                : "text-slate-500"
            }`}
          >
            ലോഗിൻ (Sign In)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setErrorMsg("");
            }}
            className={`py-2 rounded-lg text-xs font-extrabold transition ${
              mode === "signup"
                ? "bg-white text-[#001f5c] shadow-sm"
                : "text-slate-500"
            }`}
          >
            രജിസ്റ്റർ (Sign Up)
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <>
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  പൂർണ്ണ നാമം (Full Name)
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your Name"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#009e49]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#001f5c] mb-1">
                  ഫോൺ നമ്പർ (Phone)
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#009e49]"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold text-[#001f5c] mb-1">
              ഇമെയിൽ വിലാസം (Email)
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="partner@digitalgramam.in"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#009e49]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#001f5c] mb-1">
              പാസ്‌വേഡ് (Password)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#009e49]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm shadow-md hover:opacity-95 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {mode === "login" ? (
              <>
                <LogIn className="w-4 h-4" />
                <span>{loading ? "Signing in..." : "ലോഗിൻ ചെയ്യുക (Sign In)"}</span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                <span>{loading ? "Creating..." : "അക്കൗണ്ട് തുടങ്ങുക (Create Account)"}</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 text-center space-y-2">
          <p className="text-xs text-slate-500 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#009e49]" />
            Secured by Supabase Row Level Security (RLS)
          </p>
          <Link
            href="/franchise"
            className="inline-block text-xs font-extrabold text-[#003da5] hover:underline"
          >
            Not a Franchise Partner yet? Apply here →
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center text-sm text-slate-500">
          Loading login portal...
        </div>
      }
    >
      <LoginFormInner />
    </Suspense>
  );
}
