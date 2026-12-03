// Multi-Channel Notification Dispatcher (In-App + Approved Email/SMS/WhatsApp Adapters)
// Never hardcodes provider keys — activates external channels strictly when env credentials exist.

export type NotificationEventCode =
  | "TOKEN_GENERATED"
  | "TOKEN_CALLED"
  | "PAYMENT_SUCCESS"
  | "PAYMENT_FAILED"
  | "DOCUMENTS_PENDING"
  | "APPLICATION_SUBMITTED"
  | "APPLICATION_STATUS_CHANGED"
  | "PAN_COMPLETED"
  | "FRANCHISE_RENEWAL_REMINDER"
  | "COMMISSION_SETTLED";

export interface NotificationChannelStatus {
  inApp: boolean;
  email: boolean;
  sms: boolean;
  whatsapp: boolean;
}

export function getNotificationChannelStatus(): NotificationChannelStatus {
  return {
    inApp: true,
    email: Boolean(process.env.EMAIL_PROVIDER_API_KEY),
    sms: Boolean(process.env.SMS_PROVIDER_API_KEY && process.env.SMS_DLT_SENDER_ID),
    whatsapp: Boolean(
      process.env.WHATSAPP_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID
    ),
  };
}

export function buildNotificationMessage(params: {
  eventCode: NotificationEventCode;
  lang?: "en" | "ml";
  vars: Record<string, string | number>;
}): { title: string; message: string } {
  const { eventCode, vars } = params;
  const ml = (params.lang ?? "ml") === "ml";

  switch (eventCode) {
    case "TOKEN_GENERATED":
      return {
        title: ml ? `ടോക്കൺ ലഭിച്ചു: ${vars.token}` : `Token Generated: ${vars.token}`,
        message: ml
          ? `നിങ്ങളുടെ ടോക്കൺ നമ്പർ ${vars.token} (കൗണ്ടർ: ${vars.counter || "C1"}) ജനറേറ്റ് ചെയ്തു.`
          : `Your token ${vars.token} (Counter: ${vars.counter || "C1"}) has been generated.`,
      };
    case "TOKEN_CALLED":
      return {
        title: ml ? `ടോക്കൺ ${vars.token} വിളിക്കുന്നു` : `Now Serving Token ${vars.token}`,
        message: ml
          ? `ദയവായി കൗണ്ടർ ${vars.counter || "C1"}-ലേക്ക് എത്തുക.`
          : `Please proceed to Counter ${vars.counter || "C1"}.`,
      };
    case "PAYMENT_SUCCESS":
      return {
        title: ml ? `പേയ്മെന്റ് വിജയകരം (₹${vars.amount})` : `Payment Verified (₹${vars.amount})`,
        message: ml
          ? `രസീത് നമ്പർ: ${vars.receiptNo || "N/A"}. ഡിജിറ്റൽ ഗ്രാമം തിരഞ്ഞെടുത്തതിന് നന്ദി.`
          : `Receipt No: ${vars.receiptNo || "N/A"}. Thank you for choosing DIGITAL GRAMAM.`,
      };
    case "PAN_COMPLETED":
      return {
        title: ml ? "പാൻ അപേക്ഷ പൂർത്തിയായി" : "PAN Application Completed",
        message: ml
          ? `നിങ്ങളുടെ പാൻ അപേക്ഷ (${vars.appNo}) പൂർത്തിയായി (Ack: ${vars.ackNo || "N/A"}).`
          : `Your PAN application (${vars.appNo}) is completed (Ack: ${vars.ackNo || "N/A"}).`,
      };
    case "COMMISSION_SETTLED":
      return {
        title: ml ? `കമ്മീഷൻ സെറ്റിൽമെന്റ് പൂർത്തിയായി` : `Commission Settlement Paid`,
        message: ml
          ? `സെറ്റിൽമെന്റ് ${vars.settlementNo} (₹${vars.amount}) UTR: ${vars.utr || "N/A"}.`
          : `Settlement ${vars.settlementNo} (₹${vars.amount}) paid via ref ${vars.utr || "N/A"}.`,
      };
    default:
      return {
        title: ml ? `സ്റ്റാറ്റസ് അപ്‌ഡേറ്റ് (${vars.ref || ""})` : `Status Update (${vars.ref || ""})`,
        message: ml
          ? `നിങ്ങളുടെ അപേക്ഷയുടെ സ്റ്റാറ്റസ് '${vars.status || ""}' ആയി അപ്‌ഡേറ്റ് ചെയ്തു.`
          : `Your application status has been updated to '${vars.status || ""}'.`,
      };
  }
}
