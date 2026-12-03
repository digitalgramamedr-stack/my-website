# DIGITAL GRAMAM — REST API Reference (`/api/v1/*`)

All endpoints return a standardized JSON envelope (`{ ok: true, data, meta }` or `{ ok: false, error: { code, message, details } }`) and support both **Web Session Cookies** and **Mobile App `Authorization: Bearer <jwt>`** tokens.

| Endpoint | Methods | Permission | Description |
| :--- | :--- | :--- | :--- |
| `/api/v1/auth/me` | `GET` | Authenticated | Returns authoritative DB role, franchise scope & permission list |
| `/api/v1/pan/applications` | `GET`, `POST`, `PATCH` | `pan.manage` | Create PAN application (Forms 93–96, CR-01/02), capture consent, issue token, enforce 10-status workflow & official ack number |
| `/api/v1/pan/tokens` | `GET`, `POST`, `PATCH` | `tokens.manage` | Atomic daily per-franchise token generation & staff actions (`call`, `recall`, `start`, `complete`, `skip`, `no_show`, `cancel`) |
| `/api/v1/pan/tokens/display/[franchiseCode]` | `GET` | Public (Zero-PII) | Privacy-safe live TV display payload (`token_number`, `counter_code`, `status` ONLY) |
| `/api/v1/payments/create-order` | `POST` | `payments.collect` | Idempotent Razorpay / UPI / QR / Cash payment order with strict Official Fee vs Service Charge separation |
| `/api/v1/payments/verify` | `POST` | `payments.collect` | Constant-time HMAC-SHA256 Razorpay verification, automatic receipt issuance & idempotent commission ledger posting |
| `/api/v1/payments/webhook` | `POST` | Razorpay HMAC | Replay-protected webhook receiver (`payment.captured`, `payment.failed`) |
| `/api/v1/commissions/preview` | `POST` | `commissions.view` | Server-side commission & refund reversal preview calculator |
| `/api/chat` | `POST` | Public | Built-in bilingual AI assistant chatbot |
