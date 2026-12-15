import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canUseAi, isProStatus, monthlyLimit, startOfMonthUtc } from "./plan";

export const getDiaryHome = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [{ data: diaries }, { data: sub }, { count }] = await Promise.all([
      supabase
        .from("diaries")
        .select("id, content, ai_comment, created_at")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase.from("subscriptions").select("status").eq("user_id", userId).maybeSingle(),
      supabase
        .from("diaries")
        .select("id", { count: "exact", head: true })
        .not("ai_comment", "is", null)
        .gte("created_at", startOfMonthUtc(new Date())),
    ]);
    const status = sub?.status ?? null;
    return {
      diaries: diaries ?? [],
      isPro: isProStatus(status),
      used: count ?? 0,
      limit: monthlyLimit(status),
    };
  });

export const saveDiary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ content: z.string().trim().min(1).max(2000) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: row, error } = await supabase
      .from("diaries")
      .insert({ content: data.content, user_id: userId })
      .select("id")
      .single();
    if (error || !row) throw new Error("保存できませんでした");

    const [{ data: sub }, { count }] = await Promise.all([
      supabase.from("subscriptions").select("status").eq("user_id", userId).maybeSingle(),
      supabase
        .from("diaries")
        .select("id", { count: "exact", head: true })
        .not("ai_comment", "is", null)
        .gte("created_at", startOfMonthUtc(new Date())),
    ]);
    if (!canUseAi(count ?? 0, sub?.status)) return { aiComment: null, reason: "limit" as const };

    const { getAiComment } = await import("./ai.server");
    const comment = await getAiComment(data.content);
    if (!comment) return { aiComment: null, reason: "ai_error" as const };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("diaries").update({ ai_comment: comment }).eq("id", row.id).eq("user_id", userId);
    return { aiComment: comment, reason: null };
  });

export const createCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ origin: z.string().url() }).parse(d))
  .handler(async ({ data, context }) => {
    const key = process.env["STRIPE_SECRET_KEY"];
    const price = process.env["STRIPE_PRICE_ID"];
    if (!key || !price) return { url: null, error: "決済の設定がまだ完了していません" };
    const body = new URLSearchParams({
      mode: "subscription",
      "line_items[0][price]": price,
      "line_items[0][quantity]": "1",
      client_reference_id: context.userId,
      "subscription_data[metadata][user_id]": context.userId,
      success_url: `${data.origin}/diary?upgraded=1`,
      cancel_url: `${data.origin}/diary`,
    });
    const email = context.claims["email"];
    if (typeof email === "string") body.set("customer_email", email);
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    const json = (await res.json()) as { url?: string };
    if (!res.ok || !json.url) {
      console.error("Stripe checkout error", json);
      return { url: null, error: "決済ページを開けませんでした" };
    }
    return { url: json.url, error: null };
  });
