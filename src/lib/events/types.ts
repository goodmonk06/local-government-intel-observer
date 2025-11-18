/**
 * Domain event types
 *
 * Defines all events that can occur in the system.
 * Events enable loose coupling and extensibility.
 */

export enum EventType {
  // IntelItem events
  INTEL_ITEM_CREATED = 'intel_item.created',
  INTEL_ITEM_UPDATED = 'intel_item.updated',
  INTEL_ITEM_SCORED = 'intel_item.scored',
  HIGH_SCORE_DETECTED = 'intel_item.high_score_detected',

  // Scraping events
  SCRAPE_STARTED = 'scrape.started',
  SCRAPE_COMPLETED = 'scrape.completed',
  SCRAPE_FAILED = 'scrape.failed',

  // Parsing events
  PARSE_STARTED = 'parse.started',
  PARSE_COMPLETED = 'parse.completed',
  PARSE_FAILED = 'parse.failed',

  // Alert events
  ALERT_TRIGGERED = 'alert.triggered',
  ALERT_CREATED = 'alert.created',
  ALERT_UPDATED = 'alert.updated',
  ALERT_DELETED = 'alert.deleted',

  // WatchList events
  WATCHLIST_CREATED = 'watchlist.created',
  WATCHLIST_UPDATED = 'watchlist.updated',
  WATCHLIST_DELETED = 'watchlist.deleted',
  WATCHLIST_MATCHED = 'watchlist.matched',
}

export interface DomainEvent<T = any> {
  id: string
  type: EventType
  timestamp: Date
  payload: T
  metadata?: Record<string, any>
}

// IntelItem event payloads
export interface IntelItemCreatedPayload {
  intelItemId: string
  type: string
  title: string
  score?: number
  tags: string[]
}

export interface IntelItemUpdatedPayload {
  intelItemId: string
  changes: Record<string, any>
}

export interface IntelItemScoredPayload {
  intelItemId: string
  score: number
  previousScore?: number
  scoringMethod: string
}

export interface HighScoreDetectedPayload {
  intelItemId: string
  score: number
  threshold: number
  title: string
  url: string
}

// Scraping event payloads
export interface ScrapeStartedPayload {
  sourceId: string
  sourceName: string
  url: string
}

export interface ScrapeCompletedPayload {
  sourceId: string
  sourceName: string
  pagesScraped: number
  duration: number
}

export interface ScrapeFailedPayload {
  sourceId: string
  sourceName: string
  error: string
}

// Alert event payloads
export interface AlertTriggeredPayload {
  alertId: string
  alertName: string
  triggerType: string
  matchedItemId?: string
  matchedItemTitle?: string
  conditions: Record<string, any>
}

export interface AlertCreatedPayload {
  alertId: string
  name: string
  triggerType: string
}

// WatchList event payloads
export interface WatchListMatchedPayload {
  watchListId: string
  watchListName: string
  intelItemId: string
  intelItemTitle: string
  matchedKeywords?: string[]
}
