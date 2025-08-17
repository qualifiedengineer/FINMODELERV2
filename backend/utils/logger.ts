/**
 * Simple Request/Response Logging System
 * Logs all API requests and responses to help debug the generate button functionality
 */

import fs from 'fs'
import path from 'path'

interface LogEntry {
  timestamp: string
  type: 'REQUEST' | 'RESPONSE' | 'ERROR' | 'AI_CALL' | 'AI_RESPONSE'
  method?: string
  url?: string
  statusCode?: number
  requestBody?: any
  responseBody?: any
  error?: string
  duration?: number
  userAgent?: string
  ip?: string
  aiModel?: string
  aiPrompt?: string
  aiResponse?: string
  processingTime?: number
}

class Logger {
  private logFile: string
  private logStream: fs.WriteStream | null = null

  constructor(logFile: string = 'api-requests.log') {
    this.logFile = path.join(process.cwd(), logFile)
    this.initializeLogFile()
  }

  private initializeLogFile() {
    try {
      // Create log file if it doesn't exist
      if (!fs.existsSync(this.logFile)) {
        fs.writeFileSync(this.logFile, '')
      }

      // Create write stream for better performance
      this.logStream = fs.createWriteStream(this.logFile, { flags: 'a' })
      
      console.log(`📝 Request/Response logging initialized: ${this.logFile}`)
    } catch (error) {
      console.error('Failed to initialize log file:', error)
    }
  }

  private writeLog(entry: LogEntry) {
    try {
      const logLine = JSON.stringify(entry, null, 2) + '\n' + '---\n'
      
      if (this.logStream) {
        this.logStream.write(logLine)
      } else {
        fs.appendFileSync(this.logFile, logLine)
      }

      // Also log to console for immediate feedback
      console.log(`[${entry.type}] ${entry.timestamp} - ${entry.method || 'AI'} ${entry.url || entry.aiModel || ''}`)
    } catch (error) {
      console.error('Failed to write log:', error)
    }
  }

  logRequest(req: any, startTime: number) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      type: 'REQUEST',
      method: req.method,
      url: req.originalUrl || req.url,
      requestBody: this.sanitizeBody(req.body),
      userAgent: req.get('User-Agent'),
      ip: req.ip || req.connection.remoteAddress,
      duration: Date.now() - startTime
    }

    this.writeLog(entry)
  }

  logResponse(req: any, res: any, responseBody: any, startTime: number) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      type: 'RESPONSE',
      method: req.method,
      url: req.originalUrl || req.url,
      statusCode: res.statusCode,
      responseBody: this.sanitizeBody(responseBody),
      duration: Date.now() - startTime
    }

    this.writeLog(entry)
  }

  logError(req: any, error: Error, startTime: number) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      type: 'ERROR',
      method: req.method,
      url: req.originalUrl || req.url,
      error: error.message,
      duration: Date.now() - startTime
    }

    this.writeLog(entry)
  }

  logAICall(model: string, prompt: string, startTime: number) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      type: 'AI_CALL',
      aiModel: model,
      aiPrompt: this.truncateString(prompt, 1000), // Limit prompt length
      processingTime: Date.now() - startTime
    }

    this.writeLog(entry)
  }

  logAIResponse(model: string, response: string, startTime: number) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      type: 'AI_RESPONSE',
      aiModel: model,
      aiResponse: this.truncateString(response, 2000), // Limit response length
      processingTime: Date.now() - startTime
    }

    this.writeLog(entry)
  }

  private sanitizeBody(body: any): any {
    if (!body) return body

    try {
      // Convert to string and parse to ensure it's serializable
      const serialized = JSON.stringify(body)
      const parsed = JSON.parse(serialized)
      
      // Truncate large objects
      if (serialized.length > 5000) {
        return {
          ...parsed,
          _truncated: true,
          _originalSize: serialized.length,
          _note: 'Large object truncated for logging'
        }
      }

      return parsed
    } catch (error) {
      return { _error: 'Failed to serialize body', _type: typeof body }
    }
  }

  private truncateString(str: string, maxLength: number): string {
    if (str.length <= maxLength) return str
    return str.substring(0, maxLength) + `... [truncated, original length: ${str.length}]`
  }

  // Method to clear logs
  clearLogs() {
    try {
      fs.writeFileSync(this.logFile, '')
      console.log('📝 Log file cleared')
    } catch (error) {
      console.error('Failed to clear log file:', error)
    }
  }

  // Method to get recent logs
  getRecentLogs(lines: number = 50): string {
    try {
      const content = fs.readFileSync(this.logFile, 'utf8')
      const logEntries = content.split('---\n').filter(entry => entry.trim())
      return logEntries.slice(-lines).join('---\n')
    } catch (error) {
      console.error('Failed to read log file:', error)
      return 'Failed to read logs'
    }
  }

  // Cleanup method
  close() {
    if (this.logStream) {
      this.logStream.end()
      this.logStream = null
    }
  }
}

// Create singleton instance
export const logger = new Logger()

// Graceful shutdown
process.on('SIGINT', () => {
  logger.close()
  process.exit(0)
})

process.on('SIGTERM', () => {
  logger.close()
  process.exit(0)
})