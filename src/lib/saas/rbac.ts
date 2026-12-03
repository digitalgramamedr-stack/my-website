import type { CanonicalRole, PermissionCode, SaaSRole } from "@/types/saas";

export const CANONICAL_ROLES: CanonicalRole[] = [
  "super_admin",
  "ho_admin",
  "ho_staff",
  "franchise_owner",
  "franchise_manager",
  "franchise_staff",
  "accountant",
  "customer",
];

// Backward-compatible export used in existing UI screens
export const SAAS_ROLES: CanonicalRole[] = CANONICAL_ROLES;

export const ROLE_META: Record<
  CanonicalRole,
  { labelEn: string; labelMl: string; badgeClass: string; defaultHome: string }
> = {
  super_admin: {
    labelEn: "Super Admin",
    labelMl: "സൂപ്പർ അഡ്മിൻ",
    badgeClass: "bg-amber-100 text-amber-900 border-amber-300",
    defaultHome: "/dashboard/hq",
  },
  ho_admin: {
    labelEn: "Head Office Admin",
    labelMl: "ഹെഡ് ഓഫീസ് അഡ്മിൻ",
    badgeClass: "bg-blue-100 text-blue-900 border-blue-300",
    defaultHome: "/dashboard/hq",
  },
  ho_staff: {
    labelEn: "Head Office Staff",
    labelMl: "ഹെഡ് ഓഫീസ് സ്റ്റാഫ്",
    badgeClass: "bg-indigo-100 text-indigo-900 border-indigo-300",
    defaultHome: "/dashboard/hq",
  },
  franchise_owner: {
    labelEn: "Franchise Owner",
    labelMl: "ഫ്രാഞ്ചൈസി ഓണർ",
    badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-300",
    defaultHome: "/dashboard/center",
  },
  franchise_manager: {
    labelEn: "Franchise Manager",
    labelMl: "ഫ്രാഞ്ചൈസി മാനേജർ",
    badgeClass: "bg-teal-100 text-teal-900 border-teal-300",
    defaultHome: "/dashboard/center",
  },
  franchise_staff: {
    labelEn: "Franchise Staff",
    labelMl: "ഫ്രാഞ്ചൈസി സ്റ്റാഫ്",
    badgeClass: "bg-sky-100 text-sky-900 border-sky-300",
    defaultHome: "/dashboard/center/applications",
  },
  accountant: {
    labelEn: "Accountant",
    labelMl: "അക്കൗണ്ടന്റ്",
    badgeClass: "bg-purple-100 text-purple-900 border-purple-300",
    defaultHome: "/dashboard/accounts",
  },
  customer: {
    labelEn: "Customer",
    labelMl: "കസ്റ്റമർ",
    badgeClass: "bg-slate-100 text-slate-800 border-slate-300",
    defaultHome: "/portal",
  },
};

export const ROLE_PERMISSIONS: Record<CanonicalRole, PermissionCode[]> = {
  super_admin: [
    "platform.settings",
    "rbac.manage",
    "audit.view",
    "franchises.manage",
    "franchises.view",
    "services.manage",
    "services.view",
    "customers.manage",
    "customers.view",
    "applications.manage",
    "pan.manage",
    "pan.configure",
    "tokens.manage",
    "payments.collect",
    "payments.refund",
    "commissions.configure",
    "commissions.view",
    "settlements.request",
    "settlements.approve",
    "accounting.manage",
    "staff.manage",
    "staff.attendance",
    "inventory.manage",
    "support.manage",
    "reports.view",
    "portal.self",
  ],
  ho_admin: [
    "audit.view",
    "franchises.manage",
    "franchises.view",
    "services.manage",
    "services.view",
    "customers.manage",
    "customers.view",
    "applications.manage",
    "pan.manage",
    "pan.configure",
    "tokens.manage",
    "payments.collect",
    "payments.refund",
    "commissions.configure",
    "commissions.view",
    "settlements.approve",
    "accounting.manage",
    "staff.manage",
    "staff.attendance",
    "inventory.manage",
    "support.manage",
    "reports.view",
  ],
  ho_staff: [
    "franchises.view",
    "services.view",
    "customers.manage",
    "customers.view",
    "applications.manage",
    "pan.manage",
    "tokens.manage",
    "inventory.manage",
    "support.manage",
    "reports.view",
  ],
  franchise_owner: [
    "franchises.view",
    "services.view",
    "customers.manage",
    "customers.view",
    "applications.manage",
    "pan.manage",
    "tokens.manage",
    "payments.collect",
    "commissions.view",
    "settlements.request",
    "accounting.manage",
    "staff.manage",
    "staff.attendance",
    "inventory.manage",
    "support.manage",
    "reports.view",
  ],
  franchise_manager: [
    "franchises.view",
    "services.view",
    "customers.manage",
    "customers.view",
    "applications.manage",
    "pan.manage",
    "tokens.manage",
    "payments.collect",
    "staff.attendance",
    "inventory.manage",
    "support.manage",
    "reports.view",
  ],
  franchise_staff: [
    "services.view",
    "customers.manage",
    "customers.view",
    "applications.manage",
    "pan.manage",
    "tokens.manage",
    "payments.collect",
    "staff.attendance",
    "support.manage",
  ],
  accountant: [
    "franchises.view",
    "services.view",
    "customers.view",
    "payments.refund",
    "commissions.view",
    "settlements.approve",
    "accounting.manage",
    "reports.view",
    "audit.view",
  ],
  customer: ["portal.self", "services.view"],
};

