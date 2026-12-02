import React from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  PlusCircle,
  PackageSearch,
  FolderOpen,
  CreditCard,
} from "lucide-react";

export const metadata = {
  title: "Franchise Partner Dashboard | Digital Gramam CSC B2B Portal",
};

export default function PartnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const tabs = [
    { href: "/partner", label: "Overview & Wallet", icon: LayoutDashboard },
    { href: "/partner/orders/new", label: "New B2B Order", icon: PlusCircle },
    { href: "/partner/orders", label: "Order Tracking", icon: PackageSearch },
    { href: "/partner/resources", label: "Resource Vault", icon: FolderOpen },
  ];

  return (
    <div className="min-h-[80vh] pb-16">
      <div className="bg-gradient-to-r from-[#001f5c] via-[#003da5] to-[#009e49] text-white">
        <div className="max-w-7xl mx-auto px-4 pt-6 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                B2B PARTNER NETWORK
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold">
                Digital Gramam Franchise Partner Portal
              </h1>
            </div>
          </div>

          <nav className="flex gap-2 overflow-x-auto pb-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white text-white hover:text-[#001f5c] text-xs font-extrabold whitespace-nowrap transition"
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 pt-6">{children}</div>
    </div>
  );
}
