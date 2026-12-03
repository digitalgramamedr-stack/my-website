import { describe, expect, it } from "vitest";
import {
  canAccessRoute,
  hasPermission,
  normalizeRole,
  CANONICAL_ROLES,
} from "@/lib/saas/rbac";
import { enforceFranchiseScope, type ServerAuthContext } from "@/server/auth/authorize";

describe("8-Role RBAC & Multi-Tenant Franchise Isolation", () => {
  it("supports all 8 canonical roles and maps legacy aliases cleanly", () => {
    expect(CANONICAL_ROLES).toHaveLength(8);
    expect(normalizeRole("admin")).toBe("super_admin");
    expect(normalizeRole("partner")).toBe("franchise_owner");
    expect(normalizeRole("center_staff")).toBe("franchise_staff");
    expect(normalizeRole("ho_admin")).toBe("ho_admin");
    expect(normalizeRole("franchise_manager")).toBe("franchise_manager");
    expect(normalizeRole("customer")).toBe("customer");
  });

  it("blocks franchise_staff and customer from accounting, HQ settings, and commissions", () => {
    expect(canAccessRoute("franchise_staff", "/dashboard/accounts")).toBe(false);
    expect(canAccessRoute("franchise_staff", "/dashboard/hq")).toBe(false);
    expect(canAccessRoute("franchise_staff", "/dashboard/center/commissions")).toBe(false);
    expect(hasPermission("franchise_staff", "accounting.manage")).toBe(false);

    expect(canAccessRoute("customer", "/dashboard/center")).toBe(false);
    expect(canAccessRoute("customer", "/dashboard/hq")).toBe(false);
    expect(canAccessRoute("customer", "/portal")).toBe(true);
  });

  it("allows franchise_owner operational modules + own accounts, but blocks super_admin routes", () => {
    expect(canAccessRoute("franchise_owner", "/dashboard/center/online-services")).toBe(true);
    expect(canAccessRoute("franchise_owner", "/dashboard/center/pan")).toBe(true);
    expect(canAccessRoute("franchise_owner", "/dashboard/center/tokens")).toBe(true);
    expect(canAccessRoute("franchise_owner", "/dashboard/accounts")).toBe(true);
    expect(canAccessRoute("franchise_owner", "/dashboard/hq/users")).toBe(false);
    expect(canAccessRoute("franchise_owner", "/dashboard/hq/settings")).toBe(false);
  });

  it("enforces strict cross-franchise isolation for center-scoped roles", () => {
    const franchiseAOwner: ServerAuthContext = {
      userId: "user-a",
      email: "ownerA@test.digitalgramam.in",
      fullName: "Test Owner A",
      role: "franchise_owner",
      franchiseId: "11111111-1111-1111-1111-111111111111",
      organizationId: "org-1",
    };

    // Accessing own franchise -> allowed
    const ownScope = enforceFranchiseScope(
      franchiseAOwner,
      "11111111-1111-1111-1111-111111111111"
    );
    expect("franchiseId" in ownScope && ownScope.franchiseId).toBe(
      "11111111-1111-1111-1111-111111111111"
    );

    // Attempting to access Franchise B -> strictly rejected (403)
    const crossScope = enforceFranchiseScope(
      franchiseAOwner,
      "22222222-2222-2222-2222-222222222222"
    );
    expect("error" in crossScope).toBe(true);
    if ("error" in crossScope) {
      expect(crossScope.error.status).toBe(403);
    }
  });
});
