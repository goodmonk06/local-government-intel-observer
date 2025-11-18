/**
 * Parse raw HTML pages and create IntelItems
 */

import { prisma } from '../lib/prisma'
import { HTMLParser } from '../lib/parser'

async function main() {
  console.log('🔍 Parsing raw pages...\n')

  // 未パースのRawPageを取得
  const rawPages = await prisma.rawPage.findMany({
    where: { parsed: false },
    include: {
      source: true,
    },
  })

  if (rawPages.length === 0) {
    console.log('No raw pages to parse.')
    return
  }

  console.log(`Found ${rawPages.length} raw pages to parse.\n`)

  const parser = new HTMLParser()
  let parsed = 0
  let errors = 0

  for (const rawPage of rawPages) {
    try {
      console.log(`📄 Parsing: ${rawPage.url}`)

      // HTMLをパース
      const intelItems = parser.parse(
        rawPage.html,
        rawPage.url,
        rawPage.source.type
      )

      // IntelItemsを作成
      for (const item of intelItems) {
        await prisma.intelItem.create({
          data: {
            rawPageId: rawPage.id,
            type: item.type,
            title: item.title,
            body: item.body.substring(0, 5000), // 5000文字まで
            publishedAt: item.publishedAt,
            url: item.url,
            tags: item.tags,
          },
        })

        console.log(`   ✓ Created IntelItem: ${item.title.substring(0, 50)}...`)
        console.log(`     Type: ${item.type}`)
        console.log(`     Tags: ${item.tags.join(', ')}`)
      }

      // RawPageをパース済みとしてマーク
      await prisma.rawPage.update({
        where: { id: rawPage.id },
        data: { parsed: true },
      })

      parsed++
    } catch (error) {
      console.error(`   ✗ Error parsing ${rawPage.url}:`, error)
      errors++
    }
  }

  console.log(`\n📊 Parsing Summary:`)
  console.log(`   Parsed: ${parsed}`)
  console.log(`   Errors: ${errors}`)

  // IntelItemsの統計を表示
  const stats = await prisma.intelItem.groupBy({
    by: ['type'],
    _count: true,
  })

  console.log(`\n📈 IntelItems by type:`)
  for (const stat of stats) {
    console.log(`   ${stat.type}: ${stat._count}`)
  }

  console.log('\n✅ Parsing completed!')
}

main()
  .catch((error) => {
    console.error('Error:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
