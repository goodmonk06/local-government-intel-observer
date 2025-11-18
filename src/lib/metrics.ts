/**
 * Metrics collection utility
 *
 * Provides simple metrics tracking for monitoring system health.
 * Can be extended to integrate with Prometheus, DataDog, etc.
 */

import { logger } from './logger'

export interface MetricLabels {
  [key: string]: string | number
}

interface CounterValue {
  value: number
  labels: MetricLabels
  timestamp: Date
}

interface GaugeValue {
  value: number
  labels: MetricLabels
  timestamp: Date
}

interface HistogramValue {
  values: number[]
  labels: MetricLabels
  timestamp: Date
}

class MetricsCollector {
  private counters: Map<string, CounterValue[]> = new Map()
  private gauges: Map<string, GaugeValue[]> = new Map()
  private histograms: Map<string, HistogramValue> = new Map()

  /**
   * Increment a counter metric
   */
  incrementCounter(name: string, labels: MetricLabels = {}, value: number = 1): void {
    const existing = this.counters.get(name) || []
    existing.push({
      value,
      labels,
      timestamp: new Date(),
    })
    this.counters.set(name, existing)

    logger.debug('Counter incremented', {
      metric: name,
      value,
      labels,
    })
  }

  /**
   * Set a gauge metric
   */
  setGauge(name: string, value: number, labels: MetricLabels = {}): void {
    const existing = this.gauges.get(name) || []
    existing.push({
      value,
      labels,
      timestamp: new Date(),
    })
    this.gauges.set(name, existing)

    logger.debug('Gauge set', {
      metric: name,
      value,
      labels,
    })
  }

  /**
   * Record a value in a histogram
   */
  recordHistogram(name: string, value: number, labels: MetricLabels = {}): void {
    const existing = this.histograms.get(name)

    if (existing) {
      existing.values.push(value)
      existing.timestamp = new Date()
    } else {
      this.histograms.set(name, {
        values: [value],
        labels,
        timestamp: new Date(),
      })
    }

    logger.debug('Histogram recorded', {
      metric: name,
      value,
      labels,
    })
  }

  /**
   * Record request duration
   */
  recordDuration(operation: string, durationMs: number, labels: MetricLabels = {}): void {
    this.recordHistogram('operation_duration_ms', durationMs, {
      operation,
      ...labels,
    })
  }

  /**
   * Get counter value
   */
  getCounter(name: string): CounterValue[] | undefined {
    return this.counters.get(name)
  }

  /**
   * Get gauge value
   */
  getGauge(name: string): GaugeValue[] | undefined {
    return this.gauges.get(name)
  }

  /**
   * Get histogram values
   */
  getHistogram(name: string): HistogramValue | undefined {
    return this.histograms.get(name)
  }

  /**
   * Get all metrics
   */
  getAllMetrics(): {
    counters: Record<string, CounterValue[]>
    gauges: Record<string, GaugeValue[]>
    histograms: Record<string, HistogramValue>
  } {
    return {
      counters: Object.fromEntries(this.counters),
      gauges: Object.fromEntries(this.gauges),
      histograms: Object.fromEntries(this.histograms),
    }
  }

  /**
   * Clear all metrics (useful for testing)
   */
  reset(): void {
    this.counters.clear()
    this.gauges.clear()
    this.histograms.clear()
  }
}

// Default metrics instance
export const metrics = new MetricsCollector()

/**
 * Measure execution time of an async function
 */
export async function measureTime<T>(
  operation: string,
  fn: () => Promise<T>,
  labels: MetricLabels = {}
): Promise<T> {
  const start = Date.now()
  try {
    const result = await fn()
    const duration = Date.now() - start
    metrics.recordDuration(operation, duration, { ...labels, status: 'success' })
    return result
  } catch (error) {
    const duration = Date.now() - start
    metrics.recordDuration(operation, duration, { ...labels, status: 'error' })
    throw error
  }
}
