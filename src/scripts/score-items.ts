/**
 * IntelItemsにビジネス機会度スコアを付与するスクリプト
 */

import { prisma } from '../lib/prisma'
import { autoScoreNewItems } from '../hooks/score-intel'

async function main() {
  console.log('🎯 Starting automatic scoring...\n')

  // カスタムスコアリング基準（オプション）
  const criteria = {
    businessDomain: ['IT関連', '建設', '環境'],
    weights: {
      scale: 0.3,
      urgency: 0.2,
      competition: 0.2,
      relevance: 0.3,
    },
  }

  await autoScoreNewItems(criteria)

  // スコア統計を表示
  const scoredItems = await prisma.intelItem.findMany({
    where: { score: { not: null } },
    select: { score: true, type: true },
  })

  if (scoredItems.length > 0) {
    const avgScore =
      scoredItems.reduce((sum, item) => sum + (item.score || 0), 0) /
      scoredItems.length

    const highScoreItems = scoredItems.filter((item) => (item.score || 0) >= 70)

    console.log('\n📊 Scoring Statistics:')
    console.log(`   Total scored items: ${scoredItems.length}`)
    console.log(`   Average score: ${avgScore.toFixed(1)}`)
    console.log(`   High score items (≥70): ${highScoreItems.length}`)

    // タイプ別平均スコア
    const typeStats = ['tender', 'subsidy', 'news'].map((type) => {
      const typeItems = scoredItems.filter((item) => item.type === type)
      const avg =
        typeItems.length > 0
          ? typeItems.reduce((sum, item) => sum + (item.score || 0), 0) /
            typeItems.length
          : 0
      return { type, avg, count: typeItems.length }
    })

    console.log('\n📈 Average Score by Type:')
    typeStats.forEach((stat) => {
      if (stat.count > 0) {
        console.log(`   ${stat.type}: ${stat.avg.toFixed(1)} (${stat.count} items)`)
      }
    })
  }

  console.log('\n✅ Scoring completed!')
}

main()
  .catch((error) => {
    console.error('Error:', error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
