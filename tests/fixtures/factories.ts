/**
 * Test data factories
 *
 * Provides helper functions for generating test data
 */

import { SiteType, IntelType, IntelItemStatus, AlertTrigger } from '@prisma/client'
import { createHash } from 'crypto'

let idCounter = 0

function generateId(prefix: string = 'test'): string {
  return `${prefix}_${Date.now()}_${idCounter++}`
}

export const factories = {
  sourceSite: (overrides: any = {}) => ({
    id: generateId('src'),
    name: overrides.name || 'Test Source Site',
    url: overrides.url || 'https://test.example.com',
    type: overrides.type || SiteType.tender,
    prefecture: overrides.prefecture || 'テスト県',
    isActive: overrides.isActive ?? true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }),

  rawPage: (overrides: any = {}) => {
    const html = overrides.html || '<html><body><h1>Test</h1></body></html>'
    return {
      id: generateId('raw'),
      sourceId: overrides.sourceId || generateId('src'),
      fetchedAt: new Date(),
      url: overrides.url || 'https://test.example.com/page',
      html,
      hash: createHash('sha256').update(html).digest('hex'),
      parsed: overrides.parsed ?? false,
      ...overrides,
    }
  },

  intelItem: (overrides: any = {}) => ({
    id: generateId('intel'),
    rawPageId: overrides.rawPageId || generateId('raw'),
    type: overrides.type || IntelType.tender,
    title: overrides.title || 'Test Intel Item',
    body: overrides.body || 'Test body content',
    publishedAt: overrides.publishedAt || new Date(),
    url: overrides.url || 'https://test.example.com/item',
    tags: overrides.tags || ['test'],
    score: overrides.score ?? 50,
    status: overrides.status || IntelItemStatus.NEW,
    metadata: overrides.metadata || {},
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }),

  watchList: (overrides: any = {}) => ({
    id: generateId('wl'),
    name: overrides.name || 'Test Watch List',
    description: overrides.description || null,
    userId: overrides.userId || 'test_user',
    keywords: overrides.keywords || ['test'],
    prefectures: overrides.prefectures || [],
    types: overrides.types || [],
    minScore: overrides.minScore ?? null,
    isActive: overrides.isActive ?? true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }),

  alert: (overrides: any = {}) => ({
    id: generateId('alert'),
    watchListId: overrides.watchListId || null,
    name: overrides.name || 'Test Alert',
    description: overrides.description || null,
    userId: overrides.userId || 'test_user',
    triggerType: overrides.triggerType || AlertTrigger.HIGH_SCORE,
    conditions: overrides.conditions || {},
    notifyChannels: overrides.notifyChannels || ['email'],
    isActive: overrides.isActive ?? true,
    lastTriggeredAt: overrides.lastTriggeredAt || null,
    triggerCount: overrides.triggerCount || 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }),

  userPreference: (overrides: any = {}) => ({
    id: generateId('pref'),
    userId: overrides.userId || 'test_user',
    notificationEmail: overrides.notificationEmail || null,
    slackWebhookUrl: overrides.slackWebhookUrl || null,
    scoringWeights: overrides.scoringWeights || {},
    defaultFilters: overrides.defaultFilters || {},
    uiPreferences: overrides.uiPreferences || {},
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }),

  activityLog: (overrides: any = {}) => ({
    id: generateId('log'),
    userId: overrides.userId || 'test_user',
    action: overrides.action || 'CREATE',
    entityType: overrides.entityType || 'IntelItem',
    entityId: overrides.entityId || null,
    metadata: overrides.metadata || {},
    ipAddress: overrides.ipAddress || null,
    userAgent: overrides.userAgent || null,
    createdAt: new Date(),
    ...overrides,
  }),
}

// Scenario builders
export const scenarios = {
  /**
   * High-score IT opportunity scenario
   */
  highScoreITOpportunity: () => {
    const source = factories.sourceSite({
      name: '東京都入札情報',
      type: SiteType.tender,
      prefecture: '東京都',
    })

    const rawPage = factories.rawPage({
      sourceId: source.id,
      html: '<html><head><title>AI開発案件</title></head><body>AI活用システム開発</body></html>',
      parsed: true,
    })

    const intelItem = factories.intelItem({
      rawPageId: rawPage.id,
      title: 'AI活用業務システム開発委託',
      body: 'AIを活用した業務効率化システムの開発。予算1億円。',
      type: IntelType.tender,
      tags: ['AI', 'IT関連', '入札'],
      score: 92,
      status: IntelItemStatus.STARRED,
      metadata: { budget: 100000000, priority: 'high' },
    })

    return { source, rawPage, intelItem }
  },

  /**
   * Watch list with alerts scenario
   */
  watchListWithAlerts: () => {
    const watchList = factories.watchList({
      name: 'AI案件ウォッチ',
      keywords: ['AI', '機械学習', 'ディープラーニング'],
      prefectures: ['東京都', '神奈川県'],
      types: [IntelType.tender],
      minScore: 80,
    })

    const alert1 = factories.alert({
      watchListId: watchList.id,
      name: '超高スコアアラート',
      triggerType: AlertTrigger.HIGH_SCORE,
      conditions: { minScore: 90 },
      notifyChannels: ['email', 'slack'],
    })

    const alert2 = factories.alert({
      watchListId: watchList.id,
      name: 'AIキーワードマッチ',
      triggerType: AlertTrigger.KEYWORD_MATCH,
      conditions: { keywords: ['AI', 'ディープラーニング'] },
      notifyChannels: ['slack'],
    })

    return { watchList, alerts: [alert1, alert2] }
  },

  /**
   * Complete user setup scenario
   */
  completeUserSetup: () => {
    const userPref = factories.userPreference({
      userId: 'demo_user',
      notificationEmail: 'demo@example.com',
      scoringWeights: {
        keyword: 0.4,
        type: 0.3,
        metadata: 0.3,
      },
      defaultFilters: {
        minScore: 70,
        prefectures: ['東京都', '神奈川県'],
      },
    })

    const watchList = factories.watchList({
      userId: 'demo_user',
      name: 'メインウォッチリスト',
      keywords: ['システム', 'IT', 'DX'],
      minScore: 75,
    })

    const alert = factories.alert({
      userId: 'demo_user',
      watchListId: watchList.id,
      name: 'デイリーダイジェスト',
      triggerType: AlertTrigger.NEW_ITEM,
    })

    return { userPref, watchList, alert }
  },
}
