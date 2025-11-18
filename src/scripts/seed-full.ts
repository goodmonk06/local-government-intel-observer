/**
 * Comprehensive seed script with multiple scenarios and personas
 *
 * Creates rich demo data for immediate testing and demonstration
 */

import { prisma } from '../lib/prisma'
import { SiteType, IntelType, IntelItemStatus, AlertTrigger } from '@prisma/client'
import { createHash } from 'crypto'

const sourceSites = [
  // 岐阜県
  { name: '岐阜市入札情報', url: 'https://www.city.gifu.lg.jp/tender', type: SiteType.tender, prefecture: '岐阜県' },
  { name: '岐阜市補助金情報', url: 'https://www.city.gifu.lg.jp/subsidy', type: SiteType.subsidy, prefecture: '岐阜県' },
  { name: '大垣市入札情報', url: 'https://www.city.ogaki.lg.jp/tender', type: SiteType.tender, prefecture: '岐阜県' },
  { name: '高山市入札情報', url: 'https://www.city.takayama.lg.jp/tender', type: SiteType.tender, prefecture: '岐阜県' },
  { name: '岐阜県補助金情報', url: 'https://www.pref.gifu.lg.jp/subsidy', type: SiteType.subsidy, prefecture: '岐阜県' },
  // 愛知県
  { name: '名古屋市入札情報', url: 'https://www.city.nagoya.jp/tender', type: SiteType.tender, prefecture: '愛知県' },
  { name: '名古屋市補助金情報', url: 'https://www.city.nagoya.jp/subsidy', type: SiteType.subsidy, prefecture: '愛知県' },
  { name: '豊田市入札情報', url: 'https://www.city.toyota.aichi.jp/tender', type: SiteType.tender, prefecture: '愛知県' },
  { name: '岡崎市入札情報', url: 'https://www.city.okazaki.lg.jp/tender', type: SiteType.tender, prefecture: '愛知県' },
  { name: '愛知県補助金情報', url: 'https://www.pref.aichi.jp/subsidy', type: SiteType.subsidy, prefecture: '愛知県' },
]

