import type { PanToken, PublicTokenDisplayItem, TokenStatus } from "@/types/saas";

export type TokenAction =
  | "call"
  | "recall"
  | "skip"
  | "start"
  | "complete"
  | "cancel"
  | "no_show";

export function formatDailyTokenNumber(prefix: string, sequenceNo: number): string {
  const cleanPrefix = (prefix || "P").trim().toUpperCase().slice(0, 3);
  return `${cleanPrefix}-${String(sequenceNo).padStart(3, "0")}`;
}

export function resolveTokenAction(
  currentStatus: TokenStatus,
  action: TokenAction
): { nextStatus: TokenStatus; incrementRecall?: boolean } | { error: string } {
  switch (action) {
    case "call":
      if (currentStatus !== "Waiting" && currentStatus !== "Skipped") {
        return { error: `Cannot call a token in '${currentStatus}' status.` };
      }
      return { nextStatus: "Called" };
    case "recall":
      if (currentStatus !== "Called") {
        return { error: "Only a 'Called' token can be recalled." };
      }
      return { nextStatus: "Called", incrementRecall: true };
    case "start":
      if (currentStatus !== "Called" && currentStatus !== "Waiting") {
        return { error: `Cannot start processing from '${currentStatus}'.` };
      }
      return { nextStatus: "Processing" };
    case "complete":
      if (currentStatus !== "Processing" && currentStatus !== "Called") {
        return { error: `Cannot complete a token from '${currentStatus}'.` };
      }
      return { nextStatus: "Completed" };
    case "skip":
      if (currentStatus !== "Waiting" && currentStatus !== "Called") {
        return { error: `Cannot skip a token in '${currentStatus}' status.` };
      }
      return { nextStatus: "Skipped" };
    case "no_show":
      if (currentStatus !== "Called" && currentStatus !== "Waiting") {
        return { error: `Cannot mark No Show from '${currentStatus}'.` };
      }
      return { nextStatus: "No Show" };
    case "cancel":
      if (currentStatus === "Completed") {
        return { error: "Completed tokens cannot be cancelled." };
      }
      return { nextStatus: "Cancelled" };
    default:
      return { error: "Unsupported token action." };
  }
}

/**
 * STRICT PRIVACY PROJECTION FOR PUBLIC TV / MONITOR DISPLAY.
 * Strips customer names, mobile numbers, PAN details, and fees so NO sensitive
 * PII is ever exposed on public lobby screens.
 */
export function projectTokenForPublicDisplay(token: PanToken): PublicTokenDisplayItem {
  return {
    id: token.id,
    token_number: token.token_number,
    counter_code: token.counter_code || "C1",
    status: token.status,
    called_at: token.called_at || null,
    updated_at: token.completed_at || token.started_at || token.called_at || token.created_at,
  };
}
