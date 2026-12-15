import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { createCheckout, getDiaryHome, saveDiary } from "@/lib/diary.functions";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const homeQuery = queryOptions({ queryKey: ["diary-home"], queryFn: () => getDiaryHome() });

export const Route = createFileRoute("/_authenticated/diary")({
  head: () => ({
    meta: [
      { title: "わたしの日記 | ひとこと日記" },
      { name: "description", content: "今日の日記と、AIからのひとこと" },
      { property: "og:title", content: "わたしの日記 | ひとこと日記" },
      { property: "og:description", content: "今日の日記と、AIからのひとこと" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(homeQuery),
  errorComponent: () => <p className="p-8">読み込めませんでした。再読み込みしてください。</p>,
  notFoundComponent: () => <p className="p-8">見つかりません</p>,
  component: DiaryPage,
});

function DiaryPage() {
  const { data } = useSuspenseQuery(homeQuery);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [content, setContent] = useState("");
  const save = useServerFn(saveDiary);
  const checkout = useServerFn(createCheckout);

  const saveMut = useMutation({
    mutationFn: save,
    onSuccess: (r) => {
      setContent("");
      if (r.reason === "limit") toast.info("今月のAIコメントは上限に達しました。日記は保存されています。");
      else if (r.reason === "ai_error") toast.warning("日記は保存しましたが、AIのコメントを取得できませんでした。");
      else toast.success("保存しました");
      qc.invalidateQueries({ queryKey: ["diary-home"] });
    },
    onError: () => toast.error("保存できませんでした"),
  });

  const upgradeMut = useMutation({
    mutationFn: checkout,
    onSuccess: (r) => {
      if (r.url) window.location.href = r.url;
      else toast.error(r.error ?? "エラー");
    },
  });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <main className="paper min-h-screen px-4 py-10">
      <div className="mx-auto max-w-2xl space-y-8">
        <header className="flex items-center justify-between gap-4">
          <h1 className="font-serif text-3xl">ひとこと日記</h1>
          <Button variant="ghost" size="sm" onClick={signOut}>ログアウト</Button>
        </header>

        <section className="rounded-2xl border bg-card p-6 shadow-soft">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (content.trim()) saveMut.mutate({ data: { content } });
            }}
            className="space-y-4"
          >
            <Textarea
              aria-label="今日の日記"
              placeholder="今日はどんな一日でしたか？"
              rows={5}
              maxLength={2000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="font-serif text-lg"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                今月のAIコメント {data.used} / {data.limit} 回（{data.isPro ? "有料プラン" : "無料プラン"}）
              </p>
              <Button type="submit" disabled={saveMut.isPending || !content.trim()}>
                {saveMut.isPending ? "保存中…" : "保存する"}
              </Button>
            </div>
          </form>
        </section>

        {!data.isPro && (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-accent p-5">
            <p className="text-sm text-accent-foreground">有料プラン（月500円）でAIコメントが月100回まで使えます。</p>
            <Button variant="outline" disabled={upgradeMut.isPending} onClick={() => upgradeMut.mutate({ data: { origin: window.location.origin } })}>
              有料プランに入る
            </Button>
          </section>
        )}

        <ul className="space-y-4">
          {data.diaries.length === 0 && <li className="text-center text-muted-foreground">まだ日記はありません。</li>}
          {data.diaries.map((d) => (
            <li key={d.id} className="rounded-2xl border bg-card p-6">
              <time className="text-xs text-muted-foreground">{new Date(d.created_at).toLocaleString("ja-JP")}</time>
              <p className="mt-2 whitespace-pre-wrap font-serif text-lg leading-relaxed">{d.content}</p>
              {d.ai_comment && (
                <p className="mt-4 border-l-2 border-primary pl-3 text-sm text-primary">💬 {d.ai_comment}</p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
