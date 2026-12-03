"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  ClipboardList,
  ShieldAlert,
  Users,
  FileSpreadsheet,
  Wallet,
  Menu,
  X,
  LogOut,
  Home,
  UserCog,
  Lock,
  Sparkles,
  Globe,
} from "lucide-react";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import { canAccessRoute, getDefaultDashboardPath, ROLE_META } from "@/lib/saas/rbac";
import type { SaaSRole } from "@/types/saas";

interface NavItem {
  href: string;
  labelEn: string;
  labelMl: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: SaaSRole[];
  section: "HQ Head Office" | "Franchise Center" | "Finance & Tools";
}

const DASHBOARD_NAV_ITEMS: NavItem[] = [
  // HQ Head Office
  {
    href: "/dashboard/hq",
    labelEn: "HQ Overview",
    labelMl: "ഹെഡ് ഓഫീസ് ഡാഷ്‌ബോർഡ്",
    icon: LayoutDashboard,
    roles: ["super_admin", "ho_staff"],
    section: "HQ Head Office",
  },
  {
    href: "/dashboard/hq/franchise-applications",
    labelEn: "Franchise Applications",
    labelMl: "ഫ്രാഞ്ചൈസി അപേക്ഷകൾ",
    icon: FileSpreadsheet,
    roles: ["super_admin", "ho_staff"],
    section: "HQ Head Office",
  },
  {
    href: "/dashboard/hq/centers",
    labelEn: "Center Management",
    labelMl: "ഫ്രാഞ്ചൈസി സെന്ററുകൾ",
    icon: Building2,
    roles: ["super_admin", "ho_staff"],
    section: "HQ Head Office",
  },
  {
    href: "/dashboard/hq/services",
    labelEn: "Master Service Catalog",
    labelMl: "മാസ്റ്റർ സർവീസ് കാറ്റലോഗ്",
    icon: ClipboardList,
    roles: ["super_admin", "ho_staff"],
    section: "HQ Head Office",
  },
  {
    href: "/dashboard/hq/wallet-approvals",
    labelEn: "Wallet UPI Approvals",
    labelMl: "വാലറ്റ് UPI അപ്രൂവൽ",
    icon: Wallet,
    roles: ["super_admin", "accountant"],
    section: "HQ Head Office",
  },
  {
    href: "/dashboard/hq/users",
    labelEn: "Staff & Role Access",
    labelMl: "യൂസർ & റോൾ മാനേജ്മെന്റ്",
    icon: UserCog,
    roles: ["super_admin"],
    section: "HQ Head Office",
  },
  {
    href: "/dashboard/hq/audit-logs",
    labelEn: "Security Audit Logs",
    labelMl: "ഓഡിറ്റ് ലോഗുകൾ",
    icon: ShieldAlert,
    roles: ["super_admin"],
    section: "HQ Head Office",
  },

  // Franchise Center
  {
    href: "/dashboard/center",
    labelEn: "Center Dashboard",
    labelMl: "സെന്റർ ഡാഷ്‌ബോർഡ്",
    icon: Sparkles,
    roles: ["super_admin", "ho_staff", "franchise_owner"],
    section: "Franchise Center",
  },
  {
    href: "/dashboard/center/online-services",
    labelEn: "Online Services",
    labelMl: "ഓൺലൈൻ സർവീസുകൾ & പോർട്ടലുകൾ",
    icon: Globe,
    roles: ["super_admin", "ho_staff", "franchise_owner", "center_staff"],
    section: "Franchise Center",
  },
  {
    href: "/dashboard/center/wallet",
    labelEn: "Center Wallet (UPI)",
    labelMl: "വാലറ്റ് & പാൻ പേയ്മെന്റ്",
    icon: Wallet,
    roles: ["super_admin", "ho_staff", "franchise_owner"],
    section: "Franchise Center",
  },
  {
    href: "/dashboard/center/customers",
    labelEn: "Customer CRM",
    labelMl: "കസ്റ്റമർ ഡയറക്ടറി",
    icon: Users,
    roles: ["super_admin", "ho_staff", "franchise_owner", "center_staff"],
    section: "Franchise Center",
  },
  {
    href: "/dashboard/center/applications",
    labelEn: "Service Applications",
    labelMl: "ഓൺലൈൻ അപേക്ഷകൾ",
    icon: FileSpreadsheet,
    roles: ["super_admin", "ho_staff", "franchise_owner", "center_staff"],
    section: "Franchise Center",
  },
  {
    href: "/dashboard/center/staff",
    labelEn: "Center Staff",
    labelMl: "സെന്റർ സ്റ്റാഫ്",
    icon: UserCog,
    roles: ["super_admin", "ho_staff", "franchise_owner"],
    section: "Franchise Center",
  },

  // Finance & Tools
  {
    href: "/dashboard/accounts",
    labelEn: "Accounts & P/L",
    labelMl: "അക്കൗണ്ട്സ് & ലാഭനഷ്ടം",
    icon: Wallet,
    roles: ["super_admin", "franchise_owner", "accountant"],
    section: "Finance & Tools",
  },
];

