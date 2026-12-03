"use client";

import React, { useState } from "react";
import { ShieldCheck, Lock, Database, CheckCircle2, KeyRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function HQPlatformSettingsPage() {
  const [mfaStatus, setMfaStatus] = useState<string | null>(null);
  const [qrSvg, setQrSvg] = useState<string | null>(null);

  async function enrollAdmin2FA() {
    const supabase = createClient();
    if (!supabase) return;
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "DIGITAL GRAMAM Admin 2FA",
    });
    if (error) {
      setMfaStatus(`⚠️ ${error.message}`);
    } else if (data?.totp?.qr_code) {
      setQrSvg(data.totp.qr_code);
      setMfaStatus("✅ Scan this QR code in Google Authenticator / Authy to activate Admin 2FA.");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-extrabold text-[#009e49] uppercase">
          SUPER ADMIN SYSTEM SETTINGS • SECURITY, 2FA &amp; INTEGRATIONS
        </span>
        <h1 className="text-2xl font-extrabold text-[#001f5c]">
          Platform Settings, Integrations &amp; Backup Governance
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Admin 2FA */}
        <div className="bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-[#001f5c]">
            <KeyRound className="w-5 h-5 text-[#009e49]" />
            <h2 className="text-base font-extrabold">Super Admin Two-Factor Auth (TOTP 2FA)</h2>
          </div>
          <p className="text-xs text-slate-600">
            Protect financial settlements, commission rules, and role permissions with hardware/app TOTP 2FA via Supabase Auth MFA.
          </p>
          <button
            type="button"
            onClick={enrollAdmin2FA}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            <ShieldCheck className="w-4 h-4" /> Enroll Admin 2FA (Authenticator App)
          </button>
          {mfaStatus && (
            <div className="p-3 rounded-xl bg-blue-50 text-xs font-bold text-[#001f5c]">{mfaStatus}</div>
          )}
          {qrSvg && (
            <div className="p-4 bg-white border rounded-2xl inline-block">
              <img src={qrSvg} alt="2FA QR Code" className="w-44 h-44" />
            </div>
          )}
        </div>

        {/* Integration Gate Status */}
        <div className="bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-[#001f5c]">
            <Lock className="w-5 h-5 text-[#003da5]" />
            <h2 className="text-base font-extrabold">External Integrations &amp; Secret Hygiene</h2>
          </div>
          {[
            { name: "Supabase PostgreSQL + RLS + Private Vault", status: "Active (Env Secured)", ok: true },
            { name: "UTIITSL PAN Integration — Mode 1 (Authorized PSA)", status: "Active (Zero Passwords Stored)", ok: true },
            { name: "UTIITSL PAN Integration — Mode 2 (Direct API)", status: "Locked (Requires Written Auth)", ok: false },
            { name: "Razorpay Payment Gateway (Sandbox / Live)", status: "Server HMAC Verified via Env", ok: true },
            { name: "Email / TRAI DLT SMS / Official WhatsApp API", status: "Adapter Ready (Env Credentials)", ok: true },
          ].map((item) => (
            <div
              key={item.name}
              className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
            >
              <span className="font-bold text-[#001f5c]">{item.name}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                  item.ok ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"
                }`}
              >
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Backup & Disaster Recovery Governance */}
      <div className="bg-white rounded-3xl p-6 border border-blue-900/10 shadow-sm space-y-2">
        <div className="flex items-center gap-2 text-[#001f5c]">
          <Database className="w-5 h-5 text-[#009e49]" />
          <h2 className="text-base font-extrabold">Backup &amp; Disaster Recovery Controls</h2>
        </div>
        <p className="text-xs text-slate-600">
          Database migrations are version-controlled under <code>supabase/migrations/001</code>–<code>008</code>. Automated daily backups &amp; PITR are managed through Supabase with restore drills documented in <code>docs/DEPLOYMENT_AND_DR_GUIDE.md</code>.
        </p>
        <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 pt-1">
          <CheckCircle2 className="w-4 h-4" /> Production &amp; Sandbox environments strictly separated via Environment Variables.
        </div>
      </div>
    </div>
  );
}
