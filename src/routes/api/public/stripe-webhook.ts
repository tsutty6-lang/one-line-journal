import { createFileRoute } from "@tanstack/react-router";

async function verify(payload: string, header: string, secret: string): Promise<boolean> {
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]));
  const t = parts["t"];
  const v1 = parts["v1"];
  if (!t || !v1) return false;
  if (Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${t}.${payload}`));
  const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (hex.length !== v1.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ v1.charCodeAt(i);
  return diff === 0;
}

type Sub = { id: string; customer: string; status: string; current_period_end?: number; metadata?: Record<string, string> };

export const Route = createFileRoute("/api/public/stripe-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["STRIPE_WEBHOOK_SECRET"];
        const header = request.headers.get("stripe-signature");
        const payload = await request.text();
        if (!secret || !header || !(await verify(payload, header, secret))) {
          return new Response("invalid signature", { status: 400 });
        }
        const event = JSON.parse(payload) as { type: string; data: { object: Sub } };
        if (event.type.startsWith("customer.subscription.")) {
          const sub = event.data.object;
          const userId = sub.metadata?.["user_id"];
          if (userId) {
            const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
            await supabaseAdmin.from("subscriptions").upsert({
              user_id: userId,
              status: event.type === "customer.subscription.deleted" ? "canceled" : sub.status,
              stripe_customer_id: sub.customer,
              stripe_subscription_id: sub.id,
              current_period_end: sub.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : null,
              updated_at: new Date().toISOString(),
            });
          }
        }
        return new Response("ok");
      },
    },
  },
});
