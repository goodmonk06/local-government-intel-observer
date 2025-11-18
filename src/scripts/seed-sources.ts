/**
 * Seed script to populate SourceSite database with local government websites
 */

import { prisma } from '../lib/prisma'
import { SiteType } from '@prisma/client'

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

async function main() {
  console.log('🌱 Seeding SourceSite data...\n')

  let created = 0
  let skipped = 0

  for (const site of sourceSites) {
    const existing = await prisma.sourceSite.findUnique({
      where: { url: site.url },
    })

    if (existing) {
      console.log(`⏭  ${site.name} (already exists)`)
      skipped++
    } else {
      await prisma.sourceSite.create({ data: site })
      console.log(`✓ ${site.name}`)
      created++
    }
  }

  console.log(`\n📊 Summary:`)
  console.log(`   Created: ${created}`)
  console.log(`   Skipped: ${skipped}`)
  console.log(`   Total: ${sourceSites.length}`)
}

main()
  .catch((error) => {
    console.error('Error:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