const demoIntelItems = [
  {
    title: '岐阜市庁舎ICTシステム更改業務委託',
    body: '岐阜市では、庁舎内のICTシステムの更改を予定しています。対象システムは基幹系業務システム、グループウェア、ネットワーク機器等を含みます。令和6年度予算：約5,000万円。参加資格：システムインテグレータとしての実績を有すること。提案期限：2024年12月15日',
    type: IntelType.tender,
    tags: ['IT関連', '入札', 'システム更改'],
    score: 85.5,
    status: IntelItemStatus.STARRED,
    metadata: { budget: 50000000, deadline: '2024-12-15', category: 'IT infrastructure' },
    publishedDate: new Date('2024-11-01'),
    prefecture: '岐阜県',
  },
  {
    title: '名古屋市DX推進支援業務',
    body: '名古屋市デジタル化推進計画に基づき、市民サービスのデジタル化を推進する支援業務を募集します。業務内容：業務プロセスの可視化、システム要件定義、導入支援等。予算規模：3,000万円程度。締切：2024年11月30日',
    type: IntelType.tender,
    tags: ['IT関連', 'デジタル', '入札', 'DX'],
    score: 78.0,
    status: IntelItemStatus.NEW,
    metadata: { budget: 30000000, deadline: '2024-11-30', category: 'DX consulting' },
    publishedDate: new Date('2024-11-05'),
    prefecture: '愛知県',
  },
  {
    title: '中小企業デジタル化促進補助金',
    body: '岐阜県では、中小企業のデジタル化を支援するため、IT導入費用の一部を補助します。補助率：2/3以内、上限500万円。対象：業務効率化システム、ECサイト構築、クラウドサービス導入等。申請期間：2024年10月28日〜2025年1月31日',
    type: IntelType.subsidy,
    tags: ['IT関連', 'デジタル', '補助金', '中小企業支援'],
    score: 72.5,
    status: IntelItemStatus.REVIEWED,
    metadata: { maxAmount: 5000000, subsidyRate: 0.66, deadline: '2025-01-31' },
    publishedDate: new Date('2024-10-28'),
    prefecture: '岐阜県',
  },
  {
    title: '大垣市道路整備工事',
    body: '市道1-23号線道路改良工事。延長500m、幅員拡幅工事。工期：令和6年12月〜令和7年3月。予定価格：2億5,000万円。',
    type: IntelType.tender,
    tags: ['建設', '道路', '入札'],
    score: 65.0,
    status: IntelItemStatus.NEW,
    metadata: { budget: 250000000, duration: '3 months', category: 'Construction' },
    publishedDate: new Date('2024-11-10'),
    prefecture: '岐阜県',
  },
  {
    title: '愛知県グリーンエネルギー導入補助金',
    body: '再生可能エネルギー設備導入に対する補助制度。太陽光発電、蓄電池、EV充電設備等が対象。補助率：1/3以内、上限1,000万円。申請期間：令和6年12月1日〜令和7年2月28日。環境配慮型設備の導入を促進します。',
    type: IntelType.subsidy,
    tags: ['環境', 'エコ', '補助金', '再生可能エネルギー'],
    score: 68.5,
    status: IntelItemStatus.NEW,
    metadata: { maxAmount: 10000000, subsidyRate: 0.33, category: 'Green energy' },
    publishedDate: new Date('2024-11-12'),
    prefecture: '愛知県',
  },
  {
    title: '高山市観光情報システム構築業務',
    body: '高山市観光協会と連携した観光情報配信システムの構築。多言語対応、リアルタイム情報更新機能を含む。予算：4,500万円。インバウンド観光客への情報提供強化を目指します。',
    type: IntelType.tender,
    tags: ['IT関連', '入札', '観光', '多言語対応'],
    score: 81.0,
    status: IntelItemStatus.STARRED,
    metadata: { budget: 45000000, category: 'Tourism IT', features: ['multilingual', 'realtime'] },
    publishedDate: new Date('2024-11-08'),
    prefecture: '岐阜県',
  },
  {
    title: '豊田市防災システム改修',
    body: '防災情報配信システムの機能拡張およびリプレイス。スマートフォンアプリとの連携、多言語対応強化。予算規模：6,000万円。市民の安全・安心を守る重要なインフラ整備です。',
    type: IntelType.tender,
    tags: ['IT関連', '防災', '入札', 'スマートフォン'],
    score: 88.0,
    status: IntelItemStatus.STARRED,
    metadata: { budget: 60000000, priority: 'high', category: 'Disaster prevention' },
    publishedDate: new Date('2024-11-03'),
    prefecture: '愛知県',
  },
  {
    title: '岐阜県中小企業IT人材育成支援',
    body: 'IT人材の育成・確保を支援する補助金制度。研修費用、資格取得費用の補助。補助率：1/2以内、上限200万円。デジタル人材不足の解消を目指します。',
    type: IntelType.subsidy,
    tags: ['IT関連', '教育', '補助金', '人材育成'],
    score: 70.0,
    status: IntelItemStatus.REVIEWED,
    metadata: { maxAmount: 2000000, subsidyRate: 0.5, target: 'Training & certification' },
    publishedDate: new Date('2024-10-25'),
    prefecture: '岐阜県',
  },
  {
    title: '名古屋市公共施設予約システム更新',
    body: '公共施設の予約システムを刷新。オンライン予約機能の強化、キャッシュレス決済対応、利用者認証の多様化。予算：3,500万円。市民の利便性向上を図ります。',
    type: IntelType.tender,
    tags: ['IT関連', '入札', 'システム更新', 'キャッシュレス'],
    score: 76.5,
    status: IntelItemStatus.NEW,
    metadata: { budget: 35000000, features: ['online booking', 'cashless', 'authentication'] },
    publishedDate: new Date('2024-11-15'),
    prefecture: '愛知県',
  },
  {
    title: '岡崎市スマート農業推進補助金',
    body: 'IoTやAIを活用したスマート農業の導入を支援。農業用ドローン、自動運転トラクター、環境センサー等が対象。補助率：1/2以内、上限300万円。',
    type: IntelType.subsidy,
    tags: ['IT関連', 'AI', 'IoT', '補助金', '農業'],
    score: 73.0,
    status: IntelItemStatus.NEW,
    metadata: { maxAmount: 3000000, subsidyRate: 0.5, sector: 'Agriculture' },
    publishedDate: new Date('2024-11-20'),
    prefecture: '愛知県',
  },
]