export function normalizeRole(rawRole?: string | null): CanonicalRole | null {
  if (!rawRole) return null;
  const normalized = rawRole.trim().toLowerCase();
  if (normalized === "admin") return "super_admin";
  if (normalized === "partner") return "franchise_owner";
  if (normalized === "center_staff") return "franchise_staff";
  if (CANONICAL_ROLES.includes(normalized as CanonicalRole)) {
    return normalized as CanonicalRole;
  }
  return null;
}

export function hasPermission(
  role: SaaSRole | CanonicalRole | string | null | undefined,
  permission: PermissionCode
): boolean {
  const canonical = normalizeRole(role);
  if (!canonical) return false;
  if (canonical === "super_admin") return true;
  return ROLE_PERMISSIONS[canonical].includes(permission);
}

export function getDefaultDashboardPath(role: SaaSRole | CanonicalRole | null): string {
  const canonical = normalizeRole(role);
  if (!canonical) return "/";
  return ROLE_META[canonical].defaultHome;
}

export function canAccessRoute(role: SaaSRole | CanonicalRole | null, pathname: string): boolean {
  const canonical = normalizeRole(role);
  if (!canonical) return false;
  if (canonical === "super_admin") return true;

  // Customer Portal
  if (pathname.startsWith("/portal")) {
    return canonical === "customer" || canonical === "ho_admin";
  }

  // Customers cannot enter internal SaaS /dashboard/* routes
  if (canonical === "customer") {
    return false;
  }

  if (pathname === "/dashboard" || pathname === "/dashboard/") {
    return true;
  }

  // HQ Routes
  if (pathname.startsWith("/dashboard/hq")) {
    if (pathname.startsWith("/dashboard/hq/users") || pathname.startsWith("/dashboard/hq/settings")) {
      return false; // Strictly super_admin only
    }
    if (pathname.startsWith("/dashboard/hq/audit-logs")) {
      return canonical === "ho_admin" || canonical === "accountant";
    }
    if (
      pathname.startsWith("/dashboard/hq/wallet-approvals") ||
      pathname.startsWith("/dashboard/hq/settlements") ||
      pathname.startsWith("/dashboard/hq/commissions")
    ) {
      return canonical === "ho_admin" || canonical === "accountant";
    }
    if (pathname.startsWith("/dashboard/hq/pan") || pathname.startsWith("/dashboard/hq/reports")) {
      return canonical === "ho_admin" || canonical === "ho_staff" || canonical === "accountant";
    }
    return canonical === "ho_admin" || canonical === "ho_staff";
  }

  // Accounts & Financial Reports — STRICTLY NO franchise_staff / customer!
  if (pathname.startsWith("/dashboard/accounts")) {
    return (
      canonical === "ho_admin" ||
      canonical === "franchise_owner" ||
      canonical === "accountant"
    );
  }

  // Franchise Owner / Manager / HO financial & management routes
  if (
    pathname.startsWith("/dashboard/center/wallet") ||
    pathname.startsWith("/dashboard/center/commissions") ||
    pathname.startsWith("/dashboard/center/reports")
  ) {
    return canonical === "franchise_owner" || canonical === "ho_admin" || canonical === "ho_staff";
  }

  if (pathname.startsWith("/dashboard/center/staff")) {
    return (
      canonical === "franchise_owner" ||
      canonical === "franchise_manager" ||
      canonical === "franchise_staff" ||
      canonical === "ho_admin" ||
      canonical === "ho_staff"
    );
  }

  // Operational Center Desk Routes (Online Services, PAN, Tokens, CRM, Applications, Payments, Inventory, Support)
  if (
    pathname.startsWith("/dashboard/center/online-services") ||
    pathname.startsWith("/dashboard/center/portals") ||
    pathname.startsWith("/dashboard/center/pan") ||
    pathname.startsWith("/dashboard/center/tokens") ||
    pathname.startsWith("/dashboard/center/customers") ||
    pathname.startsWith("/dashboard/center/applications") ||
    pathname.startsWith("/dashboard/center/payments") ||
    pathname.startsWith("/dashboard/center/inventory") ||
    pathname.startsWith("/dashboard/center/support")
  ) {
    return (
      canonical === "franchise_owner" ||
      canonical === "franchise_manager" ||
      canonical === "franchise_staff" ||
      canonical === "ho_admin" ||
      canonical === "ho_staff"
    );
  }

  // Center Overview Dashboard
  if (pathname.startsWith("/dashboard/center")) {
    return (
      canonical === "franchise_owner" ||
      canonical === "franchise_manager" ||
      canonical === "ho_admin" ||
      canonical === "ho_staff"
    );
  }

  return false;
}

