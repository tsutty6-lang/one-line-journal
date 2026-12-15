import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ひとこと日記 — AIがひとことコメントをくれる日記" },
      { name: "description", content: "日記を書くと、AIがやさしく一言コメントを返してくれます。" },
      { property: "og:title", content: "ひとこと日記" },
      { property: "og:description", content: "日記を書くと、AIがやさしく一言コメントを返してくれます。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main className="paper flex min-h-screen items-center justify-center px-6">
      <div className="max-w-lg text-center">
        <p className="text-sm tracking-[0.3em] text-muted-foreground">HITOKOTO NIKKI</p>
        <h1 className="mt-4 font-serif text-5xl leading-tight">ひとこと日記</h1>
        <p className="mt-6 font-serif text-lg leading-relaxed text-muted-foreground">
          今日のことを書いて保存すると、
          <br />
          AIがそっと一言、返してくれます。
        </p>
        <div className="mt-10 flex justify-center gap-3">
          <Button asChild size="lg"><Link to="/diary">日記を書く</Link></Button>
          <Button asChild size="lg" variant="outline"><Link to="/auth">ログイン</Link></Button>
        </div>
        <p className="mt-8 text-xs text-muted-foreground">無料：AIコメント月5回 ／ 有料（月500円）：月100回</p>
      </div>
    </main>
  );
}
