"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSaaSAuth } from "@/components/dashboard/SaaSAuthProvider";
import { getDefaultDashboardPath } from "@/lib/saas/rbac";

export default function DashboardRootRedirectPage() {
  const router = useRouter();
  const { role, loading } = useSaaSAuth();

  useEffect(() => {
    if (!loading && role) {
      router.replace(getDefaultDashboardPath(role));
    }
  }, [loading, role, router]);

  return (
    <div className="py-16 text-center text-sm font-bold text-slate-500">
      Redirecting to your role dashboard...
    </div>
  );
}
