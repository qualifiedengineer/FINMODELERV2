// Comprehensive logging system for debugging and monitoring

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  CRITICAL = 4
}

export interface LogEntry {
  id: string
  timestamp: Date
  level: LogLevel
  category: string
  message: string
  context: Record<string, any>
  userId?: string
  sessionId?: string
  stackTrace?: string
  performance?: {
    duration?: number
    memoryUsage?: number
    operationCount?: number
  }
}

export interface LogFilter {
  level?: LogLevel
  category?: string
  userId?: string
  sessionId?: string
  startTime?: Date
  endTime?: Date
  searchText?: string
}

export class Logger {
  private static instance: Logger
  private logs: LogEntry[] = []
  private maxLogSize: number = 10000
  private currentLogLevel: LogLevel = LogLevel.INFO
  private categories: Set<string> = new Set()
  private sessionId: string
  private userId?: string

  private constructor() {
    this.sessionId = this.generateSessionId()
    
    // Set log level based on environment
    if (typeof window !== 'undefined') {
      // Browser environment
      this.currentLogLevel = process.env.NODE_ENV === 'development' ? LogLevel.DEBUG : LogLevel.WARN
    } else {
      // Node.js environment
      this.currentLogLevel = process.env.NODE_ENV === 'development' ? LogLevel.DEBUG : LogLevel.INFO
    }
  }

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger()
    }
    return Logger.instance
  }

  setUserId(userId: string): void {
    this.userId = userId
  }

  setLogLevel(level: LogLevel): void {
    this.currentLogLevel = level
  }

  // Core logging methods
  debug(category: string, message: string, context: Record<string, any> = {}): void {
    this.log(LogLevel.DEBUG, category, message, context)
  }

  info(category: string, message: string, context: Record<string, any> = {}): void {
    this.log(LogLevel.INFO, category, message, context)
  }

  warn(category: string, message: string, context: Record<string, any> = {}): void {
    this.log(LogLevel.WARN, category, message, context)
  }

  error(category: string, message: string, context: Record<string, any> = {}, error?: Error): void {
    const logContext = { ...context }
    if (error) {
      logContext.error = {
        name: error.name,
        message: error.message,
        stack: error.stack
      }
    }
    this.log(LogLevel.ERROR, category, message, logContext, error?.stack)
  }

  critical(category: string, message: string, context: Record<string, any> = {}, error?: Error): void {
    const logContext = { ...context }
    if (error) {
      logContext.error = {
        name: error.name,
        message: error.message,
        stack: error.stack
      }
    }
    this.log(LogLevel.CRITICAL, category, message, logContext, error?.stack)
  }

  // Performance logging
  time(category: string, operation: string): string {
    const timerId = `${category}_${operation}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    const startTime = performance.now()
    
    // Store start time for later reference
    if (typeof window !== 'undefined') {
      (window as any).__loggerTimers = (window as any).__loggerTimers || {}
      ;(window as any).__loggerTimers[timerId] = { startTime, category, operation }
    }
    
    return timerId
  }

  timeEnd(timerId: string, context: Record<string, any> = {}): void {
    if (typeof window !== 'undefined') {
      const timers = (window as any).__loggerTimers || {}
      const timer = timers[timerId]
      
      if (timer) {
        const duration = performance.now() - timer.startTime
        const memoryUsage = (performance as any).memory ? (performance as any).memory.usedJSHeapSize : undefined
        
        this.log(LogLevel.INFO, timer.category, `Operation '${timer.operation}' completed`, {
          ...context,
          operation: timer.operation
        }, undefined, {
          duration,
          memoryUsage
        })
        
        delete timers[timerId]
      }
    }
  }

  // Specialized logging methods for financial modeling
  logCalculation(
    lineItemName: string,
    formula: string,
    result: number,
    duration: number,
    context: Record<string, any> = {}
  ): void {
    this.log(LogLevel.DEBUG, 'CALCULATION', `Calculated ${lineItemName}`, {
      lineItemName,
      formula,
      result,
      ...context
    }, undefined, {
      duration,
      operationCount: 1
    })
  }

  logDataEntry(
    lineItemName: string,
    periodId: string,
    value: number,
    context: Record<string, any> = {}
  ): void {
    this.log(LogLevel.DEBUG, 'DATA_ENTRY', `Data entered for ${lineItemName}`, {
      lineItemName,
      periodId,
      value,
      ...context
    })
  }

  logValidationError(
    type: string,
    message: string,
    context: Record<string, any> = {}
  ): void {
    this.log(LogLevel.WARN, 'VALIDATION', `Validation error: ${type}`, {
      validationType: type,
      ...context
    })
  }

  logModelOperation(
    operation: string,
    modelId: string,
    context: Record<string, any> = {}
  ): void {
    this.log(LogLevel.INFO, 'MODEL', `Model operation: ${operation}`, {
      operation,
      modelId,
      ...context
    })
  }

  logAIInteraction(
    operation: string,
    duration: number,
    success: boolean,
    context: Record<string, any> = {}
  ): void {
    this.log(
      success ? LogLevel.INFO : LogLevel.WARN,
      'AI_SERVICE',
      `AI operation: ${operation}`,
      {
        operation,
        success,
        ...context
      },
      undefined,
      { duration }
    )
  }

  logDatabaseOperation(
    operation: string,
    table: string,
    duration: number,
    success: boolean,
    context: Record<string, any> = {}
  ): void {
    this.log(
      success ? LogLevel.DEBUG : LogLevel.ERROR,
      'DATABASE',
      `Database operation: ${operation} on ${table}`,
      {
        operation,
        table,
        success,
        ...context
      },
      undefined,
      { duration }
    )
  }

  // Core logging implementation
  private log(
    level: LogLevel,
    category: string,
    message: string,
    context: Record<string, any> = {},
    stackTrace?: string,
    performance?: { duration?: number; memoryUsage?: number; operationCount?: number }
  ): void {
    // Skip if below current log level
    if (level < this.currentLogLevel) {
      return
    }

    const logEntry: LogEntry = {
      id: this.generateLogId(),
      timestamp: new Date(),
      level,
      category,
      message,
      context,
      userId: this.userId,
      sessionId: this.sessionId,
      stackTrace,
      performance
    }

    // Add to in-memory log
    this.logs.push(logEntry)
    this.categories.add(category)

    // Maintain log size
    if (this.logs.length > this.maxLogSize) {
      this.logs = this.logs.slice(-this.maxLogSize)
    }

    // Console output for development
    if (process.env.NODE_ENV === 'development') {
      this.outputToConsole(logEntry)
    }

    // Send to external logging service in production
    if (process.env.NODE_ENV === 'production' && level >= LogLevel.ERROR) {
      this.sendToExternalService(logEntry)
    }
  }

  // Console output formatting
  private outputToConsole(entry: LogEntry): void {
    const timestamp = entry.timestamp.toISOString()
    const levelName = LogLevel[entry.level]
    const prefix = `[${timestamp}] [${levelName}] [${entry.category}]`
    
    const style = this.getConsoleStyle(entry.level)
    
    if (typeof window !== 'undefined') {
      // Browser console
      console.log(`%c${prefix} ${entry.message}`, style, entry.context)
      if (entry.performance) {
        console.log(`%c  Performance:`, 'color: #666', entry.performance)
      }
      if (entry.stackTrace && entry.level >= LogLevel.ERROR) {
        console.log(`%c  Stack:`, 'color: #666', entry.stackTrace)
      }
    } else {
      // Node.js console
      console.log(`${prefix} ${entry.message}`, entry.context)
      if (entry.performance) {
        console.log('  Performance:', entry.performance)
      }
      if (entry.stackTrace && entry.level >= LogLevel.ERROR) {
        console.log('  Stack:', entry.stackTrace)
      }
    }
  }

  private getConsoleStyle(level: LogLevel): string {
    switch (level) {
      case LogLevel.DEBUG:
        return 'color: #666'
      case LogLevel.INFO:
        return 'color: #0066cc'
      case LogLevel.WARN:
        return 'color: #ff9900; font-weight: bold'
      case LogLevel.ERROR:
        return 'color: #cc0000; font-weight: bold'
      case LogLevel.CRITICAL:
        return 'color: #ffffff; background-color: #cc0000; font-weight: bold; padding: 2px 4px'
      default:
        return ''
    }
  }

  // External service integration (placeholder)
  private async sendToExternalService(entry: LogEntry): Promise<void> {
    try {
      // In a real implementation, this would send to a logging service like:
      // - Sentry
      // - LogRocket
      // - DataDog
      // - Custom logging endpoint
      
      // For now, just store in localStorage as a fallback
      if (typeof window !== 'undefined') {
        const existingLogs = JSON.parse(localStorage.getItem('financial_model_logs') || '[]')
        existingLogs.push(entry)
        
        // Keep only last 100 entries in localStorage
        const recentLogs = existingLogs.slice(-100)
        localStorage.setItem('financial_model_logs', JSON.stringify(recentLogs))
      }
    } catch (error) {
      console.error('Failed to send log to external service:', error)
    }
  }

  // Log retrieval and filtering
  getLogs(filter?: LogFilter): LogEntry[] {
    let filteredLogs = [...this.logs]

    if (filter) {
      if (filter.level !== undefined) {
        filteredLogs = filteredLogs.filter(log => log.level >= filter.level!)
      }
      
      if (filter.category) {
        filteredLogs = filteredLogs.filter(log => 
          log.category.toLowerCase().includes(filter.category!.toLowerCase())
        )
      }
      
      if (filter.userId) {
        filteredLogs = filteredLogs.filter(log => log.userId === filter.userId)
      }
      
      if (filter.sessionId) {
        filteredLogs = filteredLogs.filter(log => log.sessionId === filter.sessionId)
      }
      
      if (filter.startTime) {
        filteredLogs = filteredLogs.filter(log => log.timestamp >= filter.startTime!)
      }
      
      if (filter.endTime) {
        filteredLogs = filteredLogs.filter(log => log.timestamp <= filter.endTime!)
      }
      
      if (filter.searchText) {
        const searchLower = filter.searchText.toLowerCase()
        filteredLogs = filteredLogs.filter(log => 
          log.message.toLowerCase().includes(searchLower) ||
          JSON.stringify(log.context).toLowerCase().includes(searchLower)
        )
      }
    }

    return filteredLogs.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
  }

  // Statistics and monitoring
  getLogStats(): {
    total: number
    byLevel: Record<string, number>
    byCategory: Record<string, number>
    recentErrors: number
    averagePerformance: Record<string, number>
  } {
    const byLevel: Record<string, number> = {}
    const byCategory: Record<string, number> = {}
    const performanceData: Record<string, number[]> = {}
    
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)
    let recentErrors = 0

    this.logs.forEach(log => {
      // Count by level
      const levelName = LogLevel[log.level]
      byLevel[levelName] = (byLevel[levelName] || 0) + 1
      
      // Count by category
      byCategory[log.category] = (byCategory[log.category] || 0) + 1
      
      // Count recent errors
      if (log.level >= LogLevel.ERROR && log.timestamp >= oneHourAgo) {
        recentErrors++
      }
      
      // Collect performance data
      if (log.performance?.duration) {
        if (!performanceData[log.category]) {
          performanceData[log.category] = []
        }
        performanceData[log.category].push(log.performance.duration)
      }
    })

    // Calculate average performance
    const averagePerformance: Record<string, number> = {}
    Object.entries(performanceData).forEach(([category, durations]) => {
      averagePerformance[category] = durations.reduce((a, b) => a + b, 0) / durations.length
    })

    return {
      total: this.logs.length,
      byLevel,
      byCategory,
      recentErrors,
      averagePerformance
    }
  }

  // Export logs for analysis
  exportLogs(format: 'json' | 'csv' = 'json', filter?: LogFilter): string {
    const logs = this.getLogs(filter)
    
    if (format === 'csv') {
      const headers = ['timestamp', 'level', 'category', 'message', 'userId', 'sessionId', 'context']
      const csvRows = [headers.join(',')]
      
      logs.forEach(log => {
        const row = [
          log.timestamp.toISOString(),
          LogLevel[log.level],
          log.category,
          `"${log.message.replace(/"/g, '""')}"`,
          log.userId || '',
          log.sessionId,
          `"${JSON.stringify(log.context).replace(/"/g, '""')}"`
        ]
        csvRows.push(row.join(','))
      })
      
      return csvRows.join('\n')
    }
    
    return JSON.stringify(logs, null, 2)
  }

  // Clear logs
  clearLogs(): void {
    this.logs = []
    this.categories.clear()
  }

  // Get available categories
  getCategories(): string[] {
    return Array.from(this.categories).sort()
  }

  // Utility methods
  private generateLogId(): string {
    return `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }
}

// Export singleton instance
export const logger = Logger.getInstance()

// Convenience functions for common logging patterns
export const logCalculation = (lineItemName: string, formula: string, result: number, duration: number, context?: Record<string, any>) => {
  logger.logCalculation(lineItemName, formula, result, duration, context)
}

export const logError = (category: string, message: string, error?: Error, context?: Record<string, any>) => {
  logger.error(category, message, context || {}, error)
}

export const logPerformance = (category: string, operation: string) => {
  return logger.time(category, operation)
}

export const endPerformance = (timerId: string, context?: Record<string, any>) => {
  logger.timeEnd(timerId, context)
}