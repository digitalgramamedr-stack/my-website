"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MapPin, Phone, Search, Building2, ExternalLink, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { FALLBACK_HQ_BRANCH, KERALA_DISTRICTS } from "@/lib/constants";
import type { Branch } from "@/types/database";

interface BranchLocatorProps {
  compact?: boolean;
}

export default function BranchLocator({ compact = false }: BranchLocatorProps) {
  const [branches, setBranches] = useState<Branch[]>([FALLBACK_HQ_BRANCH]);
  const [loading, setLoading] = useState(true);
  const [selectedDistrict, setSelectedDistrict] = useState<string>("All");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    let active = true;
    async function fetchBranches() {
      const supabase = createClient();
      if (!supabase) {
        if (active) setLoading(false);
        return;
      }
      const [centersRes, branchesRes] = await Promise.all([
        supabase
          .from("centers")
          .select("*")
          .eq("is_active", true)
          .order("center_code", { ascending: true }),
        supabase
          .from("branches")
          .select("*")
          .eq("is_active", true)
          .order("branch_code", { ascending: true }),
      ]);

      const mergedMap = new Map<string, Branch>();

      if (!branchesRes.error && branchesRes.data) {
        (branchesRes.data as Branch[]).forEach((b) => {
          mergedMap.set(b.branch_code.toUpperCase(), b);
        });
      }

      if (!centersRes.error && centersRes.data) {
        (
          centersRes.data as {
            id: string;
            owner_id?: string | null;
            center_code: string;
            center_name: string;
            district: string;
            location: string;
            address?: string | null;
            phone?: string | null;
            wallet_balance?: number | null;
            is_active: boolean;
            created_at: string;
          }[]
        ).forEach((c) => {
          mergedMap.set(c.center_code.toUpperCase(), {
            id: c.id,
            owner_id: c.owner_id ?? null,
            branch_code: c.center_code,
            branch_name: c.center_name,
            district: c.district,
            location: c.location,
            address: c.address || `${c.location}, ${c.district}, Kerala`,
            phone: c.phone || "04872083582",
            wallet_balance: Number(c.wallet_balance || 0),
            is_active: c.is_active,
            created_at: c.created_at,
          });
        });
      }

      const list = Array.from(mergedMap.values());

      if (active) {
        setBranches(list.length > 0 ? list : [FALLBACK_HQ_BRANCH]);
        setLoading(false);
      }
    }
    fetchBranches();
    return () => {
      active = false;
    };
  }, []);

  const filteredBranches = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return branches.filter((b) => {
      const matchesDistrict =
        selectedDistrict === "All" ||
        b.district.toLowerCase() === selectedDistrict.toLowerCase();
      const matchesSearch =
        !q ||
        b.branch_name.toLowerCase().includes(q) ||
        b.location.toLowerCase().includes(q) ||
        b.district.toLowerCase().includes(q) ||
        b.branch_code.toLowerCase().includes(q) ||
        b.address.toLowerCase().includes(q);
      return matchesDistrict && matchesSearch;
    });
  }, [branches, selectedDistrict, searchTerm]);

  return (
    <section className={compact ? "py-14" : "py-10"} id="branch-locator">
      <div className="max-w-7xl mx-auto px-4">
        <div className="text-center max-w-3xl mx-auto mb-8">
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#009e49] text-xs font-extrabold mb-3">
            <MapPin className="w-3.5 h-3.5" />
            <span>അടുത്തുള്ള ശാഖ കണ്ടെത്തുക • BRANCH LOCATOR</span>
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-[#001f5c] mb-2">
            കേരളത്തിലെ <span className="gradient-text">ഡിജിറ്റൽ ഗ്രാമം</span> ശാഖകൾ
          </h2>
          <p className="text-sm sm:text-base text-slate-600">
            ജില്ല തിരഞ്ഞെടുത്ത് നിങ്ങളുടെ അടുത്തുള്ള അംഗീകൃത ഡിജിറ്റൽ ഗ്രാമം സിഎസ്ഇ സെന്റർ കണ്ടെത്തൂ.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-blue-900/10 mb-6 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="സ്ഥലം, ബ്രാഞ്ച് പേര് അല്ലെങ്കിൽ കോഡ് തിരയുക (ഉദാ: Edakkalathur, DG-TSR-01)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#009e49]"
            />
          </div>
          <select
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            className="md:w-72 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 bg-slate-50 focus:outline-none focus:border-[#009e49]"
          >
            <option value="All">എല്ലാ ജില്ലകളും (All 14 Kerala Districts)</option>
            {KERALA_DISTRICTS.map((d) => (
              <option key={d.en} value={d.en}>
                {d.ml} ({d.en})
              </option>
            ))}
          </select>
        </div>

        {/* Branch Cards */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-52 rounded-2xl bg-white border border-slate-200 animate-pulse p-5"
              />
            ))}
          </div>
        ) : filteredBranches.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredBranches.map((branch) => {
              const mapsUrl = `https://maps.google.com/?q=${encodeURIComponent(
                `${branch.branch_name} ${branch.location} ${branch.district} Kerala`
              )}`;
              return (
                <div
                  key={branch.id}
                  className="bg-white rounded-2xl p-5 border border-blue-900/10 shadow-sm hover:shadow-lg hover:-translate-y-1 hover:border-[#009e49] transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#003da5] text-xs font-extrabold">
                        <Building2 className="w-3.5 h-3.5" />
                        {branch.branch_code}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#009e49] text-[11px] font-bold">
                        {branch.district}
                      </span>
                    </div>
                    <h3 className="text-lg font-extrabold text-[#001f5c] mb-1">
                      {branch.branch_name}
                    </h3>
                    <p className="text-xs font-semibold text-emerald-700 mb-2">
                      📍 {branch.location}, {branch.district}
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed mb-4">
                      {branch.address}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                    <a
                      href={`tel:${branch.phone}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#003da5] text-white text-xs font-bold hover:opacity-95 transition"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {branch.phone}
                    </a>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold hover:bg-emerald-600 hover:text-white transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Map
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-8 text-center border border-dashed border-emerald-400 shadow-sm">
            <Sparkles className="w-10 h-10 text-[#009e49] mx-auto mb-3" />
            <h3 className="text-lg font-extrabold text-[#001f5c] mb-1">
              {selectedDistrict} ജില്ലയിൽ നിലവിൽ ശാഖകളില്ല — നിങ്ങൾക്ക് ആദ്യ ശാഖ തുടങ്ങാം!
            </h3>
            <p className="text-sm text-slate-600 mb-5 max-w-xl mx-auto">
              Be the first official Digital Gramam Franchise Partner in{" "}
              <strong>{selectedDistrict}</strong>. Complete setup starting at ₹6,999 + GST.
            </p>
            <Link
              href="/franchise"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-bold text-sm shadow-md hover:opacity-95 transition"
            >
              ഫ്രാഞ്ചൈസി അപേക്ഷ നൽകുക (Apply Now)
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
