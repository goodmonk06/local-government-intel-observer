/**
 * Example scraper for local government websites
 *
 * このスクリプトは、自治体の入札情報・補助金情報サイトから
 * データを収集するサンプルです。
 */

import { Scraper } from '../lib/scraper'
import { prisma } from '../lib/prisma'
import { SiteType } from '@prisma/client'

async function main() {
  // サンプル監視サイトを登録
  const sampleSites = [
    {
      name: '岐阜市入札情報',
      url: 'https://www.city.gifu.lg.jp/shisei/1008/1047/index.html',
      type: SiteType.tender,
      prefecture: '岐阜県',
    },
    {
      name: '名古屋市入札情報',
      url: 'https://www.city.nagoya.jp/jigyou/category/39-14-0-0-0-0-0-0-0-0.html',
      type: SiteType.tender,
      prefecture: '愛知県',
    },
    {
      name: '岐阜県補助金情報',
      url: 'https://www.pref.gifu.lg.jp/page/4003.html',
      type: SiteType.subsidy,
      prefecture: '岐阜県',
    },
    {
      name: '愛知県補助金情報',
      url: 'https://www.pref.aichi.jp/soshiki/zaisei/hojokin-top.html',
      type: SiteType.subsidy,
      prefecture: '愛知県',
    },
  ]

  console.log('📍 Registering source sites...')

  const sources = []
  for (const site of sampleSites) {
    const source = await prisma.sourceSite.upsert({
      where: { url: site.url },
      update: {},
      create: site,
    })
    sources.push(source)
    console.log(`✓ ${source.name}`)
  }

  console.log('\n🌐 Starting scraper...')
  const scraper = new Scraper()
  await scraper.init({ headless: true })

  try {
    for (const source of sources) {
      console.log(`\n📥 Scraping: ${source.name}`)
      console.log(`   URL: ${source.url}`)

      try {
        const hash = await scraper.scrapeUrl(source.id, source.url)
        console.log(`   ✓ Saved with hash: ${hash.substring(0, 8)}...`)
      } catch (error) {
        console.error(`   ✗ Error: ${error instanceof Error ? error.message : error}`)
      }
    }
  } finally {
    await scraper.close()
  }

  // 統計を表示
  const stats = await prisma.rawPage.groupBy({
    by: ['sourceId'],
    _count: true,
  })

  console.log('\n📊 Scraping Summary:')
  for (const stat of stats) {
    const source = sources.find((s) => s.id === stat.sourceId)
    console.log(`   ${source?.name}: ${stat._count} pages`)
  }

  console.log('\n✅ Scraping completed!')
}

main()
  .catch((error) => {
    console.error('Error:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
