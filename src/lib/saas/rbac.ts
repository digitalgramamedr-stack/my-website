import type { SaaSRole } from "@/types/saas";

export const SAAS_ROLES: SaaSRole[] = [
  "super_admin",
  "ho_staff",
  "franchise_owner",
  "center_staff",
  "accountant",
];

export const ROLE_META: Record<
  SaaSRole,
  { labelEn: string; labelMl: string; badgeClass: string; defaultHome: string }
> = {
  super_admin: {
    labelEn: "Super Admin (HQ)",
    labelMl: "സൂപ്പർ അഡ്മിൻ (HQ)",
    badgeClass: "bg-amber-100 text-amber-900 border-amber-300",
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
  center_staff: {
    labelEn: "Center Staff",
    labelMl: "സെന്റർ സ്റ്റാഫ്",
    badgeClass: "bg-sky-100 text-sky-900 border-sky-300",
    defaultHome: "/dashboard/center/applications",
  },
  accountant: {
    labelEn: "Accountant",
    labelMl: "അക്കൗണ്ടന്റ്",
    badgeClass: "bg-purple-100 text-purple-900 border-purple-300",
    defaultHome: "/dashboard/accounts",
  },
};

export function normalizeRole(rawRole?: string | null): SaaSRole | null {
  if (!rawRole) return null;
  if (rawRole === "admin") return "super_admin";
  if (rawRole === "partner") return "franchise_owner";
  if (SAAS_ROLES.includes(rawRole as SaaSRole)) {
    return rawRole as SaaSRole;
  }
  return null;
}

export function getDefaultDashboardPath(role: SaaSRole | null): string {
  if (!role) return "/";
  return ROLE_META[role].defaultHome;
}

export function canAccessRoute(role: SaaSRole | null, pathname: string): boolean {
  if (!role) return false;
  if (role === "super_admin") return true;

  if (pathname === "/dashboard" || pathname === "/dashboard/") {
    return true;
  }

  // HQ Routes
  if (pathname.startsWith("/dashboard/hq")) {
    if (pathname.startsWith("/dashboard/hq/audit-logs")) {
      return false; // Strictly super_admin only
    }
    if (pathname.startsWith("/dashboard/hq/users")) {
      return false; // Strictly super_admin only
    }
    if (pathname.startsWith("/dashboard/hq/wallet-approvals")) {
      return role === "accountant"; // super_admin already returned true above
    }
    return role === "ho_staff";
  }

  // Accounts & Financial Reports — STRICTLY NO center_staff!
  if (pathname.startsWith("/dashboard/accounts")) {
    return role === "franchise_owner" || role === "accountant";
  }

  // Center Wallet — franchise_owner, ho_staff, super_admin (NOT center_staff)
  if (pathname.startsWith("/dashboard/center/wallet")) {
    return role === "franchise_owner" || role === "ho_staff";
  }

  // Center Staff Management
  if (pathname.startsWith("/dashboard/center/staff")) {
    return role === "franchise_owner" || role === "ho_staff";
  }

  // Center Online Services, Portals, CRM & Service Applications
  if (
    pathname.startsWith("/dashboard/center/online-services") ||
    pathname.startsWith("/dashboard/center/portals") ||
    pathname.startsWith("/dashboard/center/customers") ||
    pathname.startsWith("/dashboard/center/applications")
  ) {
    return (
      role === "franchise_owner" ||
      role === "center_staff" ||
      role === "ho_staff"
    );
  }

  // Center Dashboard Overview (contains revenue & wallet)
  if (pathname.startsWith("/dashboard/center")) {
    return role === "franchise_owner" || role === "ho_staff";
  }

  return false;
}

export function isCenterScopedRole(role: SaaSRole | null): boolean {
  return role === "franchise_owner" || role === "center_staff";
}

export function isHQRole(role: SaaSRole | null): boolean {
  return role === "super_admin" || role === "ho_staff";
}

export const EXPENSE_CATEGORIES = [
  { value: "Rent", labelMl: "വാടക (Rent)" },
  { value: "Paper/Ink", labelMl: "പേപ്പർ & മഷി (Paper/Ink)" },
  { value: "Electricity", labelMl: "വൈദ്യുതി ബിൽ (Electricity)" },
  { value: "Salary", labelMl: "സ്റ്റാഫ് ശമ്പളം (Salary)" },
  { value: "Internet/Phone", labelMl: "ഇന്റർനെറ്റ് & ഫോൺ (Internet/Phone)" },
  { value: "PVC/Print Materials", labelMl: "പ്രിന്റിംഗ് സാമഗ്രികൾ (Print Stock)" },
  { value: "Maintenance", labelMl: "മെയിന്റനൻസ് (Maintenance)" },
  { value: "Other", labelMl: "മറ്റുള്ളവ (Other)" },
];

export const SERVICE_CATEGORIES_LIST = [
  "K-Smart",
  "Revenue",
  "PAN",
  "DTP",
  "PVC ID Cards",
  "Passport / Identity",
  "Ration Card",
  "MVD / Parivahan",
  "Education / Scholarship",
  "Utility / Bills",
  "DigiPrint",
];
