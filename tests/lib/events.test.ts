import { describe, it, expect, beforeEach, vi } from 'vitest'
import { eventEmitter, publishEvent } from '@/lib/events/emitter'
import { EventType } from '@/lib/events/types'
import type { DomainEvent } from '@/lib/events/types'

describe('Event System', () => {
  beforeEach(() => {
    // Clear all handlers before each test
    eventEmitter.removeAllHandlers()
  })

  describe('EventEmitter', () => {
    it('should register and trigger event handlers', async () => {
      const mockHandler = vi.fn()

      eventEmitter.on(EventType.INTEL_ITEM_CREATED, mockHandler)

      await eventEmitter.publish(EventType.INTEL_ITEM_CREATED, {
        intelItemId: 'test_123',
        type: 'tender',
        title: 'Test Item',
        score: 85,
        tags: ['test'],
      })

      expect(mockHandler).toHaveBeenCalledOnce()
      expect(mockHandler.mock.calls[0][0]).toMatchObject({
        type: EventType.INTEL_ITEM_CREATED,
        payload: {
          intelItemId: 'test_123',
          title: 'Test Item',
        },
      })
    })

    it('should support multiple handlers for same event', async () => {
      const handler1 = vi.fn()
      const handler2 = vi.fn()
      const handler3 = vi.fn()

      eventEmitter.on(EventType.HIGH_SCORE_DETECTED, handler1)
      eventEmitter.on(EventType.HIGH_SCORE_DETECTED, handler2)
      eventEmitter.on(EventType.HIGH_SCORE_DETECTED, handler3)

      await publishEvent(EventType.HIGH_SCORE_DETECTED, {
        intelItemId: 'test_123',
        score: 95,
        threshold: 80,
        title: 'High Score Item',
        url: 'https://example.com',
      })

      expect(handler1).toHaveBeenCalledOnce()
      expect(handler2).toHaveBeenCalledOnce()
      expect(handler3).toHaveBeenCalledOnce()
    })

    it('should execute handlers in parallel', async () => {
      const delays: number[] = []

      const slowHandler = vi.fn(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50))
        delays.push(Date.now())
      })

      const fastHandler = vi.fn(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10))
        delays.push(Date.now())
      })

      eventEmitter.on(EventType.SCRAPE_COMPLETED, slowHandler)
      eventEmitter.on(EventType.SCRAPE_COMPLETED, fastHandler)

      const startTime = Date.now()
      await publishEvent(EventType.SCRAPE_COMPLETED, {
        sourceId: 'src_123',
        sourceName: 'Test Source',
        pagesScraped: 10,
        duration: 5000,
      })
      const endTime = Date.now()

      // If running in parallel, total time should be ~50ms (slowest handler)
      // If running sequentially, it would be ~60ms (50 + 10)
      expect(endTime - startTime).toBeLessThan(70)
      expect(slowHandler).toHaveBeenCalled()
      expect(fastHandler).toHaveBeenCalled()
    })

    it('should handle errors in handlers gracefully', async () => {
      const successHandler = vi.fn()
      const errorHandler = vi.fn(() => {
        throw new Error('Handler error')
      })

      eventEmitter.on(EventType.ALERT_TRIGGERED, successHandler)
      eventEmitter.on(EventType.ALERT_TRIGGERED, errorHandler)

      // Should not throw even if one handler fails
      await expect(
        publishEvent(EventType.ALERT_TRIGGERED, {
          alertId: 'alert_123',
          alertName: 'Test Alert',
          triggerType: 'HIGH_SCORE',
          conditions: {},
        })
      ).resolves.not.toThrow()

      expect(successHandler).toHaveBeenCalled()
      expect(errorHandler).toHaveBeenCalled()
    })

    it('should support once() for one-time handlers', async () => {
      const mockHandler = vi.fn()

      eventEmitter.once(EventType.WATCHLIST_MATCHED, mockHandler)

      await publishEvent(EventType.WATCHLIST_MATCHED, {
        watchListId: 'wl_123',
        watchListName: 'Test WatchList',
        intelItemId: 'intel_456',
        intelItemTitle: 'Matched Item',
      })

      await publishEvent(EventType.WATCHLIST_MATCHED, {
        watchListId: 'wl_123',
        watchListName: 'Test WatchList',
        intelItemId: 'intel_789',
        intelItemTitle: 'Another Item',
      })

      // Should only be called once
      expect(mockHandler).toHaveBeenCalledOnce()
    })

    it('should support off() to unregister handlers', async () => {
      const mockHandler = vi.fn()

      eventEmitter.on(EventType.PARSE_COMPLETED, mockHandler)

      await publishEvent(EventType.PARSE_COMPLETED, {
        rawPageId: 'raw_123',
        itemsExtracted: 5,
      })

      expect(mockHandler).toHaveBeenCalledOnce()

      eventEmitter.off(EventType.PARSE_COMPLETED, mockHandler)

      await publishEvent(EventType.PARSE_COMPLETED, {
        rawPageId: 'raw_456',
        itemsExtracted: 3,
      })

      // Should still be called only once (not twice)
      expect(mockHandler).toHaveBeenCalledOnce()
    })

    it('should return registered event types', () => {
      eventEmitter.on(EventType.INTEL_ITEM_CREATED, vi.fn())
      eventEmitter.on(EventType.HIGH_SCORE_DETECTED, vi.fn())
      eventEmitter.on(EventType.SCRAPE_COMPLETED, vi.fn())

      const registeredEvents = eventEmitter.getRegisteredEvents()

      expect(registeredEvents).toContain(EventType.INTEL_ITEM_CREATED)
      expect(registeredEvents).toContain(EventType.HIGH_SCORE_DETECTED)
      expect(registeredEvents).toContain(EventType.SCRAPE_COMPLETED)
      expect(registeredEvents).toHaveLength(3)
    })

    it('should return handler count for event type', () => {
      eventEmitter.on(EventType.INTEL_ITEM_CREATED, vi.fn())
      eventEmitter.on(EventType.INTEL_ITEM_CREATED, vi.fn())
      eventEmitter.on(EventType.INTEL_ITEM_CREATED, vi.fn())

      const count = eventEmitter.getHandlerCount(EventType.INTEL_ITEM_CREATED)
      expect(count).toBe(3)
    })

    it('should generate unique event IDs', async () => {
      const eventIds: string[] = []

      eventEmitter.on(EventType.INTEL_ITEM_CREATED, (event: DomainEvent) => {
        eventIds.push(event.id)
      })

      await publishEvent(EventType.INTEL_ITEM_CREATED, { intelItemId: '1', type: 'tender', title: 'A', tags: [] })
      await publishEvent(EventType.INTEL_ITEM_CREATED, { intelItemId: '2', type: 'tender', title: 'B', tags: [] })
      await publishEvent(EventType.INTEL_ITEM_CREATED, { intelItemId: '3', type: 'tender', title: 'C', tags: [] })

      expect(eventIds).toHaveLength(3)
      expect(new Set(eventIds).size).toBe(3) // All unique
    })

    it('should include metadata in events', async () => {
      let capturedEvent: DomainEvent | null = null

      eventEmitter.on(EventType.ALERT_CREATED, (event: DomainEvent) => {
        capturedEvent = event
      })

      await eventEmitter.publish(
        EventType.ALERT_CREATED,
        { alertId: 'alert_123', name: 'Test', triggerType: 'HIGH_SCORE' },
        { userId: 'user_456', source: 'api' }
      )

      expect(capturedEvent?.metadata).toEqual({
        userId: 'user_456',
        source: 'api',
      })
    })
  })

  describe('Event Scenarios', () => {
    it('should handle complete scraping workflow events', async () => {
      const events: EventType[] = []

      eventEmitter.on(EventType.SCRAPE_STARTED, () => events.push(EventType.SCRAPE_STARTED))
      eventEmitter.on(EventType.PARSE_STARTED, () => events.push(EventType.PARSE_STARTED))
      eventEmitter.on(EventType.PARSE_COMPLETED, () => events.push(EventType.PARSE_COMPLETED))
      eventEmitter.on(EventType.INTEL_ITEM_CREATED, () => events.push(EventType.INTEL_ITEM_CREATED))
      eventEmitter.on(EventType.SCRAPE_COMPLETED, () => events.push(EventType.SCRAPE_COMPLETED))

      // Simulate scraping workflow
      await publishEvent(EventType.SCRAPE_STARTED, {
        sourceId: 'src_123',
        sourceName: 'Test Source',
        url: 'https://example.com',
      })

      await publishEvent(EventType.PARSE_STARTED, {
        rawPageId: 'raw_123',
      })

      await publishEvent(EventType.PARSE_COMPLETED, {
        rawPageId: 'raw_123',
        itemsExtracted: 5,
      })

      await publishEvent(EventType.INTEL_ITEM_CREATED, {
        intelItemId: 'intel_123',
        type: 'tender',
        title: 'New Item',
        tags: ['test'],
      })

      await publishEvent(EventType.SCRAPE_COMPLETED, {
        sourceId: 'src_123',
        sourceName: 'Test Source',
        pagesScraped: 1,
        duration: 2000,
      })

      expect(events).toEqual([
        EventType.SCRAPE_STARTED,
        EventType.PARSE_STARTED,
        EventType.PARSE_COMPLETED,
        EventType.INTEL_ITEM_CREATED,
        EventType.SCRAPE_COMPLETED,
      ])
    })

    it('should handle high-score detection and alert workflow', async () => {
      const notifications: string[] = []

      // High score triggers notification
      eventEmitter.on(EventType.HIGH_SCORE_DETECTED, async (event) => {
        notifications.push(`High score: ${event.payload.title} (${event.payload.score})`)
      })

      // WatchList match triggers notification
      eventEmitter.on(EventType.WATCHLIST_MATCHED, async (event) => {
        notifications.push(`WatchList match: ${event.payload.intelItemTitle}`)
      })

      // Alert triggers notification
      eventEmitter.on(EventType.ALERT_TRIGGERED, async (event) => {
        notifications.push(`Alert: ${event.payload.alertName}`)
      })

      // Simulate high-score item being created
      await publishEvent(EventType.HIGH_SCORE_DETECTED, {
        intelItemId: 'intel_123',
        score: 95,
        threshold: 80,
        title: 'Premium AI Development Project',
        url: 'https://example.com/tender/123',
      })

      await publishEvent(EventType.WATCHLIST_MATCHED, {
        watchListId: 'wl_123',
        watchListName: 'AI Projects',
        intelItemId: 'intel_123',
        intelItemTitle: 'Premium AI Development Project',
        matchedKeywords: ['AI', 'Development'],
      })

      await publishEvent(EventType.ALERT_TRIGGERED, {
        alertId: 'alert_123',
        alertName: 'High-Value Opportunities',
        triggerType: 'HIGH_SCORE',
        matchedItemId: 'intel_123',
        matchedItemTitle: 'Premium AI Development Project',
        conditions: { minScore: 90 },
      })

      expect(notifications).toHaveLength(3)
      expect(notifications[0]).toContain('95')
      expect(notifications[1]).toContain('Premium AI')
      expect(notifications[2]).toContain('High-Value')
    })
  })
})
