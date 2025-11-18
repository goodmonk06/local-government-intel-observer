# 使用方法ガイド

## クイックスタート

### 1. 初期セットアップ

```bash
# 依存関係のインストール
npm install

# データベースのセットアップ
npm run db:push
npm run db:generate

# サンプルデータの登録
npm run seed
```

### 2. データ収集

```bash
# スクレイピング
npm run scrape:example

# パース
npm run parse

# スコアリング（オプション）
npm run score
```

### 3. ダッシュボード起動

```bash
npm run dev
```

http://localhost:3000 を開く

## 詳細な使い方

### 監視サイトの登録

手動で登録:

```typescript
import { prisma } from './src/lib/prisma'
import { SiteType } from '@prisma/client'

await prisma.sourceSite.create({
  data: {
    name: '新規自治体サイト',
    url: 'https://example.com/tender',
    type: SiteType.tender,
    prefecture: '岐阜県',
  }
})
```

または `src/scripts/seed-sources.ts` を編集して `npm run seed`

### カスタムスクレイパーの作成

特定のサイト用のスクレイパーを作成:

```typescript
// src/scripts/scrape-custom.ts
import { Scraper, extractLinks } from '../lib/scraper'
import { prisma } from '../lib/prisma'

async function scrapeCustomSite() {
  const scraper = new Scraper()
  await scraper.init()

  const source = await prisma.sourceSite.findUnique({
    where: { url: 'https://example.com' }
  })

  if (!source) return

  // カスタムロジック
  const browser = scraper['browser']
  const page = await browser.newPage()

  await page.goto(source.url)

  // リンクを抽出
  const links = await extractLinks(page, 'a.tender-link')

  // 各リンクをスクレイピング
  for (const link of links) {
    await scraper.scrapeUrl(source.id, link)
  }

  await scraper.close()
}
```

### フィルタリングの活用

#### URLパラメータでフィルタ

```
/intel?type=tender&prefecture=岐阜県&startDate=2024-01-01
```

#### プログラムでフィルタ

```typescript
const items = await prisma.intelItem.findMany({
  where: {
    type: 'tender',
    rawPage: {
      source: {
        prefecture: '岐阜県'
      }
    },
    publishedAt: {
      gte: new Date('2024-01-01')
    }
  }
})
```

### スコアリングのカスタマイズ

```typescript
import { scoreIntelItem } from './src/hooks/score-intel'

// カスタム基準でスコアリング
await scoreIntelItem(itemId, {
  businessDomain: ['IT関連', '環境'],
  minBudget: 1000000,
  weights: {
    scale: 0.4,      // 規模を重視
    urgency: 0.1,    // 緊急性は低め
    competition: 0.2,
    relevance: 0.3
  }
})
```

### cronでの定期実行

#### 日次実行スクリプト

```bash
#!/bin/bash
# daily-scrape.sh

set -e

cd /path/to/local-government-intel-observer

echo "[$(date)] Starting daily scrape..."

# スクレイピング
npm run scrape:example

# パース
npm run parse

# スコアリング
npm run score

echo "[$(date)] Daily scrape completed!"
```

#### crontab設定

```cron
# 毎日朝6時に実行
0 6 * * * /path/to/daily-scrape.sh >> /var/log/scraper.log 2>&1

# 毎週月曜日9時に実行
0 9 * * 1 /path/to/weekly-report.sh
```

### データのエクスポート

#### CSVエクスポート

```typescript
import { prisma } from './src/lib/prisma'
import { writeFileSync } from 'fs'

const items = await prisma.intelItem.findMany({
  include: {
    rawPage: {
      include: { source: true }
    }
  }
})

const csv = [
  'タイトル,種別,都道府県,公開日,URL,スコア',
  ...items.map(item => [
    item.title,
    item.type,
    item.rawPage.source.prefecture,
    item.publishedAt?.toISOString() || '',
    item.url,
    item.score || ''
  ].join(','))
].join('\n')

writeFileSync('export.csv', csv, 'utf-8')
```

## トラブルシューティング

### Playwrightのインストールエラー

```bash
npx playwright install
```

### データベース接続エラー

`.env`のDATABASE_URLを確認:

```bash
# PostgreSQLが起動しているか確認
psql -U user -d local_gov_intel

# データベースを再作成
dropdb local_gov_intel
createdb local_gov_intel
npm run db:push
```

### スクレイピングが失敗する

- タイムアウト設定を延長
- ヘッドレスモードをオフにしてデバッグ

```typescript
await scraper.init({
  headless: false,  // ブラウザを表示
  timeout: 60000    // 60秒
})
```

## パフォーマンスチューニング

### 並列スクレイピング

```typescript
const sources = await prisma.sourceSite.findMany()

await Promise.all(
  sources.map(async (source) => {
    const scraper = new Scraper()
    await scraper.init()
    await scraper.scrapeUrl(source.id, source.url)
    await scraper.close()
  })
)
```

### データベースインデックスの最適化

```prisma
// schema.prismaに追加
@@index([publishedAt, type])
@@index([createdAt])
```

```bash
npm run db:push
```
