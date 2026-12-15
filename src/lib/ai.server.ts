// OpenAI に日記を渡して一言コメントをもらう。キーは OPENAI_API_KEY（シークレット）。
export async function getAiComment(content: string): Promise<string | null> {
  const key = process.env["OPENAI_API_KEY"];
  if (!key) {
    console.warn("OPENAI_API_KEY is not set");
    return null;
  }
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env["OPENAI_MODEL"] ?? "gpt-4o-mini",
      max_tokens: 120,
      messages: [
        {
          role: "system",
          content:
            "あなたは温かい聞き手です。ユーザーの日記を読み、日本語で一言（40文字程度）だけ、やさしく共感するコメントを返してください。",
        },
        { role: "user", content },
      ],
    }),
  });
  if (!res.ok) {
    console.error("OpenAI error", res.status, await res.text());
    return null;
  }
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return json.choices?.[0]?.message?.content?.trim() ?? null;
}
