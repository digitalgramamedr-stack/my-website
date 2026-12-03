import { NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { apiError, apiOk } from "@/server/auth/authorize";
import { projectTokenForPublicDisplay } from "@/server/services/token.service";
import type { PanToken } from "@/types/saas";

/**
 * PUBLIC FULL-SCREEN TV LIVE TOKEN DISPLAY ENDPOINT
 * STRICT PRIVACY: Returns ONLY sanitized { id, token_number, counter_code, status, called_at, updated_at }.
 * NEVER returns customer names, mobile numbers, PAN details, or fees!
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ franchiseCode: string }> }
) {
  const { franchiseCode } = await context.params;
  const cleanCode = decodeURIComponent(franchiseCode || "").trim().toUpperCase();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return apiError("CONFIG_ERROR", "Supabase not configured.", 500);
  }

  const supabase = createClient(url, key, { auth: { persistSession: false } });

  // Resolve franchise/center by code
  const { data: center } = await supabase
    .from("centers")
    .select("id, center_code, center_name, district")
    .ilike("center_code", cleanCode)
    .maybeSingle();

  if (!center) {
    return apiError("FRANCHISE_NOT_FOUND", `Franchise code '${cleanCode}' not found.`, 404);
  }

  const todayISO = new Date().toISOString().slice(0, 10);
  const { data: tokens } = await supabase
    .from("pan_tokens")
    .select("id, token_number, counter_code, status, called_at, started_at, completed_at, created_at, sequence_no")
    .eq("franchise_id", center.id)
    .eq("token_date", todayISO)
    .order("sequence_no", { ascending: true });

  const safeTokens = ((tokens as PanToken[]) || []).map(projectTokenForPublicDisplay);

  return apiOk({
    franchise: {
      code: center.center_code,
      name: center.center_name,
      district: center.district,
    },
    date: todayISO,
    nowServing: safeTokens.filter((t) => t.status === "Called" || t.status === "Processing"),
    upNext: safeTokens.filter((t) => t.status === "Waiting").slice(0, 10),
    recentlyCompleted: safeTokens
      .filter((t) => t.status === "Completed")
      .slice(-6)
      .reverse(),
  });
}