const watchLists = [
  {
    name: 'IT関連案件ウォッチ',
    description: 'システム開発・DX関連の入札・補助金を監視',
    keywords: ['システム', 'IT', 'ICT', 'DX', 'デジタル', 'AI'],
    prefectures: ['岐阜県', '愛知県'],
    types: [IntelType.tender, IntelType.subsidy],
    minScore: 70,
  },
  {
    name: '高額案件アラート',
    description: '予算5000万円以上の大型案件を監視',
    keywords: [],
    prefectures: [],
    types: [IntelType.tender],
    minScore: 75,
  },
  {
    name: '補助金チャンス',
    description: '中小企業向け補助金情報を網羅的に収集',
    keywords: ['補助金', '助成金', '中小企業'],
    prefectures: ['岐阜県', '愛知県'],
    types: [IntelType.subsidy],
    minScore: 60,
  },
  {
    name: '防災・環境案件',
    description: '防災システムと環境関連案件に特化',
    keywords: ['防災', '環境', 'エコ', 'グリーン'],
    prefectures: [],
    types: [IntelType.tender, IntelType.subsidy],
    minScore: 65,
  },
]

const alerts = [
  {
    name: '超高スコア案件アラート',
    description: 'スコア90以上の最優先案件を即座に通知',
    triggerType: AlertTrigger.HIGH_SCORE,
    conditions: { minScore: 90 },
    notifyChannels: ['email', 'slack'],
  },
  {
    name: 'AI・DXキーワードマッチ',
    description: 'AI、DX関連キーワードを含む新規案件を通知',
    triggerType: AlertTrigger.KEYWORD_MATCH,
    conditions: { keywords: ['AI', 'DX', 'デジタルトランスフォーメーション'] },
    notifyChannels: ['slack'],
  },
  {
    name: '締切1週間前アラート',
    description: '締切が1週間以内に迫っている案件を通知',
    triggerType: AlertTrigger.DEADLINE_APPROACHING,
    conditions: { daysBeforeDeadline: 7 },
    notifyChannels: ['email'],
  },
]

