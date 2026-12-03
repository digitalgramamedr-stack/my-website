"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Phone,
  Menu,
  X,
  Building2,
  MapPin,
  CreditCard,
  ShieldCheck,
  LayoutDashboard,
  LogIn,
  LogOut,
  Sparkles,
  Globe,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { HQ_INFO } from "@/lib/constants";
import { getDefaultDashboardPath, normalizeRole } from "@/lib/saas/rbac";
import type { SaaSRole } from "@/types/saas";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userInfo, setUserInfo] = useState<{
    email: string;
    name: string;
    role: SaaSRole | null;
  } | null>(null);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) return;

    let mounted = true;

    async function loadUser() {
      if (!supabase) return;
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!mounted) return;
      if (!user) {
        setUserInfo(null);
        return;
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name, role")
        .eq("id", user.id)
        .single();

      if (!mounted) return;
      setUserInfo({
        email: user.email || "",
        name: profile?.full_name || user.email?.split("@")[0] || "Member",
        role: normalizeRole(profile?.role),
      });
    }

    loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadUser();
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleLogout() {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUserInfo(null);
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  }

  const navItems = [
    { href: "/", label: "ഹോം", en: "Home" },
    { href: "/franchise", label: "ഫ്രാഞ്ചൈസി", en: "Franchise", highlight: true },
    { href: "/branches", label: "ശാഖകൾ", en: "Branches" },
  ];

  return (
    <>
      {/* Top Contact Strip */}
      <div className="bg-gradient-to-r from-[#001f5c] via-[#003da5] to-[#009e49] text-white text-xs sm:text-sm py-2">
        <div className="max-w-7xl mx-auto px-4 flex flex-wrap items-center justify-between gap-2">
          <div className="hidden md:flex items-center gap-2 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
            <span>കേരളത്തിലെ വിശ്വസ്ത ഡിജിറ്റൽ സേവന &amp; ഫ്രാഞ്ചൈസി ശൃംഖല</span>
          </div>
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-4 w-full md:w-auto font-semibold">
            <Link
              href="/branches"
              className="inline-flex items-center gap-1 hover:text-amber-300 transition"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>എടക്കളത്തൂർ HQ, തൃശൂർ</span>
            </Link>
            <a
              href={`tel:${HQ_INFO.phone}`}
              className="inline-flex items-center gap-1 hover:text-amber-300 transition"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{HQ_INFO.phoneDisplay}</span>
            </a>
            <a
              href={`https://wa.me/${HQ_INFO.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-emerald-200 hover:text-amber-300 transition"
            >
              <span>WhatsApp: {HQ_INFO.whatsappDisplay}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Sticky Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-blue-900/10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between gap-3">
          {/* Brand Logo — Single Line Title */}
          <Link href="/" className="flex items-center gap-3 shrink-0 group">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-50 to-blue-50 border border-emerald-500/30 p-1.5 flex items-center justify-center shadow-sm group-hover:scale-105 transition">
              <img
                src="/assets/dg-logo.png"
                alt="Digital Gramam CSC"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="whitespace-nowrap">
              <div className="text-lg sm:text-xl font-extrabold text-[#001f5c] leading-tight whitespace-nowrap">
                ഡിജിറ്റൽ ഗ്രാമം <span className="text-[#009e49]">CSC</span>
              </div>
              <div className="text-[10px] sm:text-[11px] font-bold tracking-wider text-slate-500 uppercase whitespace-nowrap">
                DIGITAL GRAMAM • FRANCHISE &amp; B2B NETWORK
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1.5">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2 rounded-xl text-sm font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                    isActive
                      ? "bg-blue-50 text-[#003da5]"
                      : item.highlight
                      ? "bg-gradient-to-r from-emerald-50 to-blue-50 text-[#001f5c] border border-emerald-400/50 hover:border-emerald-500"
                      : "text-slate-700 hover:bg-slate-100 hover:text-[#003da5]"
                  }`}
                >
                  {item.highlight && <Sparkles className="w-3.5 h-3.5 text-[#009e49]" />}
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {userInfo?.role && (
              <>
                <Link
                  href="/dashboard/center/online-services"
                  className={`px-3.5 py-2 rounded-xl text-sm font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                    pathname.startsWith("/dashboard/center/online-services")
                      ? "bg-[#003da5] text-white"
                      : "bg-blue-50 text-[#003da5] border border-blue-200 hover:bg-[#003da5] hover:text-white"
                  }`}
                >
                  <Globe className="w-4 h-4" />
                  <span>Online Services</span>
                </Link>
                <Link
                  href={getDefaultDashboardPath(userInfo.role)}
                  className="px-3.5 py-2 rounded-xl text-sm font-bold transition flex items-center gap-1.5 whitespace-nowrap bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Dashboard</span>
                </Link>
              </>
            )}

            {userInfo?.role === "super_admin" && (
              <Link
                href="/admin/franchise"
                className={`px-3.5 py-2 rounded-xl text-sm font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                  pathname.startsWith("/admin")
                    ? "bg-[#001f5c] text-white"
                    : "bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100"
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>HQ B2B</span>
              </Link>
            )}
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {userInfo ? (
              <button
                onClick={handleLogout}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-red-200 bg-red-50 text-red-700 text-xs font-bold hover:bg-red-100 transition"
                title={`Signed in as ${userInfo.email} (${userInfo.role})`}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{userInfo.name}</span>
              </button>
            ) : (
              <Link
                href="/login"
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full border-2 border-[#003da5] text-[#003da5] text-xs font-extrabold hover:bg-[#003da5] hover:text-white transition whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Partner Login</span>
              </Link>
            )}

            <a
              href={`tel:${HQ_INFO.phone}`}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#009e49] to-[#003da5] text-white text-xs sm:text-sm font-bold shadow-md hover:opacity-95 transition whitespace-nowrap"
            >
              <Phone className="w-4 h-4" />
              <span className="hidden sm:inline">വിളിക്കുക</span>
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden p-2.5 rounded-xl bg-slate-100 text-[#001f5c]"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-2 shadow-xl">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between px-4 py-3 rounded-xl font-bold text-slate-800 hover:bg-blue-50"
              >
                <span>{item.label}</span>
                <span className="text-xs text-slate-400">{item.en}</span>
              </Link>
            ))}

            <Link
              href="/dashboard/center/online-services"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 px-4 py-3 rounded-xl font-bold bg-blue-50 text-[#003da5]"
            >
              <Globe className="w-4 h-4" />
              <span>Online Services (ഓൺലൈൻ സർവീസുകൾ)</span>
            </Link>

            <Link
              href={userInfo?.role ? getDefaultDashboardPath(userInfo.role) : "/dashboard/center"}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 px-4 py-3 rounded-xl font-bold bg-emerald-50 text-emerald-800"
            >
              <Building2 className="w-4 h-4" />
              <span>Franchise Center Dashboard</span>
            </Link>

            <Link
              href="/admin/franchise"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 px-4 py-3 rounded-xl font-bold bg-amber-50 text-amber-900"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>HQ Admin Console (/admin/franchise)</span>
            </Link>

            <div className="pt-2 border-t border-slate-100 flex gap-2">
              {userInfo ? (
                <button
                  onClick={handleLogout}
                  className="w-full py-2.5 rounded-xl bg-red-50 text-red-700 font-bold text-sm flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" /> Logout ({userInfo.name})
                </button>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full py-2.5 rounded-xl bg-[#003da5] text-white font-bold text-sm flex items-center justify-center gap-2"
                >
                  <CreditCard className="w-4 h-4" /> Partner / Admin Login
                </Link>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
