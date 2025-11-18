/**
 * Scoring adapter interface
 *
 * Provides abstraction for different scoring strategies.
 * Can integrate with OpenAI, custom ML models, or rule-based scoring.
 */

export interface ScoringContext {
  title: string
  body: string
  type: string
  tags: string[]
  publishedAt?: Date | null
  metadata?: Record<string, any>
}

export interface ScoringResult {
  score: number // 0-100
  confidence?: number // 0-1
  reasoning?: string
  factors?: Record<string, number>
}

export interface IScoringAdapter {
  /**
   * Calculate score for an intel item
   */
  score(context: ScoringContext): Promise<ScoringResult>

  /**
   * Validate adapter configuration
   */
  isConfigured(): boolean
}

/**
 * Rule-based scoring adapter
 */
export class RuleBasedScoringAdapter implements IScoringAdapter {
  constructor(
    private config: {
      keywordWeights?: Record<string, number>
      typeWeights?: Record<string, number>
      baseScore?: number
    } = {}
  ) {}

  async score(context: ScoringContext): Promise<ScoringResult> {
    let score = this.config.baseScore || 50
    const factors: Record<string, number> = {}

    // Score based on keywords in title and body
    const text = `${context.title} ${context.body}`.toLowerCase()
    const keywordWeights = this.config.keywordWeights || this.getDefaultKeywordWeights()

    for (const [keyword, weight] of Object.entries(keywordWeights)) {
      if (text.includes(keyword.toLowerCase())) {
        score += weight
        factors[`keyword_${keyword}`] = weight
      }
    }

    // Score based on type
    const typeWeights = this.config.typeWeights || this.getDefaultTypeWeights()
    const typeWeight = typeWeights[context.type] || 0
    score += typeWeight
    if (typeWeight !== 0) {
      factors[`type_${context.type}`] = typeWeight
    }

    // Score based on tags
    for (const tag of context.tags) {
      const tagWeight = keywordWeights[tag.toLowerCase()] || 0
      score += tagWeight / 2 // Tags have half the weight of body keywords
      if (tagWeight !== 0) {
        factors[`tag_${tag}`] = tagWeight / 2
      }
    }

    // Normalize score to 0-100
    score = Math.max(0, Math.min(100, score))

    return {
      score: Math.round(score * 10) / 10, // Round to 1 decimal
      confidence: 0.7,
      reasoning: 'Rule-based scoring using keyword and type weights',
      factors,
    }
  }

  isConfigured(): boolean {
    return true
  }

  private getDefaultKeywordWeights(): Record<string, number> {
    return {
      'システム': 10,
      'it': 15,
      'ict': 15,
      'デジタル': 12,
      'ai': 20,
      'dx': 18,
      '建設': 8,
      '環境': 7,
      '補助金': 5,
      '入札': 5,
    }
  }

  private getDefaultTypeWeights(): Record<string, number> {
    return {
      tender: 10,
      subsidy: 15,
      news: 0,
    }
  }
}

/**
 * OpenAI-based scoring adapter
 */
export class OpenAIScoringAdapter implements IScoringAdapter {
  constructor(private apiKey: string) {}

  async score(context: ScoringContext): Promise<ScoringResult> {
    if (!this.isConfigured()) {
      throw new Error('OpenAI API key not configured')
    }

    // TODO: Implement actual OpenAI API call
    console.log('[OpenAI] Scoring request:', context.title)

    // Example implementation:
    // const response = await fetch('https://api.openai.com/v1/chat/completions', {
    //   method: 'POST',
    //   headers: {
    //     'Authorization': `Bearer ${this.apiKey}`,
    //     'Content-Type': 'application/json',
    //   },
    //   body: JSON.stringify({
    //     model: 'gpt-4',
    //     messages: [
    //       {
    //         role: 'system',
    //         content: 'You are an expert at evaluating government procurement opportunities. Return a JSON with score (0-100) and reasoning.',
    //       },
    //       {
    //         role: 'user',
    //         content: `Evaluate this opportunity:\nTitle: ${context.title}\nDescription: ${context.body.substring(0, 500)}`,
    //       },
    //     ],
    //   }),
    // })

    // For now, fallback to rule-based scoring
    const fallback = new RuleBasedScoringAdapter()
    return fallback.score(context)
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey)
  }
}

/**
 * Mock/Stub scoring adapter for testing
 */
export class StubScoringAdapter implements IScoringAdapter {
  constructor(private mockScore: number = 50) {}

  async score(context: ScoringContext): Promise<ScoringResult> {
    return {
      score: this.mockScore,
      confidence: 1.0,
      reasoning: 'Mock score for testing',
    }
  }

  isConfigured(): boolean {
    return true
  }

  setMockScore(score: number): void {
    this.mockScore = score
  }
}
