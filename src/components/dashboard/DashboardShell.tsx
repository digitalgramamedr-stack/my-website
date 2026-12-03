"use client";

import React, { useEffect, useState } from "react";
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
  CreditCard,
  Ticket,
  Percent,
  Landmark,
  Package,
  LifeBuoy,
  BarChart3,
  Settings,
  Bell,
  Languages,
} from "lucide-react";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { canAccessRoute, getDefaultDashboardPath, ROLE_META } from "@/lib/saas/rbac";
import { createClient } from "@/lib/supabase/client";
import type { AppNotification, CanonicalRole } from "@/types/saas";

interface NavItem {
  href: string;
  labelEn: string;
  labelMl: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: CanonicalRole[];
  section: "Head Office (HQ)" | "Franchise Operations" | "Finance, Inventory & Support";
}

const DASHBOARD_NAV_ITEMS: NavItem[] = [
  // Head Office (HQ)
  {
    href: "/dashboard/hq",
    labelEn: "HQ Overview & Analytics",
    labelMl: "ഹെഡ് ഓഫീസ് ഡാഷ്‌ബോർഡ്",
    icon: LayoutDashboard,
    roles: ["super_admin", "ho_admin", "ho_staff"],
    section: "Head Office (HQ)",
  },
  {
    href: "/dashboard/hq/franchise-applications",
    labelEn: "Franchise Applications",
    labelMl: "ഫ്രാഞ്ചൈസി അപേക്ഷകൾ",
    icon: FileSpreadsheet,
    roles: ["super_admin", "ho_admin", "ho_staff"],
    section: "Head Office (HQ)",
  },
  {
    href: "/dashboard/hq/centers",
    labelEn: "Franchise Management",
    labelMl: "ഫ്രാഞ്ചൈസി സെന്ററുകൾ",
    icon: Building2,
    roles: ["super_admin", "ho_admin", "ho_staff"],
    section: "Head Office (HQ)",
  },
  {
    href: "/dashboard/hq/services",
    labelEn: "Master Services & Pricing",
    labelMl: "മാസ്റ്റർ സർവീസ് കാറ്റലോഗ്",
    icon: ClipboardList,
    roles: ["super_admin", "ho_admin", "ho_staff"],
    section: "Head Office (HQ)",
  },
  {
    href: "/dashboard/hq/pan",
    labelEn: "HQ PAN Control & Forms",
    labelMl: "പാൻ ഫോം & നിയന്ത്രണം",
    icon: CreditCard,
    roles: ["super_admin", "ho_admin", "ho_staff"],
    section: "Head Office (HQ)",
  },
  {
    href: "/dashboard/hq/commissions",
    labelEn: "Commission Rules & Ledger",
    labelMl: "കമ്മീഷൻ റൂളുകൾ",
    icon: Percent,
    roles: ["super_admin", "ho_admin", "accountant"],
    section: "Head Office (HQ)",
  },
  {
    href: "/dashboard/hq/settlements",
    labelEn: "Franchise Settlements",
    labelMl: "സെറ്റിൽമെന്റ് & പേഔട്ട്",
    icon: Landmark,
    roles: ["super_admin", "ho_admin", "accountant"],
    section: "Head Office (HQ)",
  },
  {
    href: "/dashboard/hq/wallet-approvals",
    labelEn: "Wallet UPI Approvals",
    labelMl: "വാലറ്റ് UPI അപ്രൂവൽ",
    icon: Wallet,
    roles: ["super_admin", "ho_admin", "accountant"],
    section: "Head Office (HQ)",
  },
  {
    href: "/dashboard/hq/reports",
    labelEn: "HQ Reports & Exports",
    labelMl: "നെറ്റ്‌വർക്ക് റിപ്പോർട്ടുകൾ",
    icon: BarChart3,
    roles: ["super_admin", "ho_admin", "ho_staff", "accountant"],
    section: "Head Office (HQ)",
  },
  {
    href: "/dashboard/hq/users",
    labelEn: "8-Role Access & Users",
    labelMl: "യൂസർ & റോൾ മാനേജ്മെന്റ്",
    icon: UserCog,
    roles: ["super_admin"],
    section: "Head Office (HQ)",
  },
  {
    href: "/dashboard/hq/settings",
    labelEn: "Platform Settings & 2FA",
    labelMl: "സിസ്റ്റം സെറ്റിംഗ്സ് & 2FA",
    icon: Settings,
    roles: ["super_admin"],
    section: "Head Office (HQ)",
  },
  {
    href: "/dashboard/hq/audit-logs",
    labelEn: "Security Audit Logs",
    labelMl: "ഓഡിറ്റ് ലോഗുകൾ",
    icon: ShieldAlert,
    roles: ["super_admin", "ho_admin", "accountant"],
    section: "Head Office (HQ)",
  },

  // Franchise Operations
  {
    href: "/dashboard/center",
    labelEn: "Franchise Dashboard",
    labelMl: "ഫ്രാഞ്ചൈസി ഡാഷ്‌ബോർഡ്",
    icon: Sparkles,
    roles: ["super_admin", "ho_admin", "ho_staff", "franchise_owner", "franchise_manager"],
    section: "Franchise Operations",
  },
  {
    href: "/dashboard/center/online-services",
    labelEn: "Online Services",
    labelMl: "ഓൺലൈൻ സർവീസുകൾ & പോർട്ടലുകൾ",
    icon: Globe,
    roles: [
      "super_admin",
      "ho_admin",
      "ho_staff",
      "franchise_owner",
      "franchise_manager",
      "franchise_staff",
    ],
    section: "Franchise Operations",
  },
  {
    href: "/dashboard/center/pan",
    labelEn: "UTI PAN Card Desk",
    labelMl: "യു.ടി.ഐ പാൻ കാർഡ് സേവനങ്ങൾ",
    icon: CreditCard,
    roles: [
      "super_admin",
      "ho_admin",
      "ho_staff",
      "franchise_owner",
      "franchise_manager",
      "franchise_staff",
    ],
    section: "Franchise Operations",
  },
  {
    href: "/dashboard/center/tokens",
    labelEn: "Token Queue & TV Display",
    labelMl: "ടോക്കൺ ക്യൂ & ടി.വി ഡിസ്പ്ലേ",
    icon: Ticket,
    roles: [
      "super_admin",
      "ho_admin",
      "ho_staff",
      "franchise_owner",
      "franchise_manager",
      "franchise_staff",
    ],
    section: "Franchise Operations",
  },
  {
    href: "/dashboard/center/applications",
    labelEn: "Service Applications",
    labelMl: "ഡിജിറ്റൽ സർവീസ് അപേക്ഷകൾ",
    icon: FileSpreadsheet,
    roles: [
      "super_admin",
      "ho_admin",
      "ho_staff",
      "franchise_owner",
      "franchise_manager",
      "franchise_staff",
    ],
    section: "Franchise Operations",
  },
  {
    href: "/dashboard/center/customers",
    labelEn: "Customer CRM",
    labelMl: "കസ്റ്റമർ ഡയറക്ടറി & സമ്മതം",
    icon: Users,
    roles: [
      "super_admin",
      "ho_admin",
      "ho_staff",
      "franchise_owner",
      "franchise_manager",
      "franchise_staff",
    ],
    section: "Franchise Operations",
  },
  {
    href: "/dashboard/center/payments",
    labelEn: "Payments & Receipts",
    labelMl: "പേയ്മെന്റ് & രസീതുകൾ",
    icon: Wallet,
    roles: [
      "super_admin",
      "ho_admin",
      "ho_staff",
      "franchise_owner",
      "franchise_manager",
      "franchise_staff",
    ],
    section: "Franchise Operations",
  },
  {
    href: "/dashboard/center/wallet",
    labelEn: "Center Wallet (UPI)",
    labelMl: "സെന്റർ വാലറ്റ് & UPI റീചാർജ്",
    icon: Wallet,
    roles: ["super_admin", "ho_admin", "ho_staff", "franchise_owner"],
    section: "Franchise Operations",
  },
  {
    href: "/dashboard/center/staff",
    labelEn: "Staff & Attendance",
    labelMl: "സ്റ്റാഫ്, അറ്റൻഡൻസ് & ലീവ്",
    icon: UserCog,
    roles: [
      "super_admin",
      "ho_admin",
      "ho_staff",
      "franchise_owner",
      "franchise_manager",
      "franchise_staff",
    ],
    section: "Franchise Operations",
  },

  // Finance, Inventory & Support
  {
    href: "/dashboard/accounts",
    labelEn: "Accounting, Cash & P/L",
    labelMl: "അക്കൗണ്ട്സ്, ക്യാഷ് ബുക്ക് & ലാഭനഷ്ടം",
    icon: Landmark,
    roles: ["super_admin", "ho_admin", "franchise_owner", "accountant"],
    section: "Finance, Inventory & Support",
  },
  {
    href: "/dashboard/center/commissions",
    labelEn: "My Commissions & Payouts",
    labelMl: "കമ്മീഷൻ & സെറ്റിൽമെന്റ്",
    icon: Percent,
    roles: ["super_admin", "ho_admin", "franchise_owner"],
    section: "Finance, Inventory & Support",
  },
  {
    href: "/dashboard/center/inventory",
    labelEn: "Inventory & Orders",
    labelMl: "ഇൻവെന്ററി, സ്റ്റോക്ക് & ഓർഡറുകൾ",
    icon: Package,
    roles: [
      "super_admin",
      "ho_admin",
      "ho_staff",
      "franchise_owner",
      "franchise_manager",
    ],
    section: "Finance, Inventory & Support",
  },
  {
    href: "/dashboard/center/support",
    labelEn: "Support Tickets",
    labelMl: "സപ്പോർട്ട് & പരാതികൾ",
    icon: LifeBuoy,
    roles: [
      "super_admin",
      "ho_admin",
      "ho_staff",
      "franchise_owner",
      "franchise_manager",
      "franchise_staff",
    ],
    section: "Finance, Inventory & Support",
  },
  {
    href: "/dashboard/center/reports",
    labelEn: "Franchise Reports",
    labelMl: "സെന്റർ റിപ്പോർട്ടുകൾ & CSV",
    icon: BarChart3,
    roles: ["super_admin", "ho_admin", "franchise_owner"],
    section: "Finance, Inventory & Support",
  },
];

