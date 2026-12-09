import { NextResponse } from "next/server";

// Forwards quote requests by email through Resend. Needs these env vars in Vercel:
//   RESEND_API_KEY  - Resend API key
//   QUOTE_TO_EMAIL  - where Dan wants leads delivered
//   QUOTE_FROM_EMAIL - sender on a domain verified in Resend
// If any is missing, or Resend rejects the send, the visitor is told to call
// instead of being shown a false "sent" message.
const MAX_FIELD = 2000;

function clean(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim().slice(0, MAX_FIELD) : "";
}

function back(request: Request, flag: "sent" | "error") {
  return NextResponse.redirect(new URL(`/?${flag}=1#quote`, request.url), 303);
}

export async function POST(request: Request) {
  const data = await request.formData();

  // Honeypot: silently drop bot submissions.
  if (data.get("website")) return back(request, "sent");

  const name = clean(data.get("name"));
  const phone = clean(data.get("phone"));
  const email = clean(data.get("email"));
  const address = clean(data.get("address"));
  const message = clean(data.get("message"));

  if (!name || (!phone && !email)) return back(request, "error");

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.QUOTE_TO_EMAIL;
  const from = process.env.QUOTE_FROM_EMAIL;
  if (!apiKey || !to || !from) {
    console.error("[oak-valley-curbing quote] email delivery not configured");
    return back(request, "error");
  }

  const lines = [
    `Name: ${name}`,
    `Phone: ${phone || "-"}`,
    `Email: ${email || "-"}`,
    `Project address: ${address || "-"}`,
    "",
    message || "(no message)",
  ];

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to,
        reply_to: email || undefined,
        subject: `New quote request: ${name}`,
        text: lines.join("\n"),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      console.error("[oak-valley-curbing quote] resend status", res.status);
      return back(request, "error");
    }
  } catch (err) {
    console.error("[oak-valley-curbing quote] send failed", err);
    return back(request, "error");
  }

  return back(request, "sent");
}
