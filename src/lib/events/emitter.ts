/**
 * Domain event emitter
 *
 * Provides pub/sub mechanism for domain events.
 * Handlers can be registered to react to specific events.
 */

import { EventEmitter as NodeEventEmitter } from 'events'
import { DomainEvent, EventType } from './types'
import { createLogger } from '../logger'
import { metrics } from '../metrics'

const logger = createLogger('EventEmitter')

export type EventHandler<T = any> = (event: DomainEvent<T>) => Promise<void> | void

class DomainEventEmitter {
  private emitter: NodeEventEmitter
  private handlers: Map<EventType, EventHandler[]>

  constructor() {
    this.emitter = new NodeEventEmitter()
    this.handlers = new Map()

    // Increase max listeners for high-traffic events
    this.emitter.setMaxListeners(50)
  }

  /**
   * Register an event handler
   */
  on<T = any>(eventType: EventType, handler: EventHandler<T>): void {
    const handlers = this.handlers.get(eventType) || []
    handlers.push(handler as EventHandler)
    this.handlers.set(eventType, handlers)

    logger.debug('Event handler registered', {
      eventType,
      handlerCount: handlers.length,
    })
  }

  /**
   * Register a one-time event handler
   */
  once<T = any>(eventType: EventType, handler: EventHandler<T>): void {
    const wrappedHandler: EventHandler<T> = async (event) => {
      await handler(event)
      this.off(eventType, wrappedHandler)
    }
    this.on(eventType, wrappedHandler)
  }

  /**
   * Unregister an event handler
   */
  off(eventType: EventType, handler: EventHandler): void {
    const handlers = this.handlers.get(eventType) || []
    const index = handlers.indexOf(handler)
    if (index > -1) {
      handlers.splice(index, 1)
      this.handlers.set(eventType, handlers)

      logger.debug('Event handler unregistered', {
        eventType,
        handlerCount: handlers.length,
      })
    }
  }

  /**
   * Emit a domain event
   */
  async emit<T = any>(event: DomainEvent<T>): Promise<void> {
    logger.info('Domain event emitted', {
      eventId: event.id,
      eventType: event.type,
    })

    metrics.incrementCounter('domain_events_emitted', {
      type: event.type,
    })

    const handlers = this.handlers.get(event.type) || []

    if (handlers.length === 0) {
      logger.warn('No handlers registered for event', {
        eventType: event.type,
      })
      return
    }

    // Execute all handlers in parallel
    const promises = handlers.map(async (handler) => {
      try {
        await handler(event)
        metrics.incrementCounter('event_handlers_succeeded', {
          type: event.type,
        })
      } catch (error) {
        logger.error('Event handler failed', error as Error, {
          eventType: event.type,
          eventId: event.id,
        })
        metrics.incrementCounter('event_handlers_failed', {
          type: event.type,
        })
      }
    })

    await Promise.all(promises)
  }

  /**
   * Create and emit an event
   */
  async publish<T = any>(
    type: EventType,
    payload: T,
    metadata?: Record<string, any>
  ): Promise<void> {
    const event: DomainEvent<T> = {
      id: this.generateEventId(),
      type,
      timestamp: new Date(),
      payload,
      metadata,
    }

    await this.emit(event)
  }

  /**
   * Get all registered event types
   */
  getRegisteredEvents(): EventType[] {
    return Array.from(this.handlers.keys())
  }

  /**
   * Get handler count for an event type
   */
  getHandlerCount(eventType: EventType): number {
    return (this.handlers.get(eventType) || []).length
  }

  /**
   * Remove all handlers (useful for testing)
   */
  removeAllHandlers(): void {
    this.handlers.clear()
    logger.info('All event handlers removed')
  }

  private generateEventId(): string {
    return `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }
}

// Global event emitter instance
export const eventEmitter = new DomainEventEmitter()

// Convenience function to publish events
export async function publishEvent<T = any>(
  type: EventType,
  payload: T,
  metadata?: Record<string, any>
): Promise<void> {
  await eventEmitter.publish(type, payload, metadata)
}
