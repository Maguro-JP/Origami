# Origami

折り紙作品の閲覧・手順ガイド・AI折り方生成を行う TypeScript アプリです。

## 必要環境

- Node.js 24.x（package.json の engines に準拠）
- npm

## ローカル起動

```bash
npm install
npm run dev
```

- Web: http://localhost:5173
- API: http://localhost:8787
- API ヘルスチェック: http://localhost:8787/api/health

本番ビルド:

```bash
npm run build
```

## AI生成の設定

.env.example を .env にコピーし、サーバー環境に OPENAI_API_KEY を設定してください。任意で OPENAI_MODEL を指定できます（既定値: gpt-4o-mini）。APIキーをブラウザー側へ配置しないでください。

APIキー未設定時はデモ生成モードで動作します。デモ出力は題材に合わせた実証済みの折り方ではありません。

## Vercelデプロイ

リポジトリをVercelへインポートし、Framework PresetをVite、Build Commandを npm run build、Output Directoryを dist に設定します。リポジトリの vercel.json にも同じ設定を定義しています。

VercelのProject Settings → Environment Variables に OPENAI_API_KEY を登録し、Production（必要に応じてPreview）へ適用して再デプロイしてください。デプロイ後は /api/health を開き、ok: true と aiEnabled: true を確認してください。APIキー未設定では aiEnabled: false となり、AI生成ではなくデモ生成になります。

## 機能

- 作品ライブラリ、検索、カテゴリ分類
- ステップ式折り方ガイド
- AIによる折り方構成案生成
- 紙サイズ・紙厚（0.05〜0.50 mm）の生成条件指定
- 作品JSONエクスポート
- モバイル対応

## 検証上の制約

- 折り図の現状は折り方向の凡例であり、各工程の実際の紙形状・折り線を描画するものではありません。
- 紙厚はAIへの生成条件として渡されますが、折り重ねによる厚みの累積、曲げ半径、層間干渉を計算する物理シミュレーションは未実装です。
- AI生成手順とデモ手順は未検証です。実際に折って成立性を確認してください。
- ビルド・実機検証・本番デプロイの完了は、各環境での実行結果を確認してから判断してください。
