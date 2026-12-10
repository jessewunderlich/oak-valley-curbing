import { NextResponse } from "next/server";

// Forwards quote requests by email through Resend. Needs these env vars in Vercel:
//   RESEND_API_KEY   - Resend API key
//   QUOTE_TO_EMAIL   - where Dan wants leads delivered
//   QUOTE_FROM_EMAIL - sender on a domain verified in Resend
// If any is missing, or Resend rejects the send, the visitor is told to call
// instead of being shown a false "sent" message.
const MAX_FIELD = 2000;

function clean(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim().slice(0, MAX_FIELD) : "";
}

// One-line text for subjects: strips CR/LF and other control characters.
function oneLine(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, 80);
}

const EMAIL_RE = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

// Best-effort limiter. Serverless instances do not share memory, so this only
// slows a bot hitting one warm instance. Real protection is Cloudflare
// Turnstile or a Vercel Firewall rate-limit rule (an account-side setting).
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 500) {
    for (const [key, times] of hits) {
      if (times.every((t) => now - t >= WINDOW_MS)) hits.delete(key);
    }
  }
  return recent.length > MAX_PER_WINDOW;
}

// People take a few seconds to fill the form. The page stamps it with the
// time it loaded; instant submissions are bots.
const MIN_FILL_MS = 3000;

function back(request: Request, flag: "sent" | "error") {
  return NextResponse.redirect(new URL(`/?${flag}=1#quote`, request.url), 303);
}

export async function POST(request: Request) {
  const data = await request.formData();

  // Honeypot: silently drop bot submissions.
  if (data.get("website")) return back(request, "sent");

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return back(request, "error");

  const loadedAt = Number(clean(data.get("loadedAt")));
  if (!Number.isFinite(loadedAt) || Date.now() - loadedAt < MIN_FILL_MS) {
    return back(request, "error");
  }

  const name = clean(data.get("name"));
  const phone = clean(data.get("phone"));
  const email = clean(data.get("email"));
  const address = clean(data.get("address"));
  const message = clean(data.get("message"));

  if (!name || (!phone && !email)) return back(request, "error");
  if (email && !EMAIL_RE.test(email)) return back(request, "error");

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
        subject: `New quote request: ${oneLine(name)}`,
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
