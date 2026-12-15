# One Line Journal

「ひとこと日記」というアプリを作ってください。



- メールアドレスでログインできる（Supabase Auth）

- 日記を書いて保存できる（Supabase のテーブル）

- 保存すると、AI（OpenAI の API）が日記に一言コメントを返す

- 有料プラン（Stripe のサブスク、月500円）に入ると、AI のコメントが月100回まで使える。無料は月5回

- Web ブラウザで使えて、スマホアプリ（Expo）でも使える



API キーや秘密の値は、あとで自分で入れます。置き場所だけ用意してください。

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/f2ef40bd-fb97-49bd-a0e1-ed50906a1752).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
