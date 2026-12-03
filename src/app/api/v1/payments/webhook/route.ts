import { NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { apiError, apiOk } from "@/server/auth/authorize";
import { verifyRazorpayWebhookSignature } from "@/server/integrations/razorpay.adapter";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") || "";
  const eventId = request.headers.get("x-razorpay-event-id") || `evt_${Date.now()}`;

  const valid = verifyRazorpayWebhookSignature({ rawBody, signature });
  if (!valid) {
    return apiError("INVALID_WEBHOOK_SIGNATURE", "Webhook signature verification failed.", 401);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return apiError("CONFIG_ERROR", "Server service role key not configured.", 500);
  }

  const payload = JSON.parse(rawBody) as {
    event?: string;
    payload?: { payment?: { entity?: { id?: string; order_id?: string; status?: string } } };
  };

  const supabase = createClient(url, serviceKey, { auth: { persistSession: false } });

  // Deduplicate webhook replay via UNIQUE(provider, event_id)
  const { error: insertEvtErr } = await supabase.from("payment_gateway_events").insert([
    {
      provider: "razorpay",
      event_id: eventId,
      event_type: payload.event || "unknown",
      signature_valid: true,
      payload,
      processed_at: new Date().toISOString(),
    },
  ]);

  if (insertEvtErr && insertEvtErr.code === "23505") {
    return apiOk({ status: "duplicate_event_ignored", eventId });
  }

  const entity = payload.payload?.payment?.entity;
  if (payload.event === "payment.captured" && entity?.order_id && entity?.id) {
    await supabase
      .from("payments")
      .update({
        status: "Success",
        gateway_payment_id: entity.id,
        verified_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("gateway_order_id", entity.order_id)
      .neq("status", "Success");
  } else if (payload.event === "payment.failed" && entity?.order_id) {
    await supabase
      .from("payments")
      .update({
        status: "Failed",
        updated_at: new Date().toISOString(),
      })
      .eq("gateway_order_id", entity.order_id)
      .eq("status", "Pending");
  }

  return apiOk({ received: true, eventId });
}
