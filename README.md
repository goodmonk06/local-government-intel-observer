# 🏛️ 自治体情報ウォッチャー (Local Government Intelligence Observer)

岐阜・愛知の自治体情報を全部ウォッチして、ビジネスチャンスを逃さない！

[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-14-black.svg)](https://nextjs.org/)
[![Prisma](https://img.shields.io/badge/Prisma-5.7-2D3748.svg)](https://www.prisma.io/)

## 📖 Overview

自治体情報ウォッチャーは、地方自治体の公式サイトから入札情報・補助金情報を自動収集し、整理・分析するETLパイプラインシステムです。

### 🎯 Key Features

- **自動スクレイピング**: Playwright で JavaScript レンダリング対応
- **インテリジェントパース**: HTML から構造化データを自動抽出
- **RESTful API**: 完全な型安全性を持つ API エンドポイント
- **ダッシュボード**: Next.js による直感的な Web UI
- **スコアリング**: ビジネス機会度の自動評価（OpenAI 連携可能）
- **拡張性**: 簡単に監視サイトを追加可能

### 🎯 Use Cases

- **入札情報の一元管理**: 複数の自治体サイトを毎日巡回する手間を削減
- **補助金チャンスの発見**: 見逃しがちな補助金情報を自動収集
- **ビジネス機会の分析**: AI を使った機会度スコアリング
- **地域特化**: 岐阜県・愛知県を中心に全国展開可能

## 🚀 Tech Stack

### Backend
- **Runtime**: Node.js 20
- **Language**: TypeScript 5.3
- **Framework**: Next.js 14 (App Router)
- **ORM**: Prisma 5.7
- **Validation**: Zod 3.22

### Database
- **Primary**: PostgreSQL 16
- **Schema Management**: Prisma Migrate

### Scraping & ETL
- **Browser Automation**: Playwright 1.40
- **HTML Parsing**: jsdom 23.0
- **Hashing**: Node.js crypto

### Testing & Quality
- **Test Framework**: Vitest 1.1
- **Type Checking**: TypeScript strict mode

### DevOps
- **Containerization**: Docker & Docker Compose
- **Development**: Hot reload with Next.js dev server

## 📊 Domain Model

```
┌─────────────┐       ┌─────────────┐       ┌─────────────┐
│ SourceSite  │──────>│  RawPage    │──────>│ IntelItem   │
│             │ 1:N   │             │ 1:N   │             │
└─────────────┘       └─────────────┘       └─────────────┘
```

### Core Entities

**SourceSite** - 監視対象の自治体サイト
- `name`: サイト名（例: 岐阜市入札情報）
- `url`: 監視URL
- `type`: 種別（tender, subsidy, regulation, news）
- `prefecture`: 都道府県名
- `isActive`: 稼働状態

**RawPage** - 取得した生HTMLページ
- `url`: ページURL
- `html`: 生HTMLコンテンツ
- `hash`: 重複検出用SHA256ハッシュ
- `parsed`: パース済みフラグ
- `sourceId`: 関連するSourceSite

**IntelItem** - パース後の情報アイテム
- `title`: タイトル
- `body`: 本文
- `type`: 種別（tender, subsidy, news）
- `publishedAt`: 公開日
- `url`: 元URL
- `tags`: タグ配列（例: ["IT関連", "建設"]）
- `score`: ビジネス機会度スコア（0-100、オプション）
- `rawPageId`: 関連するRawPage

## 🛠️ Getting Started

### Requirements

- Node.js 20 or later
- PostgreSQL 16 or later
- Docker & Docker Compose (optional)

### Setup Steps

#### Option 1: Docker Compose (Recommended)

最も簡単な方法です。

```bash
# 1. リポジトリをクローン
git clone <repository-url>
cd local-government-intel-observer

# 2. 環境変数をセットアップ
cp .env.example .env

# 3. Docker Composeで起動（PostgreSQLのみ）
docker compose -f docker-compose.dev.yml up -d

# 4. 依存関係をインストール
npm install

# 5. Prismaクライアント生成とマイグレーション
npm run db:generate
npm run db:push

# 6. デモデータを投入
npm run seed

# 7. 開発サーバー起動
npm run dev
```

ブラウザで http://localhost:3000 を開いてください。

#### Option 2: Local Setup

PostgreSQLが既にインストールされている場合。

```bash
# 1. 依存関係をインストール
npm install

# 2. .envファイルを作成
cp .env.example .env

# 3. .envを編集してDATABASE_URLを設定
# DATABASE_URL="postgresql://user:password@localhost:5432/local_gov_intel?schema=public"

# 4. Prismaセットアップ
npm run db:generate
npm run db:push

# 5. デモデータを投入
npm run seed

# 6. 開発サーバー起動
npm run dev
```

### Available Scripts

```bash
# Development
npm run dev              # 開発サーバー起動（http://localhost:3000）
npm run build            # プロダクションビルド
npm run start            # プロダクション起動
npm run lint             # ESLint実行

# Database
npm run db:generate      # Prismaクライアント生成
npm run db:push          # スキーマをDBに反映（開発用）
npm run db:migrate       # マイグレーション作成・実行（本番用）
npm run db:seed          # デモデータ投入

# ETL Pipeline
npm run seed             # デモデータ投入（db:seedのエイリアス）
npm run scrape:example   # サンプルスクレイピング実行
npm run parse            # RawPageをパースしてIntelItem作成
npm run score            # IntelItemにスコアを付与

# Testing
npm test                 # Vitest実行（watch mode）
npm run test:ui          # Vitest UI起動

# Docker
npm run docker:up        # Docker Compose起動
npm run docker:down      # Docker Compose停止
```

## 🎬 Example Flow - Vertical Slice

このシステムの中核となるエンドツーエンドフローを体験してください。

### 1. デモデータの確認

```bash
# デモデータを投入（まだの場合）
npm run seed
```

これにより以下のデータが作成されます：
- **10サイト**: 岐阜県・愛知県の自治体サイト
- **8件の情報**: 入札・補助金情報のデモデータ

### 2. Web UI でデータを表示

```bash
npm run dev
```

ブラウザで以下にアクセス：

- **ホーム**: http://localhost:3000
  - システム概要とナビゲーション

- **情報一覧**: http://localhost:3000/intel
  - 8件のデモ情報を表示
  - フィルタリング機能（種別・都道府県・期間）
  - スコア順ソート

- **監視サイト**: http://localhost:3000/sources
  - 10の監視サイト一覧
  - 都道府県別グルーピング
  - 取得ページ数の統計

### 3. REST API でデータを取得

完全に型安全な REST API が提供されています。

```bash
# 全情報を取得（ページネーション付き）
curl http://localhost:3000/api/intel

# フィルタリング例
curl "http://localhost:3000/api/intel?type=tender&prefecture=岐阜県"

# 特定の情報を取得
curl http://localhost:3000/api/intel/{id}

# 監視サイト一覧を取得
curl http://localhost:3000/api/sources

# システム統計を取得
curl http://localhost:3000/api/stats
```

### 4. CRUD 操作

API を使って新しいサイトを追加：

```bash
# 新しい監視サイトを作成
curl -X POST http://localhost:3000/api/sources \
  -H "Content-Type: application/json" \
  -d '{
    "name": "三重県入札情報",
    "url": "https://www.pref.mie.lg.jp/tender",
    "type": "tender",
    "prefecture": "三重県"
  }'

# 監視サイトを更新
curl -X PATCH http://localhost:3000/api/sources/{id} \
  -H "Content-Type: application/json" \
  -d '{"isActive": false}'

# 監視サイトを削除
curl -X DELETE http://localhost:3000/api/sources/{id}
```

### 5. ETL パイプライン実行

実際のサイトからデータを収集：

```bash
# 1. スクレイピング（実際のサイトからHTML取得）
npm run scrape:example

# 2. パース（HTMLから情報抽出）
npm run parse

# 3. スコアリング（ビジネス機会度計算）
npm run score
```

### 6. テスト実行

```bash
# 全テスト実行
npm test

# UIでテスト確認
npm run test:ui
```

## 📁 Project Structure

```
local-government-intel-observer/
├── app/                          # Next.js App Router
│   ├── api/                      # API Routes
│   │   ├── sources/              # SourceSite CRUD
│   │   │   ├── route.ts          # GET /api/sources, POST /api/sources
│   │   │   └── [id]/route.ts     # GET/PATCH/DELETE /api/sources/:id
│   │   ├── intel/                # IntelItem API
│   │   │   ├── route.ts          # GET /api/intel
│   │   │   └── [id]/route.ts     # GET/PATCH /api/intel/:id
│   │   └── stats/route.ts        # GET /api/stats
│   ├── intel/page.tsx            # 情報一覧ページ
│   ├── sources/page.tsx          # 監視サイト一覧ページ
│   ├── layout.tsx                # ルートレイアウト
│   ├── page.tsx                  # ホームページ
│   └── globals.css               # グローバルスタイル
├── src/
│   ├── lib/
│   │   ├── prisma.ts             # Prismaクライアント
│   │   ├── scraper.ts            # Playwrightスクレイパー
│   │   ├── parser.ts             # HTMLパーサー
│   │   ├── validation.ts         # Zodバリデーションスキーマ
│   │   └── api-response.ts       # API共通レスポンス
│   ├── scripts/
│   │   ├── seed.ts               # デモデータ投入
│   │   ├── seed-sources.ts       # サイトデータのみ投入
│   │   ├── scrape-example.ts     # スクレイピング実行
│   │   ├── parse-raw-pages.ts    # パース実行
│   │   └── score-items.ts        # スコアリング実行
│   └── hooks/
│       └── score-intel.ts        # OpenAI連携スコアリング
├── prisma/
│   └── schema.prisma             # データベーススキーマ
├── tests/
│   ├── setup.ts                  # テストセットアップ
│   └── lib/
│       ├── validation.test.ts    # バリデーションテスト
│       ├── parser.test.ts        # パーサーテスト
│       └── api-response.test.ts  # APIレスポンステスト
├── docs/
│   ├── ARCHITECTURE.md           # アーキテクチャ設計
│   └── USAGE.md                  # 詳細な使用方法
├── Dockerfile                    # Dockerイメージ定義
├── docker-compose.yml            # 本番用Docker Compose
├── docker-compose.dev.yml        # 開発用Docker Compose
├── vitest.config.ts              # Vitest設定
├── next.config.js                # Next.js設定
├── tsconfig.json                 # TypeScript設定
├── package.json                  # 依存関係とスクリプト
├── .env.example                  # 環境変数テンプレート
└── README.md                     # このファイル
```

## 🧪 Testing

Vitestによる包括的なテストスイート：

```bash
# テスト実行（watch mode）
npm test

# UIでテスト結果を確認
npm run test:ui
```

### Test Coverage

- **Validation**: Zodスキーマのバリデーションロジック
- **Parser**: HTML解析とデータ抽出
- **API Response**: エラーハンドリングとレスポンス形式

## 🔄 Production Deployment

### Docker で本番デプロイ

```bash
# 1. イメージをビルド
docker compose build

# 2. コンテナ起動
docker compose up -d

# 3. マイグレーション実行
docker compose exec app npx prisma migrate deploy

# 4. シードデータ投入（オプション）
docker compose exec app npm run seed
```

### 環境変数

`.env` ファイルで以下を設定：

```env
# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/local_gov_intel?schema=public"

# Next.js
NODE_ENV="production"

# OpenAI (optional)
OPENAI_API_KEY="sk-..."
```

## 🚀 Future Extensions

### 1. OpenAI連携スコアリング

現在はモックスコアですが、OpenAI APIと連携して高度なスコアリングが可能：

- 案件規模の分析（予算額抽出）
- 競争率の予測
- 締切の緊急度評価
- 業種マッチング

実装場所: `src/hooks/score-intel.ts`

### 2. 通知機能

- Slack連携（高スコア案件の自動通知）
- メール通知（締切間近のアラート）
- Webhook対応

### 3. 高度な検索

- 全文検索（Elasticsearch連携）
- タグベースの推薦システム
- 履歴ベースのパーソナライゼーション

### 4. 監視サイトの拡張

- 全国の自治体サイトに対応
- カスタムスクレイパーの追加
- サイト構造の自動学習

### 5. ダッシュボードの強化

- グラフによる可視化
- エクスポート機能（CSV, Excel）
- カスタムレポート生成

## 🤝 Contributing

Issue・PRを歓迎します！

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

MIT License - 詳細は [LICENSE](LICENSE) を参照

## 📞 Support

質問や要望があれば、[Issue](../../issues) でお気軽にどうぞ。

---

**Built with ❤️ for local government transparency**
