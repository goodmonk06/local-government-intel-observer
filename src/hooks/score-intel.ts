/**
 * ビジネス機会度スコアリングフック
 *
 * OpenAI APIを使用して、IntelItemのビジネス機会度を0-100で評価します。
 * 将来的に以下の要素を考慮してスコアリング:
 * - 案件の規模
 * - 競争率
 * - 締切までの期間
 * - 業種マッチング
 * - 過去の類似案件実績
 */

import { prisma } from '../lib/prisma'

interface ScoringCriteria {
  // ビジネス領域 (IT, 建設, 環境など)
  businessDomain?: string[]
  // 最低予算額
  minBudget?: number
  // 評価する要素の重み付け
  weights?: {
    scale?: number // 規模の重要度
    urgency?: number // 緊急性の重要度
    competition?: number // 競争率の重要度
    relevance?: number // 関連性の重要度
  }
}

/**
 * OpenAI APIを使ってIntelItemをスコアリング
 */
export async function scoreIntelItem(
  intelItemId: string,
  criteria?: ScoringCriteria
): Promise<number> {
  const apiKey = process.env.OPENAI_API_KEY

  if (!apiKey) {
    console.warn(
      'OPENAI_API_KEY not set. Returning mock score for development.'
    )
    return generateMockScore()
  }

  const intelItem = await prisma.intelItem.findUnique({
    where: { id: intelItemId },
    include: {
      rawPage: {
        include: {
          source: true,
        },
      },
    },
  })

  if (!intelItem) {
    throw new Error(`IntelItem not found: ${intelItemId}`)
  }

  try {
    // TODO: 実際のOpenAI APIコール実装
    // 現時点ではモックスコアを返す
    const score = await callOpenAIForScoring(intelItem, criteria)

    // スコアをDBに保存
    await prisma.intelItem.update({
      where: { id: intelItemId },
      data: { score },
    })

    return score
  } catch (error) {
    console.error('Error scoring intel item:', error)
    throw error
  }
}

/**
 * 複数のIntelItemsをバッチでスコアリング
 */
export async function scoreBatch(
  intelItemIds: string[],
  criteria?: ScoringCriteria
): Promise<Map<string, number>> {
  const results = new Map<string, number>()

  for (const id of intelItemIds) {
    try {
      const score = await scoreIntelItem(id, criteria)
      results.set(id, score)
    } catch (error) {
      console.error(`Failed to score item ${id}:`, error)
    }
  }

  return results
}

/**
 * 未スコアリングのアイテムを自動スコアリング
 */
export async function autoScoreNewItems(
  criteria?: ScoringCriteria
): Promise<void> {
  const unscoredItems = await prisma.intelItem.findMany({
    where: { score: null },
    select: { id: true },
  })

  console.log(`Found ${unscoredItems.length} unscored items`)

  await scoreBatch(
    unscoredItems.map((item) => item.id),
    criteria
  )
}

/**
 * OpenAI APIを呼び出してスコアリング（将来実装）
 */
async function callOpenAIForScoring(
  intelItem: any,
  criteria?: ScoringCriteria
): Promise<number> {
  // TODO: 実際のOpenAI API実装
  // 例:
  // const response = await fetch('https://api.openai.com/v1/chat/completions', {
  //   method: 'POST',
  //   headers: {
  //     'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
  //     'Content-Type': 'application/json',
  //   },
  //   body: JSON.stringify({
  //     model: 'gpt-4',
  //     messages: [
  //       {
  //         role: 'system',
  //         content: 'あなたは地方自治体の入札・補助金情報を分析し、ビジネス機会度をスコアリングする専門家です。',
  //       },
  //       {
  //         role: 'user',
  //         content: `以下の情報をビジネス機会度として0-100でスコアリングしてください:\n\nタイトル: ${intelItem.title}\n本文: ${intelItem.body}\nタグ: ${intelItem.tags.join(', ')}`,
  //       },
  //     ],
  //   }),
  // })

  // 現時点ではモックスコアを返す
  return generateMockScore()
}

/**
 * 開発用モックスコア生成
 */
function generateMockScore(): number {
  // タグやタイプに基づいて簡易的なスコアを生成
  return Math.floor(Math.random() * 40) + 30 // 30-70の範囲
}