export default function DashboardShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { profile, email, role, center, loading, signOut } = useSaaSAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f8fd]">
        <div className="text-center space-y-3">
          <img
            src="/assets/dg-logo.png"
            alt="Digital Gramam"
            className="w-14 h-14 mx-auto animate-pulse object-contain"
          />
          <p className="text-sm font-bold text-[#001f5c]">
            Loading Digital Gramam SaaS Workspace...
          </p>
        </div>
      </div>
    );
  }

  if (!role) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f8fd] p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-xl border border-blue-900/10 text-center space-y-4">
          <Lock className="w-12 h-12 text-[#003da5] mx-auto" />
          <h2 className="text-xl font-extrabold text-[#001f5c]">
            Role Authorization Required
          </h2>
          <p className="text-sm text-slate-600">
            Please sign in with an authorized SaaS role (<code>super_admin</code>,{" "}
            <code>ho_staff</code>, <code>franchise_owner</code>, <code>center_staff</code>, or{" "}
            <code>accountant</code>).
          </p>
          <div className="flex gap-2 justify-center pt-2">
            <Link
              href={`/login?redirect=${encodeURIComponent(pathname)}`}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#003da5] to-[#009e49] text-white font-bold text-sm"
            >
              Sign In
            </Link>
            <Link
              href="/"
              className="px-5 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm"
            >
              Public Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const allowed = canAccessRoute(role, pathname);
  const visibleItems = DASHBOARD_NAV_ITEMS.filter((item) => item.roles.includes(role));
  const sections: NavItem["section"][] = [
    "HQ Head Office",
    "Franchise Center",
    "Finance & Tools",
  ];
  const roleMeta = ROLE_META[role];

  return (
    <div className="min-h-screen flex bg-[#f4f8fd] print:bg-white">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-72 bg-[#001f5c] text-white flex flex-col transition-transform duration-200 print:hidden ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand */}
        <div className="h-20 px-5 flex items-center justify-between border-b border-white/10">
          <Link href={getDefaultDashboardPath(role)} className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white p-1.5 shrink-0">
              <img
                src="/assets/dg-logo.png"
                alt="Digital Gramam"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <div className="font-extrabold text-sm whitespace-nowrap">
                ഡിജിറ്റൽ ഗ്രാമം <span className="text-emerald-400">CSC</span>
              </div>
              <div className="text-[10px] font-bold text-blue-200 uppercase tracking-wider">
                MULTI-TENANT SAAS
              </div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Center Info Pill */}
        <div className="px-4 py-3 border-b border-white/10 bg-white/5">
          <div className="text-[10px] font-bold uppercase text-emerald-300">
            Active Workspace
          </div>
          <div className="text-xs font-extrabold truncate mt-0.5">
            {center
              ? `${center.center_name} (${center.center_code})`
              : role === "super_admin" || role === "ho_staff" || role === "accountant"
              ? "Edakkalathur HQ — All Centers"
              : "No Center Assigned"}
          </div>
        </div>

        {/* Role-Filtered Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {sections.map((section) => {
            const sectionItems = visibleItems.filter((i) => i.section === section);
            if (sectionItems.length === 0) return null;
            return (
              <div key={section}>
                <div className="px-3 mb-2 text-[10px] font-extrabold uppercase tracking-wider text-blue-300/80">
                  {section}
                </div>
                <div className="space-y-1">
                  {sectionItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition ${
                          isActive
                            ? "bg-gradient-to-r from-[#009e49] to-emerald-500 text-white shadow-md"
                            : "text-blue-100 hover:bg-white/10"
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold truncate">{item.labelEn}</div>
                          <div className="text-[10px] opacity-80 truncate">{item.labelMl}</div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Bottom Actions */}
        <div className="p-3 border-t border-white/10 space-y-1.5">
          <Link
            href="/"
            className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-bold text-blue-200 hover:bg-white/10"
          >
            <Home className="w-4 h-4" />
            <span>Public Website (പബ്ലിക് സൈറ്റ്)</span>
          </Link>
          <button
            type="button"
            onClick={signOut}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-bold text-red-300 hover:bg-red-500/20 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout (ലോഗൗട്ട്)</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-blue-900/10 px-4 sm:px-6 flex items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-slate-100 text-[#001f5c]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <div className="text-sm font-extrabold text-[#001f5c] leading-tight">
                {profile?.full_name || email || "Digital Gramam User"}
              </div>
              <div className="text-[11px] text-slate-500 hidden sm:block">
                {email}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {center && (role === "franchise_owner" || role === "super_admin") && (
              <Link
                href="/dashboard/center/wallet"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-extrabold hover:bg-emerald-100 transition"
                title="Open Center Wallet & UPI Top-Up"
              >
                <Wallet className="w-3.5 h-3.5 text-[#009e49]" />
                <span>₹{Number(center.wallet_balance || 0).toFixed(2)}</span>
              </Link>
            )}
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-extrabold border ${roleMeta.badgeClass}`}
            >
              {roleMeta.labelEn}
            </span>
          </div>
        </header>

        {/* Visible Horizontal Franchise Quick Tabs (Always visible on Desktop & Mobile!) */}
        {(pathname.startsWith("/dashboard/center") ||
          role === "franchise_owner" ||
          role === "center_staff") && (
          <div className="bg-white border-b border-blue-900/10 px-4 sm:px-6 py-2.5 print:hidden">
            <div className="max-w-[1440px] mx-auto flex items-center gap-2 overflow-x-auto">
              {[
                {
                  href: "/dashboard/center",
                  label: "Dashboard",
                  icon: Sparkles,
                  roles: ["super_admin", "ho_staff", "franchise_owner"] as SaaSRole[],
                },
                {
                  href: "/dashboard/center/online-services",
                  label: "Online Services",
                  icon: Globe,
                  highlight: true,
                  roles: [
                    "super_admin",
                    "ho_staff",
                    "franchise_owner",
                    "center_staff",
                  ] as SaaSRole[],
                },
                {
                  href: "/dashboard/center/wallet",
                  label: "Wallet (UPI)",
                  icon: Wallet,
                  roles: ["super_admin", "ho_staff", "franchise_owner"] as SaaSRole[],
                },
                {
                  href: "/dashboard/center/applications",
                  label: "Applications",
                  icon: FileSpreadsheet,
                  roles: [
                    "super_admin",
                    "ho_staff",
                    "franchise_owner",
                    "center_staff",
                  ] as SaaSRole[],
                },
                {
                  href: "/dashboard/center/customers",
                  label: "Customers",
                  icon: Users,
                  roles: [
                    "super_admin",
                    "ho_staff",
                    "franchise_owner",
                    "center_staff",
                  ] as SaaSRole[],
                },
                {
                  href: "/dashboard/accounts",
                  label: "Accounts & P/L",
                  icon: Wallet,
                  roles: ["super_admin", "franchise_owner", "accountant"] as SaaSRole[],
                },
              ]
                .filter((t) => t.roles.includes(role))
                .map((tab) => {
                  const Icon = tab.icon;
                  const active = pathname === tab.href;
                  return (
                    <Link
                      key={tab.href}
                      href={tab.href}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition ${
                        active
                          ? "bg-gradient-to-r from-[#003da5] to-[#009e49] text-white shadow-sm"
                          : tab.highlight
                          ? "bg-emerald-50 text-emerald-900 border border-emerald-400 hover:bg-[#009e49] hover:text-white"
                          : "bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-[#003da5]"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{tab.label}</span>
                    </Link>
                  );
                })}
            </div>
          </div>
        )}

        {/* Guarded Page Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {allowed ? (
            children
          ) : (
            <div className="bg-white rounded-3xl p-8 border-2 border-red-200 max-w-lg mx-auto mt-10 text-center space-y-3 shadow-sm">
              <Lock className="w-10 h-10 text-red-500 mx-auto" />
              <h2 className="text-xl font-extrabold text-[#001f5c]">
                Access Denied (അനുമതിയില്ല)
              </h2>
              <p className="text-sm text-slate-600">
                Your current role (<strong>{roleMeta.labelEn}</strong>) does not have permission to
                access this module.
              </p>
              <Link
                href={getDefaultDashboardPath(role)}
                className="inline-block px-5 py-2.5 rounded-xl bg-[#003da5] text-white text-xs font-extrabold"
              >
                Go to My Authorized Dashboard →
              </Link>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