export function isCenterScopedRole(role: SaaSRole | CanonicalRole | null): boolean {
  const canonical = normalizeRole(role);
  return (
    canonical === "franchise_owner" ||
    canonical === "franchise_manager" ||
    canonical === "franchise_staff"
  );
}

export function isHQRole(role: SaaSRole | CanonicalRole | null): boolean {
  const canonical = normalizeRole(role);
  return canonical === "super_admin" || canonical === "ho_admin" || canonical === "ho_staff";
}

export const EXPENSE_CATEGORIES = [
  { value: "Rent", labelMl: "വാടക (Rent)" },
  { value: "Paper/Ink", labelMl: "പേപ്പർ & മഷി (Paper/Ink)" },
  { value: "Electricity", labelMl: "വൈദ്യുതി ബിൽ (Electricity)" },
  { value: "Salary", labelMl: "സ്റ്റാഫ് ശമ്പളം (Salary)" },
  { value: "Internet/Phone", labelMl: "ഇന്റർനെറ്റ് & ഫോൺ (Internet/Phone)" },
  { value: "PVC/Print Materials", labelMl: "പ്രിന്റിംഗ് സാമഗ്രികൾ (Print Stock)" },
  { value: "Gateway Charges", labelMl: "പേയ്മെന്റ് ഗേറ്റ്‌വേ ചാർജ് (Gateway Fee)" },
  { value: "Commission Payout", labelMl: "കമ്മീഷൻ പേഔട്ട് (Commission)" },
  { value: "Maintenance", labelMl: "മെയിന്റനൻസ് (Maintenance)" },
  { value: "Other", labelMl: "മറ്റുള്ളവ (Other)" },
];

export const SERVICE_CATEGORIES_LIST = [
  "e-District & Certificates",
  "K-SMART (LSGD)",
  "Revenue & Land",
  "UTI PAN Services",
  "Passport / Aadhaar / Voter",
  "Ration Card",
  "MVD / Parivahan",
  "Utility Bills",
  "Black & White Printing",
  "Color Printing",
  "Photocopy & Scanning",
  "Photo Print & Lamination",
  "ID Card Printing",
  "Document & Online Form Assistance",
];

export const APPLICATION_STATUS_LIST = [
  "New",
  "Documents Pending",
  "Ready for Submission",
  "Submitted",
  "Processing",
  "On Hold",
  "Approved",
  "Rejected",
  "Completed",
  "Cancelled",
] as const;
