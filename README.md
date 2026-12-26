# Origami
折り紙作品の閲覧・手順ガイド・AI折り方生成を行う TypeScript アプリです。

## 起動
- Node.js 20+
- `npm install`
- `npm run dev`（Web: http://localhost:5173、API: http://localhost:8787）
- `npm run build`

AI生成には `.env.example` を `.env` にコピーして `OPENAI_API_KEY` を設定してください。キーはサーバー側のみで使用します。未設定時はデモ生成モードです。

## 機能
- 作品ライブラリ、検索、カテゴリ分類
- ステップ式折り方ガイド
- AIによる折り方構成案生成
- 作品JSONエクスポート
- モバイル対応

AI生成手順は未検証の構成案です。実際に折って成立性を確認してください。
