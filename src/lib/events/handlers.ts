/**
 * Default event handlers
 *
 * Pre-configured handlers for common event scenarios.
 */

import { EventType } from './types'
import { eventEmitter } from './emitter'
import { createLogger } from '../logger'
import { INotificationAdapter } from '../adapters/notification'

const logger = createLogger('EventHandlers')

/**
 * Register high score notification handler
 */
export function registerHighScoreNotificationHandler(
  adapter: INotificationAdapter,
  threshold: number = 80
): void {
  eventEmitter.on(EventType.HIGH_SCORE_DETECTED, async (event) => {
    const { intelItemId, score, title, url } = event.payload

    logger.info('High score detected, sending notification', {
      intelItemId,
      score,
    })

    try {
      await adapter.send({
        title: `🎯 High-Score Opportunity Detected (${score}/100)`,
        message: `A high-value opportunity has been identified:\n\n**${title}**\n\nScore: ${score}/100\nURL: ${url}`,
        metadata: { intelItemId, score },
        priority: 'high',
      })
    } catch (error) {
      logger.error('Failed to send high score notification', error as Error, {
        intelItemId,
      })
    }
  })

  logger.info('High score notification handler registered', { threshold })
}

/**
 * Register scraping status handler
 */
export function registerScrapingStatusHandler(): void {
  eventEmitter.on(EventType.SCRAPE_COMPLETED, async (event) => {
    const { sourceName, pagesScraped, duration } = event.payload

    logger.info('Scraping completed', {
      sourceName,
      pagesScraped,
      duration,
    })
  })

  eventEmitter.on(EventType.SCRAPE_FAILED, async (event) => {
    const { sourceName, error } = event.payload

    logger.error('Scraping failed', new Error(error), {
      sourceName,
    })
  })

  logger.info('Scraping status handler registered')
}

/**
 * Register alert trigger handler
 */
export function registerAlertTriggerHandler(
  adapter: INotificationAdapter
): void {
  eventEmitter.on(EventType.ALERT_TRIGGERED, async (event) => {
    const { alertName, matchedItemTitle, triggerType } = event.payload

    logger.info('Alert triggered, sending notification', {
      alertName,
      triggerType,
    })

    try {
      await adapter.send({
        title: `🔔 Alert Triggered: ${alertName}`,
        message: `Alert condition met:\n\nType: ${triggerType}\nMatched Item: ${matchedItemTitle || 'N/A'}`,
        metadata: event.payload,
        priority: 'normal',
      })
    } catch (error) {
      logger.error('Failed to send alert notification', error as Error, {
        alertName,
      })
    }
  })

  logger.info('Alert trigger handler registered')
}

/**
 * Register WatchList match handler
 */
export function registerWatchListMatchHandler(
  adapter: INotificationAdapter
): void {
  eventEmitter.on(EventType.WATCHLIST_MATCHED, async (event) => {
    const { watchListName, intelItemTitle, matchedKeywords } = event.payload

    logger.info('WatchList matched, sending notification', {
      watchListName,
      intelItemTitle,
    })

    try {
      await adapter.send({
        title: `👀 WatchList Match: ${watchListName}`,
        message: `A new item matches your watch list:\n\n**${intelItemTitle}**\n\nMatched keywords: ${matchedKeywords?.join(', ') || 'N/A'}`,
        metadata: event.payload,
        priority: 'normal',
      })
    } catch (error) {
      logger.error('Failed to send watchlist match notification', error as Error, {
        watchListName,
      })
    }
  })

  logger.info('WatchList match handler registered')
}

/**
 * Register all default handlers
 */
export function registerDefaultHandlers(config: {
  notificationAdapter?: INotificationAdapter
  highScoreThreshold?: number
}): void {
  if (config.notificationAdapter) {
    registerHighScoreNotificationHandler(
      config.notificationAdapter,
      config.highScoreThreshold
    )
    registerAlertTriggerHandler(config.notificationAdapter)
    registerWatchListMatchHandler(config.notificationAdapter)
  }

  registerScrapingStatusHandler()

  logger.info('All default event handlers registered')
}
