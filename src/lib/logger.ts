/**
 * Structured logging utility
 *
 * Provides contextual logging with levels and metadata.
 * Can be extended to integrate with external logging services.
 */

export enum LogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
}

interface LogContext {
  [key: string]: any
}

interface LogEntry {
  timestamp: string
  level: LogLevel
  message: string
  context?: LogContext
  error?: {
    message: string
    stack?: string
    name?: string
  }
}

class Logger {
  private context: LogContext

  constructor(initialContext: LogContext = {}) {
    this.context = initialContext
  }

  /**
   * Create a child logger with additional context
   */
  child(additionalContext: LogContext): Logger {
    return new Logger({ ...this.context, ...additionalContext })
  }

  /**
   * Log at DEBUG level
   */
  debug(message: string, context?: LogContext): void {
    this.log(LogLevel.DEBUG, message, context)
  }

  /**
   * Log at INFO level
   */
  info(message: string, context?: LogContext): void {
    this.log(LogLevel.INFO, message, context)
  }

  /**
   * Log at WARN level
   */
  warn(message: string, context?: LogContext): void {
    this.log(LogLevel.WARN, message, context)
  }

  /**
   * Log at ERROR level
   */
  error(message: string, error?: Error, context?: LogContext): void {
    const errorContext = error
      ? {
          error: {
            message: error.message,
            stack: error.stack,
            name: error.name,
          },
        }
      : {}

    this.log(LogLevel.ERROR, message, { ...context, ...errorContext })
  }

  private log(level: LogLevel, message: string, context?: LogContext): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context: { ...this.context, ...context },
    }

    // In production, this could be sent to a logging service
    // For now, we use console with structured output
    const logFn = this.getConsoleFn(level)
    logFn(JSON.stringify(entry, null, 2))
  }

  private getConsoleFn(level: LogLevel): (...args: any[]) => void {
    switch (level) {
      case LogLevel.DEBUG:
        return console.debug
      case LogLevel.INFO:
        return console.info
      case LogLevel.WARN:
        return console.warn
      case LogLevel.ERROR:
        return console.error
      default:
        return console.log
    }
  }
}

// Default logger instance
export const logger = new Logger({
  service: 'local-government-intel-observer',
  environment: process.env.NODE_ENV || 'development',
})

// Create loggers for specific modules
export function createLogger(module: string, additionalContext?: LogContext): Logger {
  return logger.child({ module, ...additionalContext })
}