export default function DashboardShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { profile, email, role, center, userId, loading, signOut } = useSaaSAuth();
  const { lang, toggleLang } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    async function loadNotifications() {
      if (!userId) return;
      const supabase = createClient();
      if (!supabase) return;
      const { data } = await supabase
        .from("notifications")
        .select("*")
        .eq("recipient_user_id", userId)
        .order("created_at", { ascending: false })
        .limit(10);
      setNotifications((data as AppNotification[]) || []);
    }
    loadNotifications();
  }, [userId]);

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
            Loading DIGITAL GRAMAM Enterprise SaaS...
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
            Please sign in with an authorized DIGITAL GRAMAM role to access this workspace.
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
    "Head Office (HQ)",
    "Franchise Operations",
    "Finance, Inventory & Support",
  ];
  const roleMeta = ROLE_META[role];
  const unreadCount = notifications.filter((n) => !n.read_at).length;

  return (
    <div className="min-h-screen flex bg-[#f4f8fd] print:bg-white">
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
                {lang === "ml" ? "ഡിജിറ്റൽ ഗ്രാമം" : "DIGITAL GRAMAM"}{" "}
                <span className="text-emerald-400">SaaS</span>
              </div>
              <div className="text-[10px] font-bold text-blue-200 uppercase tracking-wider">
                PVT LTD • ENTERPRISE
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

        {/* Workspace Pill */}
        <div className="px-4 py-3 border-b border-white/10 bg-white/5">
          <div className="text-[10px] font-bold uppercase text-emerald-300">
            Active Tenant Workspace
          </div>
          <div className="text-xs font-extrabold truncate mt-0.5">
            {center
              ? `${center.center_name} (${center.center_code})`
              : role === "super_admin" ||
                role === "ho_admin" ||
                role === "ho_staff" ||
                role === "accountant"
              ? "DIGITAL GRAMAM HQ — All Franchises"
              : "No Franchise Assigned"}
          </div>
        </div>

        {/* Navigation */}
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
                    const isActive =
                      pathname === item.href ||
                      (item.href !== "/dashboard/center" &&
                        item.href !== "/dashboard/hq" &&
                        pathname.startsWith(`${item.href}/`));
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
                          <div className="text-xs font-extrabold truncate">
                            {lang === "ml" ? item.labelMl : item.labelEn}
                          </div>
                          <div className="text-[10px] opacity-75 truncate">
                            {lang === "ml" ? item.labelEn : item.labelMl}
                          </div>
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
            <span>Public Website</span>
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
              <div className="text-[11px] text-slate-500 hidden sm:block">{email}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Bilingual EN / ML Switch */}
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-[#001f5c] text-xs font-extrabold transition"
              title="Switch English / Malayalam"
            >
              <Languages className="w-3.5 h-3.5 text-[#003da5]" />
              <span>{lang === "ml" ? "EN" : "മല"}</span>
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((p) => !p)}
                className="relative p-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-[#001f5c]"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-600 text-white text-[10px] font-extrabold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 z-50 space-y-2">
                  <div className="flex items-center justify-between border-b pb-2">
                    <span className="text-xs font-extrabold text-[#001f5c]">
                      In-App Notifications ({notifications.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-slate-400 hover:text-slate-700"
                    >
                      Close
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">
                      No recent notifications.
                    </p>
                  ) : (
                    <div className="max-h-64 overflow-y-auto space-y-2">
                      {notifications.map((n) => (
                        <div key={n.id} className="p-2.5 rounded-xl bg-slate-50 text-xs">
                          <div className="font-bold text-[#001f5c]">{n.title}</div>
                          <div className="text-slate-600 text-[11px]">{n.message}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {center &&
              (role === "franchise_owner" || role === "super_admin" || role === "ho_admin") && (
                <Link
                  href="/dashboard/center/wallet"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-extrabold hover:bg-emerald-100 transition"
                >
                  <Wallet className="w-3.5 h-3.5 text-[#009e49]" />
                  <span>₹{Number(center.wallet_balance || 0).toFixed(2)}</span>
                </Link>
              )}

            <span
              className={`px-3 py-1 rounded-full text-[11px] font-extrabold border ${roleMeta.badgeClass}`}
            >
              {lang === "ml" ? roleMeta.labelMl : roleMeta.labelEn}
            </span>
          </div>
        </header>

        {/* Visible Horizontal Quick Tabs for Franchise Center Operations */}
        {(pathname.startsWith("/dashboard/center") ||
          role === "franchise_owner" ||
          role === "franchise_manager" ||
          role === "franchise_staff") && (
          <div className="bg-white border-b border-blue-900/10 px-4 sm:px-6 py-2.5 print:hidden">
            <div className="max-w-[1440px] mx-auto flex items-center gap-2 overflow-x-auto">
              {[
                {
                  href: "/dashboard/center",
                  label: "Dashboard",
                  icon: Sparkles,
                  roles: [
                    "super_admin",
                    "ho_admin",
                    "ho_staff",
                    "franchise_owner",
                    "franchise_manager",
                  ] as CanonicalRole[],
                },
                {
                  href: "/dashboard/center/online-services",
                  label: "Online Services",
                  icon: Globe,
                  highlight: true,
                  roles: [
                    "super_admin",
                    "ho_admin",
                    "ho_staff",
                    "franchise_owner",
                    "franchise_manager",
                    "franchise_staff",
                  ] as CanonicalRole[],
                },
                {
                  href: "/dashboard/center/pan",
                  label: "UTI PAN",
                  icon: CreditCard,
                  roles: [
                    "super_admin",
                    "ho_admin",
                    "ho_staff",
                    "franchise_owner",
                    "franchise_manager",
                    "franchise_staff",
                  ] as CanonicalRole[],
                },
                {
                  href: "/dashboard/center/tokens",
                  label: "Tokens & TV",
                  icon: Ticket,
                  roles: [
                    "super_admin",
                    "ho_admin",
                    "ho_staff",
                    "franchise_owner",
                    "franchise_manager",
                    "franchise_staff",
                  ] as CanonicalRole[],
                },
                {
                  href: "/dashboard/center/payments",
                  label: "Payments",
                  icon: Wallet,
                  roles: [
                    "super_admin",
                    "ho_admin",
                    "ho_staff",
                    "franchise_owner",
                    "franchise_manager",
                    "franchise_staff",
                  ] as CanonicalRole[],
                },
                {
                  href: "/dashboard/center/applications",
                  label: "Applications",
                  icon: FileSpreadsheet,
                  roles: [
                    "super_admin",
                    "ho_admin",
                    "ho_staff",
                    "franchise_owner",
                    "franchise_manager",
                    "franchise_staff",
                  ] as CanonicalRole[],
                },
                {
                  href: "/dashboard/accounts",
                  label: "Accounts & P/L",
                  icon: Landmark,
                  roles: ["super_admin", "ho_admin", "franchise_owner", "accountant"] as CanonicalRole[],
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
