/**
 * Complete seed script with realistic demo data
 */

import { prisma } from '../lib/prisma'
import { SiteType, IntelType } from '@prisma/client'
import { createHash } from 'crypto'

const sourceSites = [
  // 岐阜県
  {
    name: '岐阜市入札情報',
    url: 'https://www.city.gifu.lg.jp/shisei/1008/1047/index.html',
    type: SiteType.tender,
    prefecture: '岐阜県',
  },
  {
    name: '岐阜市補助金情報',
    url: 'https://www.city.gifu.lg.jp/jigyousha/7994/index.html',
    type: SiteType.subsidy,
    prefecture: '岐阜県',
  },
  {
    name: '大垣市入札情報',
    url: 'https://www.city.ogaki.lg.jp/0000000394.html',
    type: SiteType.tender,
    prefecture: '岐阜県',
  },
  {
    name: '高山市入札情報',
    url: 'https://www.city.takayama.lg.jp/shisei/1000065/1000070/index.html',
    type: SiteType.tender,
    prefecture: '岐阜県',
  },
  {
    name: '岐阜県補助金情報',
    url: 'https://www.pref.gifu.lg.jp/page/4003.html',
    type: SiteType.subsidy,
    prefecture: '岐阜県',
  },

  // 愛知県
  {
    name: '名古屋市入札情報',
    url: 'https://www.city.nagoya.jp/jigyou/category/39-14-0-0-0-0-0-0-0-0.html',
    type: SiteType.tender,
    prefecture: '愛知県',
  },
  {
    name: '名古屋市補助金情報',
    url: 'https://www.city.nagoya.jp/jigyou/category/39-9-0-0-0-0-0-0-0-0.html',
    type: SiteType.subsidy,
    prefecture: '愛知県',
  },
  {
    name: '豊田市入札情報',
    url: 'https://www.city.toyota.aichi.jp/kurashi/keiyaku/1002315/index.html',
    type: SiteType.tender,
    prefecture: '愛知県',
  },
  {
    name: '岡崎市入札情報',
    url: 'https://www.city.okazaki.lg.jp/1100/1107/1149/index.html',
    type: SiteType.tender,
    prefecture: '愛知県',
  },
  {
    name: '愛知県補助金情報',
    url: 'https://www.pref.aichi.jp/soshiki/zaisei/hojokin-top.html',
    type: SiteType.subsidy,
    prefecture: '愛知県',
  },
]

const demoIntelItems = [
  {
    title: '岐阜市庁舎ICTシステム更改業務委託',
    body: '岐阜市では、庁舎内のICTシステムの更改を予定しています。対象システムは基幹系業務システム、グループウェア、ネットワーク機器等を含みます。令和6年度予算：約5,000万円。参加資格：システムインテグレータとしての実績を有すること。',
    type: IntelType.tender,
    tags: ['IT関連', '入札'],
    score: 85.5,
    publishedDate: new Date('2024-11-01'),
  },
  {
    title: '名古屋市DX推進支援業務',
    body: '名古屋市デジタル化推進計画に基づき、市民サービスのデジタル化を推進する支援業務を募集します。業務内容：業務プロセスの可視化、システム要件定義、導入支援等。予算規模：3,000万円程度。',
    type: IntelType.tender,
    tags: ['IT関連', 'デジタル', '入札'],
    score: 78.0,
    publishedDate: new Date('2024-11-05'),
  },
  {
    title: '中小企業デジタル化促進補助金',
    body: '岐阜県では、中小企業のデジタル化を支援するため、IT導入費用の一部を補助します。補助率：2/3以内、上限500万円。対象：業務効率化システム、ECサイト構築、クラウドサービス導入等。',
    type: IntelType.subsidy,
    tags: ['IT関連', 'デジタル', '補助金'],
    score: 72.5,
    publishedDate: new Date('2024-10-28'),
  },
  {
    title: '大垣市道路整備工事',
    body: '市道1-23号線道路改良工事。延長500m、幅員拡幅工事。工期：令和6年12月〜令和7年3月。予定価格：2億5,000万円。',
    type: IntelType.tender,
    tags: ['建設', '道路', '入札'],
    score: 65.0,
    publishedDate: new Date('2024-11-10'),
  },
  {
    title: '愛知県グリーンエネルギー導入補助金',
    body: '再生可能エネルギー設備導入に対する補助制度。太陽光発電、蓄電池、EV充電設備等が対象。補助率：1/3以内、上限1,000万円。申請期間：令和6年12月1日〜令和7年2月28日。',
    type: IntelType.subsidy,
    tags: ['環境', 'エコ', '補助金'],
    score: 68.5,
    publishedDate: new Date('2024-11-12'),
  },
  {
    title: '高山市観光情報システム構築業務',
    body: '高山市観光協会と連携した観光情報配信システムの構築。多言語対応、リアルタイム情報更新機能を含む。予算：4,500万円。',
    type: IntelType.tender,
    tags: ['IT関連', '入札'],
    score: 81.0,
    publishedDate: new Date('2024-11-08'),
  },
  {
    title: '豊田市防災システム改修',
    body: '防災情報配信システムの機能拡張およびリプレイス。スマートフォンアプリとの連携、多言語対応強化。予算規模：6,000万円。',
    type: IntelType.tender,
    tags: ['IT関連', '防災', '入札'],
    score: 88.0,
    publishedDate: new Date('2024-11-03'),
  },
  {
    title: '岐阜県中小企業IT人材育成支援',
    body: 'IT人材の育成・確保を支援する補助金制度。研修費用、資格取得費用の補助。補助率：1/2以内、上限200万円。',
    type: IntelType.subsidy,
    tags: ['IT関連', '教育', '補助金'],
    score: 70.0,
    publishedDate: new Date('2024-10-25'),
  },
]