async function main() {
  console.log('🌱 Starting comprehensive database seeding...\n')

  // Clear existing data
  console.log('🗑️  Clearing existing data...')
  await prisma.activityLog.deleteMany()
  await prisma.alert.deleteMany()
  await prisma.watchList.deleteMany()
  await prisma.intelItemSnapshot.deleteMany()
  await prisma.intelItem.deleteMany()
  await prisma.rawPage.deleteMany()
  await prisma.sourceSite.deleteMany()
  await prisma.userPreference.deleteMany()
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

  // Seed IntelItems
  console.log('📄 Seeding IntelItems with rich metadata...')
  const createdItems = []
  for (let i = 0; i < demoIntelItems.length; i++) {
    const demo = demoIntelItems[i]

    const source = createdSources.find((s) =>
      s.prefecture === demo.prefecture &&
      (demo.type === IntelType.tender ? s.type === SiteType.tender : s.type === SiteType.subsidy)
    ) || createdSources[0]

    const mockHtml = `<html><head><title>${demo.title}</title></head><body><main><h1>${demo.title}</h1><p>${demo.body}</p></main></body></html>`
    const hash = createHash('sha256').update(mockHtml).digest('hex')

    const rawPage = await prisma.rawPage.create({
      data: {
        sourceId: source.id,
        url: `${source.url}/item-${i + 1}`,
        html: mockHtml,
        hash,
        parsed: true,
      },
    })

    const item = await prisma.intelItem.create({
      data: {
        rawPageId: rawPage.id,
        type: demo.type,
        title: demo.title,
        body: demo.body,
        publishedAt: demo.publishedDate,
        url: rawPage.url,
        tags: demo.tags,
        score: demo.score,
        status: demo.status,
        metadata: demo.metadata,
      },
    })

    createdItems.push(item)
    console.log(`  ✓ ${demo.title.substring(0, 50)}... (Score: ${demo.score})`)
  }
  console.log(`✓ Created ${createdItems.length} intel items\n`)

  // Seed WatchLists
  console.log('👀 Seeding WatchLists...')
  const createdWatchLists = []
  for (const wl of watchLists) {
    const watchList = await prisma.watchList.create({ data: wl })
    createdWatchLists.push(watchList)
    console.log(`  ✓ ${watchList.name}`)
  }
  console.log(`✓ Created ${createdWatchLists.length} watch lists\n`)

  // Seed Alerts
  console.log('🔔 Seeding Alerts...')
  for (const alert of alerts) {
    const createdAlert = await prisma.alert.create({
      data: {
        ...alert,
        watchListId: alert.name.includes('AI・DX') ? createdWatchLists[0].id : undefined,
      },
    })
    console.log(`  ✓ ${createdAlert.name}`)
  }
  console.log(`✓ Created ${alerts.length} alerts\n`)

  // Seed UserPreference
  console.log('⚙️  Seeding UserPreference...')
  await prisma.userPreference.create({
    data: {
      userId: 'system',
      notificationEmail: 'demo@example.com',
      scoringWeights: {
        keyword: 0.4,
        type: 0.3,
        metadata: 0.3,
      },
      defaultFilters: {
        minScore: 60,
        prefectures: ['岐阜県', '愛知県'],
      },
    },
  })
  console.log('✓ Created user preference\n')

  // Display statistics
  const stats = {
    sources: await prisma.sourceSite.count(),
    rawPages: await prisma.rawPage.count(),
    intelItems: await prisma.intelItem.count(),
    watchLists: await prisma.watchList.count(),
    alerts: await prisma.alert.count(),
    byType: await prisma.intelItem.groupBy({
      by: ['type'],
      _count: true,
    }),
    byStatus: await prisma.intelItem.groupBy({
      by: ['status'],
      _count: true,
    }),
  }

  console.log('📊 Database Statistics:')
  console.log(`  Source Sites: ${stats.sources}`)
  console.log(`  Raw Pages: ${stats.rawPages}`)
  console.log(`  Intel Items: ${stats.intelItems}`)
  console.log(`  Watch Lists: ${stats.watchLists}`)
  console.log(`  Alerts: ${stats.alerts}`)
  console.log('\n  Intel Items by Type:')
  stats.byType.forEach((item) => console.log(`    ${item.type}: ${item._count}`))
  console.log('\n  Intel Items by Status:')
  stats.byStatus.forEach((item) => console.log(`    ${item.status}: ${item._count}`))

  console.log('\n✅ Comprehensive seeding completed successfully!')
  console.log('\n💡 Demo Scenarios:')
  console.log('  1. High-score IT opportunities (3 starred items)')
  console.log('  2. Diverse subsidy programs across prefectures')
  console.log('  3. Active watch lists monitoring specific keywords')
  console.log('  4. Alert configurations for different trigger types')
  console.log('\n🚀 Next steps:')
  console.log('  - Start dev server: npm run dev')
  console.log('  - View intel items: http://localhost:3000/intel')
  console.log('  - Test API: curl http://localhost:3000/api/watchlists')
}

main()
  .catch((error) => {
    console.error('❌ Seeding failed:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
