import React from "react";
import { SaaSAuthProvider } from "@/components/dashboard/SaaSAuthProvider";
import DashboardShell from "@/components/dashboard/DashboardShell";

export const metadata = {
  title: "Digital Gramam SaaS Dashboard | Multi-Tenant CSC Operations",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SaaSAuthProvider>
      <DashboardShell>{children}</DashboardShell>
    </SaaSAuthProvider>
  );
}
