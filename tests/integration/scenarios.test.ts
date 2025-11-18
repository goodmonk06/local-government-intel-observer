import { describe, it, expect, beforeEach, vi } from 'vitest'
import { factories, scenarios } from '../fixtures/factories'
import { eventEmitter, publishEvent } from '@/lib/events/emitter'
import { EventType } from '@/lib/events/types'
import { StubNotificationAdapter } from '@/lib/adapters/notification'
import { RuleBasedScoringAdapter } from '@/lib/adapters/scoring'
import { InMemoryStorageAdapter } from '@/lib/adapters/storage'
import { IntelType, IntelItemStatus, AlertTrigger } from '@prisma/client'
import {
  registerHighScoreNotificationHandler,
  registerAlertTriggerHandler,
  registerWatchListMatchHandler,
} from '@/lib/events/handlers'

describe('End-to-End Integration Scenarios', () => {
  let notificationAdapter: StubNotificationAdapter
  let scoringAdapter: RuleBasedScoringAdapter
  let storageAdapter: InMemoryStorageAdapter

  beforeEach(() => {
    // Reset adapters
    notificationAdapter = new StubNotificationAdapter()
    scoringAdapter = new RuleBasedScoringAdapter({
      keywordWeights: { AI: 20, システム: 15, DX: 18 },
      typeScores: { [IntelType.tender]: 30, [IntelType.subsidy]: 25, [IntelType.project]: 20, [IntelType.announcement]: 10 },
      metadataBonus: { hasBudget: 10, hasDeadline: 5 },
    })
    storageAdapter = new InMemoryStorageAdapter()

    // Clear event handlers
    eventEmitter.removeAllHandlers()

    // Register event handlers with adapters
    registerHighScoreNotificationHandler(notificationAdapter, 80)
    registerAlertTriggerHandler(notificationAdapter)
    registerWatchListMatchHandler(notificationAdapter)
  })

  describe('High Score IT Opportunity Scenario', () => {
    it('should create a complete high-score opportunity flow', async () => {
      const { source, rawPage, intelItem } = scenarios.highScoreITOpportunity()

      expect(source.type).toBe('tender')
      expect(source.prefecture).toBe('東京都')
      expect(intelItem.score).toBeGreaterThan(90)
      expect(intelItem.status).toBe(IntelItemStatus.STARRED)
      expect(intelItem.metadata).toHaveProperty('budget')
    })

    it('should trigger high-score notification', async () => {
      const { intelItem } = scenarios.highScoreITOpportunity()

      await publishEvent(EventType.HIGH_SCORE_DETECTED, {
        intelItemId: intelItem.id,
        score: intelItem.score,
        threshold: 80,
        title: intelItem.title,
        url: intelItem.url,
      })

      const notifications = notificationAdapter.getSentNotifications()
      expect(notifications).toHaveLength(1)
      expect(notifications[0].title).toContain('High-Score')
      expect(notifications[0].title).toContain(String(intelItem.score))
      expect(notifications[0].priority).toBe('high')
    })
  })

  describe('WatchList with Alerts Scenario', () => {
    it('should create watch list with multiple alerts', () => {
      const { watchList, alerts } = scenarios.watchListWithAlerts()

      expect(watchList.name).toBe('AI案件ウォッチ')
      expect(watchList.keywords).toContain('AI')
      expect(watchList.minScore).toBe(80)
      expect(alerts).toHaveLength(2)
      expect(alerts[0].triggerType).toBe(AlertTrigger.HIGH_SCORE)
      expect(alerts[1].triggerType).toBe(AlertTrigger.KEYWORD_MATCH)
    })

    it('should trigger alerts when conditions match', async () => {
      const { watchList, alerts } = scenarios.watchListWithAlerts()

      // Trigger high score alert
      await publishEvent(EventType.ALERT_TRIGGERED, {
        alertId: alerts[0].id,
        alertName: alerts[0].name,
        triggerType: alerts[0].triggerType,
        matchedItemId: 'intel_123',
        matchedItemTitle: 'AI Development Project',
        conditions: alerts[0].conditions,
      })

      // Trigger keyword match alert
      await publishEvent(EventType.ALERT_TRIGGERED, {
        alertId: alerts[1].id,
        alertName: alerts[1].name,
        triggerType: alerts[1].triggerType,
        matchedItemId: 'intel_456',
        matchedItemTitle: 'Deep Learning Research',
        conditions: alerts[1].conditions,
      })

      const notifications = notificationAdapter.getSentNotifications()
      expect(notifications).toHaveLength(2)
      expect(notifications[0].title).toContain(alerts[0].name)
      expect(notifications[1].title).toContain(alerts[1].name)
    })

    it('should match watch list keywords', async () => {
      const { watchList } = scenarios.watchListWithAlerts()

      const intelItem = factories.intelItem({
        title: 'AI活用ディープラーニング基盤構築',
        tags: ['AI', 'ディープラーニング'],
        score: 88,
      })

      await publishEvent(EventType.WATCHLIST_MATCHED, {
        watchListId: watchList.id,
        watchListName: watchList.name,
        intelItemId: intelItem.id,
        intelItemTitle: intelItem.title,
        matchedKeywords: ['AI', 'ディープラーニング'],
      })

      const notifications = notificationAdapter.getSentNotifications()
      expect(notifications).toHaveLength(1)
      expect(notifications[0].title).toContain('WatchList Match')
      expect(notifications[0].message).toContain('AI, ディープラーニング')
    })
  })

  describe('Complete User Setup Scenario', () => {
    it('should create complete user configuration', () => {
      const { userPref, watchList, alert } = scenarios.completeUserSetup()

      expect(userPref.userId).toBe('demo_user')
      expect(userPref.notificationEmail).toBe('demo@example.com')
      expect(userPref.scoringWeights).toHaveProperty('keyword')
      expect(watchList.userId).toBe('demo_user')
      expect(alert.userId).toBe('demo_user')
      expect(alert.watchListId).toBe(watchList.id)
    })

    it('should have consistent user preferences', () => {
      const { userPref } = scenarios.completeUserSetup()

      const weights = userPref.scoringWeights as any
      expect(weights.keyword + weights.type + weights.metadata).toBeCloseTo(1.0)
    })
  })

  describe('Complete Scraping Workflow', () => {
    it('should handle full scraping to notification flow', async () => {
      const eventLog: EventType[] = []

      // Track all events
      const trackEvent = (type: EventType) => () => eventLog.push(type)

      eventEmitter.on(EventType.SCRAPE_STARTED, trackEvent(EventType.SCRAPE_STARTED))
      eventEmitter.on(EventType.PARSE_STARTED, trackEvent(EventType.PARSE_STARTED))
      eventEmitter.on(EventType.PARSE_COMPLETED, trackEvent(EventType.PARSE_COMPLETED))
      eventEmitter.on(EventType.INTEL_ITEM_CREATED, trackEvent(EventType.INTEL_ITEM_CREATED))
      eventEmitter.on(EventType.INTEL_ITEM_SCORED, trackEvent(EventType.INTEL_ITEM_SCORED))
      eventEmitter.on(EventType.HIGH_SCORE_DETECTED, trackEvent(EventType.HIGH_SCORE_DETECTED))
      eventEmitter.on(EventType.SCRAPE_COMPLETED, trackEvent(EventType.SCRAPE_COMPLETED))

      const source = factories.sourceSite({
        name: '東京都入札情報',
        url: 'https://www.metro.tokyo.lg.jp/tender',
        type: 'tender',
        prefecture: '東京都',
      })

      // 1. Start scraping
      await publishEvent(EventType.SCRAPE_STARTED, {
        sourceId: source.id,
        sourceName: source.name,
        url: source.url,
      })

      // 2. Parse page
      const rawPage = factories.rawPage({
        sourceId: source.id,
        html: '<html><body>AI開発案件</body></html>',
      })

      await publishEvent(EventType.PARSE_STARTED, {
        rawPageId: rawPage.id,
      })

      await publishEvent(EventType.PARSE_COMPLETED, {
        rawPageId: rawPage.id,
        itemsExtracted: 1,
      })

      // 3. Create intel item
      const intelItem = factories.intelItem({
        rawPageId: rawPage.id,
        title: 'AI活用システム開発',
        type: IntelType.tender,
        tags: ['AI', 'システム'],
      })

      await publishEvent(EventType.INTEL_ITEM_CREATED, {
        intelItemId: intelItem.id,
        type: intelItem.type,
        title: intelItem.title,
        tags: intelItem.tags,
      })

      // 4. Score item
      const score = await scoringAdapter.score({
        title: intelItem.title,
        body: intelItem.body,
        type: intelItem.type as IntelType,
        tags: intelItem.tags,
        metadata: intelItem.metadata,
      })

      await publishEvent(EventType.INTEL_ITEM_SCORED, {
        intelItemId: intelItem.id,
        score,
        scoringMethod: 'rule-based',
      })

      // 5. Detect high score
      if (score >= 80) {
        await publishEvent(EventType.HIGH_SCORE_DETECTED, {
          intelItemId: intelItem.id,
          score,
          threshold: 80,
          title: intelItem.title,
          url: intelItem.url,
        })
      }

      // 6. Complete scraping
      await publishEvent(EventType.SCRAPE_COMPLETED, {
        sourceId: source.id,
        sourceName: source.name,
        pagesScraped: 1,
        duration: 3000,
      })

      // Verify event flow
      expect(eventLog).toContain(EventType.SCRAPE_STARTED)
      expect(eventLog).toContain(EventType.PARSE_STARTED)
      expect(eventLog).toContain(EventType.PARSE_COMPLETED)
      expect(eventLog).toContain(EventType.INTEL_ITEM_CREATED)
      expect(eventLog).toContain(EventType.INTEL_ITEM_SCORED)
      expect(eventLog).toContain(EventType.SCRAPE_COMPLETED)

      // Verify notification was sent for high score
      const notifications = notificationAdapter.getSentNotifications()
      if (score >= 80) {
        expect(notifications.length).toBeGreaterThan(0)
        expect(notifications[0].title).toContain('High-Score')
      }
    })
  })

  describe('Multi-Channel Notification Flow', () => {
    it('should send notifications through multiple channels', async () => {
      const emailAdapter = new StubNotificationAdapter()
      const slackAdapter = new StubNotificationAdapter()

      eventEmitter.removeAllHandlers()

      // Register handlers for both channels
      eventEmitter.on(EventType.HIGH_SCORE_DETECTED, async (event) => {
        await emailAdapter.send({
          title: `[Email] High Score: ${event.payload.title}`,
          message: `Score: ${event.payload.score}`,
          priority: 'high',
        })

        await slackAdapter.send({
          title: `[Slack] High Score: ${event.payload.title}`,
          message: `Score: ${event.payload.score}`,
          priority: 'high',
        })
      })

      await publishEvent(EventType.HIGH_SCORE_DETECTED, {
        intelItemId: 'intel_123',
        score: 95,
        threshold: 80,
        title: 'Premium Opportunity',
        url: 'https://example.com/tender/123',
      })

      expect(emailAdapter.getSentNotifications()).toHaveLength(1)
      expect(slackAdapter.getSentNotifications()).toHaveLength(1)
      expect(emailAdapter.getSentNotifications()[0].title).toContain('[Email]')
      expect(slackAdapter.getSentNotifications()[0].title).toContain('[Slack]')
    })
  })

  describe('Storage Integration', () => {
    it('should store and retrieve parsed HTML', async () => {
      const rawPage = factories.rawPage({
        html: '<html><body><h1>岐阜市入札情報</h1><p>詳細...</p></body></html>',
      })

      const key = `raw-pages/${rawPage.id}.html`
      await storageAdapter.upload(key, rawPage.html, 'text/html')

      expect(await storageAdapter.exists(key)).toBe(true)

      const retrieved = await storageAdapter.download(key)
      expect(retrieved.toString()).toBe(rawPage.html)
    })

    it('should store export data', async () => {
      const intelItems = [
        factories.intelItem({ title: 'Item 1', score: 85 }),
        factories.intelItem({ title: 'Item 2', score: 78 }),
        factories.intelItem({ title: 'Item 3', score: 92 }),
      ]

      const exportData = JSON.stringify(intelItems, null, 2)
      const key = `exports/intel-items-${Date.now()}.json`

      await storageAdapter.upload(key, exportData, 'application/json')

      const retrieved = await storageAdapter.download(key)
      const parsed = JSON.parse(retrieved.toString())

      expect(parsed).toHaveLength(3)
      expect(parsed[0].title).toBe('Item 1')
      expect(parsed[2].score).toBe(92)
    })
  })

  describe('Activity Logging Scenario', () => {
    it('should log user activities', async () => {
      const activityLogs = []

      // User creates watch list
      activityLogs.push(
        factories.activityLog({
          userId: 'user_123',
          action: 'CREATE',
          entityType: 'WatchList',
          entityId: 'wl_456',
          metadata: { name: 'AI案件監視' },
        })
      )

      // User creates alert
      activityLogs.push(
        factories.activityLog({
          userId: 'user_123',
          action: 'CREATE',
          entityType: 'Alert',
          entityId: 'alert_789',
          metadata: { watchListId: 'wl_456', triggerType: 'HIGH_SCORE' },
        })
      )

      // User views intel item
      activityLogs.push(
        factories.activityLog({
          userId: 'user_123',
          action: 'VIEW',
          entityType: 'IntelItem',
          entityId: 'intel_012',
        })
      )

      // User stars intel item
      activityLogs.push(
        factories.activityLog({
          userId: 'user_123',
          action: 'UPDATE',
          entityType: 'IntelItem',
          entityId: 'intel_012',
          metadata: { changes: { status: 'STARRED' } },
        })
      )

      expect(activityLogs).toHaveLength(4)
      expect(activityLogs[0].action).toBe('CREATE')
      expect(activityLogs[1].entityType).toBe('Alert')
      expect(activityLogs[2].action).toBe('VIEW')
      expect(activityLogs[3].metadata).toHaveProperty('changes')
    })
  })

  describe('Scoring with Multiple Adapters', () => {
    it('should score items consistently', async () => {
      const testItems = [
        {
          title: 'AI活用DXシステム開発',
          body: 'AIとDXを活用したシステム開発',
          tags: ['AI', 'DX', 'システム'],
        },
        {
          title: '道路舗装工事',
          body: '市内道路の舗装工事',
          tags: ['建設', '工事'],
        },
        {
          title: 'システム保守委託',
          body: '既存システムの保守',
          tags: ['システム', '保守'],
        },
      ]

      const scores = await Promise.all(
        testItems.map((item) =>
          scoringAdapter.score({
            title: item.title,
            body: item.body,
            type: IntelType.tender,
            tags: item.tags,
            metadata: {},
          })
        )
      )

      // AI/DX item should score highest
      expect(scores[0]).toBeGreaterThan(scores[1])
      expect(scores[0]).toBeGreaterThan(scores[2])

      // All scores should be within valid range
      scores.forEach((score) => {
        expect(score).toBeGreaterThanOrEqual(0)
        expect(score).toBeLessThanOrEqual(100)
      })
    })
  })
})
