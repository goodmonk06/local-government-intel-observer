# アーキテクチャ設計書

## システム構成

```
┌─────────────────────────────────────────────────────────┐
│                    Next.js Dashboard                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐              │
│  │  /intel  │  │ /sources │  │   API    │              │
│  └──────────┘  └──────────┘  └──────────┘              │
└─────────────────────────────────────────────────────────┘
                         ↓ ↑
┌─────────────────────────────────────────────────────────┐
│                  PostgreSQL Database                     │
│  ┌──────────────┐  ┌──────────┐  ┌──────────────┐      │
│  │  SourceSite  │  │ RawPage  │  │  IntelItem   │      │
│  └──────────────┘  └──────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────┘
                         ↑ ↓
┌─────────────────────────────────────────────────────────┐
│                     ETL Pipeline                         │
│  ┌──────────────┐  ┌──────────┐  ┌──────────────┐      │
│  │   Scraper    │→ │  Parser  │→ │   Scorer     │      │
│  │ (Playwright) │  │ (jsdom)  │  │  (OpenAI)    │      │
│  └──────────────┘  └──────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────┘
```

## データフロー

### 1. スクレイピングフェーズ

```
SourceSite → Playwright → HTML取得 → ハッシュ計算 → RawPage保存
```

- SourceSiteテーブルから監視対象URLを取得
- Playwrightでブラウザを起動し、JavaScriptレンダリング後のHTMLを取得
- SHA256でハッシュを計算し、重複検出
- RawPageテーブルに保存

### 2. パースフェーズ

```
RawPage → jsdom → 情報抽出 → タグ付け → IntelItem作成
```

- 未パースのRawPageを取得
- jsdomでDOMを構築
- タイトル、本文、日付を抽出
- キーワードベースでタグ付け
- IntelItemテーブルに保存

### 3. スコアリングフェーズ

```
IntelItem → OpenAI API → スコア計算 → IntelItem更新
```

- 未スコアリングのIntelItemを取得
- OpenAI APIでビジネス機会度を評価
- 0-100のスコアをIntelItemに保存

## データベーススキーマ

### SourceSite

```prisma
model SourceSite {
  id         String   @id @default(cuid())
  name       String
  url        String   @unique
  type       SiteType
  prefecture String
  isActive   Boolean  @default(true)
  rawPages   RawPage[]
}
```

### RawPage

```prisma
model RawPage {
  id         String      @id @default(cuid())
  sourceId   String
  fetchedAt  DateTime    @default(now())
  url        String
  html       String      @db.Text
  hash       String
  parsed     Boolean     @default(false)
  source     SourceSite  @relation(...)
  intelItems IntelItem[]

  @@unique([sourceId, hash])
}
```

### IntelItem

```prisma
model IntelItem {
  id          String    @id @default(cuid())
  rawPageId   String
  type        IntelType
  title       String
  body        String    @db.Text
  publishedAt DateTime?
  url         String
  tags        Json      @default("[]")
  score       Float?
  rawPage     RawPage   @relation(...)
}
```

## スクレイピング戦略

### 重複検出

HTMLのSHA256ハッシュを使用:
- 同じSourceSite + ハッシュの組み合わせがあれば、既に取得済みとして扱う
- 更新されたページは新しいRawPageとして保存

### エラーハンドリング

- ネットワークエラー: リトライ機能（TODO）
- タイムアウト: 30秒でタイムアウト
- パースエラー: エラーログに記録し、次のページへ

## パーシング戦略

### タイトル抽出

優先順位:
1. `<title>`タグ
2. `<h1>`タグ
3. フォールバック: "タイトルなし"

### 本文抽出

優先順位:
1. `<main>`, `[role="main"]`
2. `#main`, `#content`, `.content`
3. `<article>`
4. フォールバック: `<body>`

### 日付抽出

- metaタグから探索
- 正規表現パターンマッチング（西暦、令和年）

### タグ生成

キーワードベースのルール:
- IT関連: システム、ICT、デジタル等
- 建設: 建設、工事、道路等
- 環境: 環境、エコ、SDGs等

## スケーリング考慮

### パフォーマンス最適化

- **並列スクレイピング**: 複数のブラウザインスタンスで同時実行
- **バッチ処理**: 大量のページを効率的に処理
- **インデックス**: 頻繁に検索されるカラムにインデックス

### キャッシング

- RawPageのハッシュで重複検出
- Next.jsのISRでダッシュボードをキャッシュ

## セキュリティ

- **環境変数**: APIキーは`.env`で管理
- **SQLインジェクション**: PrismaのParameterized Queriesで防御
- **XSS**: Next.jsの自動エスケープ機能

## モニタリング

- スクレイピング成功率
- パースエラー率
- スコアリング精度（人間評価との比較）
