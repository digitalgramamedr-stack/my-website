"use client";

import React, { useState } from "react";
import { CheckCircle2, Send, MessageCircle, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { HQ_INFO, KERALA_DISTRICTS } from "@/lib/constants";
import type { FranchisePlan } from "@/types/database";

interface FranchiseApplicationFormProps {
  defaultPlan?: FranchisePlan;
}

export default function FranchiseApplicationForm({
  defaultPlan = "Complete Startup Plan - ₹14999",
}: FranchiseApplicationFormProps) {
  const [applicantName, setApplicantName] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [district, setDistrict] = useState("Thrissur");
  const [locationCity, setLocationCity] = useState("");
  const [planSelected, setPlanSelected] = useState<FranchisePlan>(defaultPlan);
  const [hasShop, setHasShop] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const supabase = createClient();
      if (!supabase) {
        setErrorMsg(
          "Supabase is not configured in .env.local yet. Please add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY, or click the WhatsApp button below to apply directly."
        );
        setSubmitting(false);
        return;
      }

      const { error } = await supabase.from("franchise_applications").insert([
        {
          applicant_name: applicantName.trim(),
          phone: phone.trim(),
          whatsapp: (whatsapp.trim() || phone.trim()),
          district,
          location_city: locationCity.trim(),
          plan_selected: planSelected,
          has_shop: hasShop,
          status: "pending",
        },
      ]);

      if (error) {
        throw error;
      }

      setSuccessMsg(
        "🎉 നിങ്ങളുടെ ഫ്രാഞ്ചൈസി അപേക്ഷ വിജയകരമായി സമർപ്പിച്ചു! എടക്കളത്തൂർ ഹെഡ് ഓഫീസിൽ നിന്ന് ഉടൻ തന്നെ നിങ്ങളെ ബന്ധപ്പെടുന്നതാണ്."
      );
      setApplicantName("");
      setPhone("");
      setWhatsapp("");
      setLocationCity("");
    } catch (err: unknown) {
      const pgErr = err as { message?: string; details?: string; hint?: string } | null;
      const message =
        err instanceof Error
          ? err.message
          : pgErr?.message || "Failed to submit application.";
      setErrorMsg(`അപേക്ഷ സമർപ്പിക്കുന്നതിൽ പിശക്: ${message}`);
    } finally {
      setSubmitting(false);
    }
  }

  const whatsappDirectLink = `https://wa.me/${HQ_INFO.whatsapp}?text=${encodeURIComponent(
    `നമസ്കാരം Digital Gramam HQ,\nഎനിക്ക് ഫ്രാഞ്ചൈസി തുടങ്ങാൻ താല്പര്യമുണ്ട്.\nപേര്: ${
      applicantName || "(നിങ്ങളുടെ പേര്)"
    }\nജില്ല: ${district}\nസ്ഥലം: ${locationCity || "(സ്ഥലം)"}\nപ്ലാൻ: ${planSelected}\nഷോപ്പ് ഉണ്ട്: ${
      hasShop ? "അതെ" : "ഇല്ല"
    }`
  )}`;

  return (
    <div
      id="apply-form"
      className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border-2 border-emerald-500/30"
    >
      <div className="mb-6">
        <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-[#009e49] text-xs font-extrabold mb-2">
          ONLINE FRANCHISE APPLICATION
        </span>
        <h3 className="text-2xl font-extrabold text-[#001f5c]">
          ഫ്രാഞ്ചൈസി അപേക്ഷാ ഫോം (Apply for Franchise)
        </h3>
        <p className="text-sm text-slate-600 mt-1">
          താഴെ വിവരങ്ങൾ പൂരിപ്പിച്ചു നൽകിയാൽ എടക്കളത്തൂർ ഹെഡ് ഓഫീസിൽ നിന്ന് 24 മണിക്കൂറിനുള്ളിൽ ബന്ധപ്പെടുന്നതാണ്.
        </p>
      </div>

      {successMsg && (
        <div className="mb-5 p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm font-semibold flex items-start gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="mb-5 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm font-semibold flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#001f5c] mb-1.5">
              അപേക്ഷകന്റെ പേര് (Full Name) *
            </label>
            <input
              type="text"
              required
              value={applicantName}
              onChange={(e) => setApplicantName(e.target.value)}
              placeholder="ഉദാ: അരുൺ കുമാർ"
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:border-[#009e49]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#001f5c] mb-1.5">
              ഫോൺ നമ്പർ (Phone Number) *
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:border-[#009e49]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#001f5c] mb-1.5">
              വാട്സാപ്പ് നമ്പർ (WhatsApp Number) *
            </label>
            <input
              type="tel"
              required
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="9876543210"
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:border-[#009e49]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#001f5c] mb-1.5">
              ജില്ല (District) *
            </label>
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold bg-white focus:outline-none focus:border-[#009e49]"
            >
              {KERALA_DISTRICTS.map((d) => (
                <option key={d.en} value={d.en}>
                  {d.ml} ({d.en})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#001f5c] mb-1.5">
              സ്ഥലം / ടൗൺ (Location / City) *
            </label>
            <input
              type="text"
              required
              value={locationCity}
              onChange={(e) => setLocationCity(e.target.value)}
              placeholder="ഉദാ: ചാവക്കാട് / കുന്നംകുളം"
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:outline-none focus:border-[#009e49]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#001f5c] mb-1.5">
              തിരഞ്ഞെടുക്കുന്ന പ്ലാൻ (Franchise Plan) *
            </label>
            <select
              value={planSelected}
              onChange={(e) => setPlanSelected(e.target.value as FranchisePlan)}
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold bg-white focus:outline-none focus:border-[#009e49]"
            >
              <option value="Basic Partner Plan - ₹6999">
                Basic Partner Plan - ₹6,999 + GST
              </option>
              <option value="Complete Startup Plan - ₹14999">
                Complete Startup Plan - ₹14,999 + GST (₹1,000 Free Wallet)
              </option>
            </select>
          </div>
        </div>

        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-bold text-[#001f5c]">
            നിങ്ങൾക്ക് നിലവിൽ കടമുറി (Shop Space) ഉണ്ടോ?
          </span>
          <div className="flex gap-3">
            <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-semibold">
              <input
                type="radio"
                name="hasShop"
                checked={hasShop === true}
                onChange={() => setHasShop(true)}
                className="accent-[#009e49] w-4 h-4"
              />
              അതെ (Yes)
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer text-sm font-semibold">
              <input
                type="radio"
                name="hasShop"
                checked={hasShop === false}
                onChange={() => setHasShop(false)}
                className="accent-[#009e49] w-4 h-4"
              />
              ഇല്ല, പുതിയതായി തുടങ്ങാൻ (Planning)
            </label>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-extrabold text-sm shadow-lg hover:opacity-95 disabled:opacity-60 transition"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? "സമർപ്പിക്കുന്നു..." : "അപേക്ഷ സമർപ്പിക്കുക (Submit Application)"}</span>
          </button>

          <a
            href={whatsappDirectLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-emerald-600 text-white font-extrabold text-sm hover:bg-emerald-700 transition"
          >
            <MessageCircle className="w-4 h-4" />
            <span>WhatsApp Inquiry</span>
          </a>
        </div>
      </form>
    </div>
  );
}
