# 🏛️ 自治体情報ウォッチャー

岐阜・愛知の自治体情報を全部ウォッチして、ビジネスチャンスを逃さない！

## 📖 概要

自治体情報ウォッチャーは、地方自治体の公式サイトから入札情報・補助金情報・ニュースを自動収集し、整理・分析するETLパイプラインです。

### 🎯 ユースケース

- **入札情報の一元管理**: 複数の自治体サイトを毎日巡回する手間を削減
- **補助金チャンスの発見**: 見逃しがちな補助金情報を自動収集
- **ビジネス機会の分析**: AI（OpenAI）を使った機会度スコアリング（将来実装）
- **地域特化**: 岐阜県・愛知県を中心に拡張可能な設計

## 🚀 技術スタック

- **バックエンド**: Node.js + TypeScript
- **スクレイピング**: Playwright（JavaScriptレンダリング対応）
- **データベース**: PostgreSQL + Prisma ORM
- **フロントエンド**: Next.js 14 (App Router)
- **ETLパイプライン**: TypeScriptスクリプト（cron対応可能）

## 📊 データモデル

### SourceSite
監視対象の自治体サイト
- 名前、URL、種別（入札/補助金/規制/ニュース）
- 都道府県、稼働状態

### RawPage
取得した生HTMLページ
- URL、HTML、ハッシュ（重複検出用）
- パース済みフラグ

### IntelItem
パース後の情報アイテム
- タイトル、本文、公開日、URL
- 種別、タグ、スコア（オプション）

## 🛠️ セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. データベースのセットアップ

`.env`ファイルを作成:

```bash
cp .env.example .env
```

`.env`を編集してPostgreSQLの接続情報を設定:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/local_gov_intel?schema=public"
```

Prismaでデータベースをマイグレーション:

```bash
npm run db:push
npm run db:generate
```

### 3. サンプルデータの登録

```bash
npm run seed
```

岐阜県・愛知県の主要自治体サイト（10件）が登録されます。

## 📥 データ収集フロー

### 1. スクレイピング

```bash
npm run scrape:example
```

登録されたSourceSiteからHTMLを取得し、RawPageとして保存します。

### 2. パース

```bash
npm run parse
```

RawPageからタイトル・本文・日付・タグを抽出し、IntelItemを作成します。

### 3. スコアリング（オプション）

```bash
npm run score
```

IntelItemにビジネス機会度スコア（0-100）を付与します。
※現在はモックスコア。OpenAI API連携は将来実装予定。

## 🖥️ ダッシュボード

### 開発サーバー起動

```bash
npm run dev
```

ブラウザで http://localhost:3000 を開く

### ページ

- **/** - ホーム（概要）
- **/intel** - 情報一覧（フィルタ機能付き）
- **/sources** - 監視サイト一覧

## 📁 プロジェクト構造

```
local-government-intel-observer/
├── app/                    # Next.js App Router
│   ├── intel/             # 情報一覧ページ
│   ├── sources/           # 監視サイトページ
│   ├── layout.tsx         # レイアウト
│   └── page.tsx           # ホーム
├── src/
│   ├── lib/
│   │   ├── prisma.ts      # Prismaクライアント
│   │   ├── scraper.ts     # Playwrightスクレイパー
│   │   └── parser.ts      # HTMLパーサー
│   ├── scripts/
│   │   ├── seed-sources.ts       # サンプルデータ登録
│   │   ├── scrape-example.ts     # スクレイピング実行
│   │   ├── parse-raw-pages.ts    # パース実行
│   │   └── score-items.ts        # スコアリング実行
│   └── hooks/
│       └── score-intel.ts        # OpenAI連携スコアリング
├── prisma/
│   └── schema.prisma      # データベーススキーマ
├── package.json
├── tsconfig.json
└── README.md
```

## 🔄 運用フロー

### 日次バッチの例

```bash
#!/bin/bash
# daily-scrape.sh

# 1. 新しいページをスクレイピング
npm run scrape:example

# 2. パース
npm run parse

# 3. スコアリング
npm run score

echo "Daily scraping completed!"
```

cronに登録:
```cron
0 6 * * * cd /path/to/project && ./daily-scrape.sh
```

## 🎨 フィルタリング機能

ダッシュボードでは以下のフィルタが利用可能:

- **種別**: 入札 / 補助金 / ニュース
- **都道府県**: 岐阜県 / 愛知県
- **期間**: 開始日〜終了日

## 🚀 将来の拡張

### OpenAI連携スコアリング

`.env`にOpenAI APIキーを追加:

```env
OPENAI_API_KEY="sk-..."
```

`src/hooks/score-intel.ts`のTODO部分を実装し、以下を評価:

- 案件の規模（予算額）
- 競争率（参加企業数の予測）
- 締切までの期間（緊急性）
- 業種マッチング（自社の強みとの関連性）

### 監視サイトの追加

```typescript
// src/scripts/seed-sources.tsに追加
{
  name: '三重県入札情報',
  url: 'https://www.pref.mie.lg.jp/...',
  type: SiteType.tender,
  prefecture: '三重県',
}
```

### 通知機能

- 高スコア案件をSlack/メールで通知
- 締切間近の案件をアラート

### カスタムスクレイパー

サイト構造に応じて専用スクレイパーを作成:

```typescript
// src/scripts/scrape-gifu-city.ts
import { Scraper } from '../lib/scraper'

// 岐阜市専用のスクレイピングロジック
```

## 🤝 コントリビューション

Issue・PRを歓迎します！

## 📄 ライセンス

MIT

## 📞 お問い合わせ

質問や要望があれば、Issueでお気軽にどうぞ。

---

**作成者**: あなたの名前
**更新日**: 2024年