async function main() {
  console.log('🌱 Starting database seeding...\n')

  // Clear existing data
  console.log('🗑️  Clearing existing data...')
  await prisma.intelItem.deleteMany()
  await prisma.rawPage.deleteMany()
  await prisma.sourceSite.deleteMany()
  console.log('✓ Data cleared\n')

  // Seed SourceSites
  console.log('📍 Seeding SourceSites...')
  const createdSources = []
  for (const site of sourceSites) {
    const source = await prisma.sourceSite.create({ data: site })
    createdSources.push(source)
    console.log(`  ✓ ${source.name}`)
  }
  console.log(`✓ Created ${createdSources.length} source sites\n`)

  // Seed demo data
  console.log('📄 Seeding demo RawPages and IntelItems...')
  let itemCount = 0

  for (let i = 0; i < demoIntelItems.length; i++) {
    const demo = demoIntelItems[i]

    // Select a source based on type and prefecture
    let source = createdSources.find((s) => {
      if (demo.type === IntelType.tender) {
        return s.type === SiteType.tender
      }
      if (demo.type === IntelType.subsidy) {
        return s.type === SiteType.subsidy
      }
      return true
    })

    if (!source) {
      source = createdSources[0]
    }

    // Create mock HTML
    const mockHtml = `
      <html>
        <head>
          <title>${demo.title}</title>
          <meta property="article:published_time" content="${demo.publishedDate.toISOString()}">
        </head>
        <body>
          <main>
            <h1>${demo.title}</h1>
            <p>${demo.body}</p>
          </main>
        </body>
      </html>
    `

    const hash = createHash('sha256').update(mockHtml).digest('hex')

    // Create RawPage
    const rawPage = await prisma.rawPage.create({
      data: {
        sourceId: source.id,
        url: `${source.url}/item-${i + 1}`,
        html: mockHtml,
        hash,
        parsed: true,
      },
    })

    // Create IntelItem
    await prisma.intelItem.create({
      data: {
        rawPageId: rawPage.id,
        type: demo.type,
        title: demo.title,
        body: demo.body,
        publishedAt: demo.publishedDate,
        url: rawPage.url,
        tags: demo.tags,
        score: demo.score,
      },
    })

    itemCount++
    console.log(`  ✓ ${demo.title}`)
  }

  console.log(`✓ Created ${itemCount} intel items\n`)

  // Display statistics
  const stats = {
    sources: await prisma.sourceSite.count(),
    rawPages: await prisma.rawPage.count(),
    intelItems: await prisma.intelItem.count(),
    byType: await prisma.intelItem.groupBy({
      by: ['type'],
      _count: true,
    }),
  }

  console.log('📊 Database Statistics:')
  console.log(`  Source Sites: ${stats.sources}`)
  console.log(`  Raw Pages: ${stats.rawPages}`)
  console.log(`  Intel Items: ${stats.intelItems}`)
  console.log('  By Type:')
  stats.byType.forEach((item) => {
    console.log(`    ${item.type}: ${item._count}`)
  })

  console.log('\n✅ Seeding completed successfully!')
  console.log('\n💡 Next steps:')
  console.log('  1. Start the dev server: npm run dev')
  console.log('  2. Visit http://localhost:3000')
  console.log('  3. Try the API: curl http://localhost:3000/api/intel')
}

main()
  .catch((error) => {
    console.error('❌ Seeding failed:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
