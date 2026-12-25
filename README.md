"# koku-lesson-pwa" 
"" 
"" 
はじめまして
よろしくね!!!!
ありがとう
## セットアップ

```bash
npm install
cp .env.example .env.local   # 値を入れる。 .env.local はコミットしない
npm run dev
```

必要な環境変数は `.env.example` を参照。Firebase と OpenAI の初期化は
モジュール読み込み時ではなく実際に使うタイミングで行うため、
環境変数が無い状態でも `npm run build` は通る。ただしその成果物では
ログインや授業案生成は動かず、設定不足のエラー表示になる。
`NEXT_PUBLIC_` 変数はビルド時に埋め込まれるので、本番デプロイ前に
Vercel 側に環境変数が揃っていることを確認し、設定後は再デプロイすること。
