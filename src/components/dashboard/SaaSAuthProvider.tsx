"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { normalizeRole } from "@/lib/saas/rbac";
import type { CanonicalRole, Center, SaaSProfile } from "@/types/saas";

interface SaaSAuthContextValue {
  userId: string | null;
  email: string | null;
  profile: SaaSProfile | null;
  role: CanonicalRole | null;
  center: Center | null;
  loading: boolean;
  refreshAuth: () => Promise<void>;
  signOut: () => Promise<void>;
}

const SaaSAuthContext = createContext<SaaSAuthContextValue>({
  userId: null,
  email: null,
  profile: null,
  role: null,
  center: null,
  loading: true,
  refreshAuth: async () => {},
  signOut: async () => {},
});

export function SaaSAuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<SaaSProfile | null>(null);
  const [role, setRole] = useState<CanonicalRole | null>(null);
  const [center, setCenter] = useState<Center | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    if (!supabase) {
      setLoading(false);
      return;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setUserId(null);
      setEmail(null);
      setProfile(null);
      setRole(null);
      setCenter(null);
      setLoading(false);
      return;
    }

    setUserId(user.id);
    setEmail(user.email || null);

    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    const typedProfile = (profileData as SaaSProfile) || null;
    setProfile(typedProfile);

    const normalized = normalizeRole(typedProfile?.role);
    setRole(normalized);

    const assignedCenterId = typedProfile?.center_id || null;
    if (assignedCenterId) {
      const { data: centerData } = await supabase
        .from("centers")
        .select("*")
        .eq("id", assignedCenterId)
        .single();
      setCenter((centerData as Center) || null);
    } else if (normalized === "franchise_owner") {
      // Fallback: check if user is assigned as owner_id in centers
      const { data: ownedCenter } = await supabase
        .from("centers")
        .select("*")
        .eq("owner_id", user.id)
        .limit(1)
        .maybeSingle();
      setCenter((ownedCenter as Center) || null);
    } else {
      setCenter(null);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    refreshAuth();
    const supabase = createClient();
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      refreshAuth();
    });
    return () => subscription.unsubscribe();
  }, [refreshAuth]);

  const signOut = useCallback(async () => {
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    setUserId(null);
    setProfile(null);
    setRole(null);
    setCenter(null);
    router.push("/login");
    router.refresh();
  }, [router]);

  return (
    <SaaSAuthContext.Provider
      value={{ userId, email, profile, role, center, loading, refreshAuth, signOut }}
    >
      {children}
    </SaaSAuthContext.Provider>
  );
}

export function useSaaSAuth() {
  return useContext(SaaSAuthContext);
}
