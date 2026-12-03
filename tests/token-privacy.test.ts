import { describe, expect, it } from "vitest";
import {
  formatDailyTokenNumber,
  projectTokenForPublicDisplay,
  resolveTokenAction,
} from "@/server/services/token.service";
import type { PanToken } from "@/types/saas";

describe("PAN Token Queue Sequence & Public TV Display Privacy", () => {
  it("formats franchise daily tokens cleanly", () => {
    expect(formatDailyTokenNumber("P", 1)).toBe("P-001");
    expect(formatDailyTokenNumber("S", 42)).toBe("S-042");
  });

  it("enforces valid staff queue transitions (call, recall, start, complete, skip, cancel)", () => {
    expect(resolveTokenAction("Waiting", "call")).toEqual({ nextStatus: "Called" });
    expect(resolveTokenAction("Called", "recall")).toEqual({
      nextStatus: "Called",
      incrementRecall: true,
    });
    expect(resolveTokenAction("Called", "start")).toEqual({ nextStatus: "Processing" });
    expect(resolveTokenAction("Processing", "complete")).toEqual({ nextStatus: "Completed" });
    expect("error" in resolveTokenAction("Completed", "cancel")).toBe(true);
  });

  it("strips ALL sensitive customer PII from public TV display payloads", () => {
    const fullToken: PanToken = {
      id: "tok-1",
      franchise_id: "fran-1",
      token_date: "2026-12-03",
      sequence_no: 7,
      token_number: "P-007",
      customer_id: "cust-99",
      customer_name: "SENSITIVE TEST NAME",
      customer_mobile: "9999988888",
      pan_service_type: "New PAN (Form 93)",
      pan_application_id: "pan-1",
      counter_code: "C2",
      status: "Called",
      recall_count: 1,
      called_at: "2026-12-03T10:00:00Z",
      created_at: "2026-12-03T09:50:00Z",
    };

    const publicItem = projectTokenForPublicDisplay(fullToken) as unknown as Record<string, unknown>;
    expect(publicItem.token_number).toBe("P-007");
    expect(publicItem.counter_code).toBe("C2");
    expect(publicItem.customer_name).toBeUndefined();
    expect(publicItem.customer_mobile).toBeUndefined();
    expect(publicItem.customer_id).toBeUndefined();
    expect(publicItem.pan_application_id).toBeUndefined();
  });
});
