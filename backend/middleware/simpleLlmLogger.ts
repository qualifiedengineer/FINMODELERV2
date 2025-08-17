/**
 * Simple LLM Logger - Minimal implementation to avoid server crashes
 */

import fs from 'fs'
import path from 'path'
import express from 'express'

interface LLMCall {
  id: number
  timestamp: string
  elapsed: number
  service: string
  method: string
  success: boolean
  promptLength: number
  responseLength: number
}

class SimpleLLMLogger {
  private calls: LLMCall[] = []
  private logFile: string
  private startTime: number

  constructor() {
    this.logFile = path.join(process.cwd(), 'llm-calls.log')
    this.startTime = Date.now()
    
    // Initialize log file
    try {
      const header = `LLM CALL TRACKING LOG - Started: ${new Date().toISOString()}\n${'='.repeat(80)}\n\n`
      fs.writeFileSync(this.logFile, header)
      console.log(`📝 Simple LLM logging initialized: ${this.logFile}`)
    } catch (error: any) {
      console.warn('Could not initialize LLM log file:', error.message)
    }
  }

  logCall(service: string, method: string, prompt: string | null, response: string | null, error: Error | null = null, metadata: any = {}) {
    try {
      const call: LLMCall = {
        id: this.calls.length + 1,
        timestamp: new Date().toISOString(),
        elapsed: Date.now() - this.startTime,
        service,
        method,
        success: !error,
        promptLength: prompt ? prompt.length : 0,
        responseLength: response ? response.length : 0
      }

      this.calls.push(call)

      // Simple console logging
      console.log(`🤖 LLM CALL #${call.id} - ${service}.${method} - ${call.success ? '✅' : '❌'}`)

      // Simple file logging
      const logEntry = `[${call.timestamp}] ${service}.${method} - ${call.success ? 'SUCCESS' : 'ERROR'}\n`
      fs.appendFileSync(this.logFile, logEntry)
    } catch (logError: any) {
      console.warn('LLM logging error:', logError.message)
    }
  }

  getSummary() {
    return {
      totalCalls: this.calls.length,
      successfulCalls: this.calls.filter(c => c.success).length,
      failedCalls: this.calls.filter(c => !c.success).length,
      services: ['Ollama'],
      methods: ['generateResponse', 'processConversation', 'healthCheck'],
      totalTime: Date.now() - this.startTime
    }
  }

  getCalls() {
    return this.calls
  }
}

// Global logger instance
const simpleLlmLogger = new SimpleLLMLogger()

// Simple wrapper function that won't crash the server
function wrapOllamaServiceSafely(ollamaService: any) {
  if (!ollamaService) {
    console.warn('⚠️ OllamaService not available for wrapping')
    return ollamaService
  }

  try {
    console.log('🔧 Wrapping Ollama service with simple LLM logging...')
    
    // Only wrap if methods exist
    if (typeof ollamaService.generateResponse === 'function') {
      const originalGenerateResponse = ollamaService.generateResponse
      ollamaService.generateResponse = async function(prompt: string, options: any = {}) {
        const startTime = Date.now()
        try {
          const response = await originalGenerateResponse.call(this, prompt, options)
          simpleLlmLogger.logCall('Ollama', 'generateResponse', prompt, response, null, { processingTime: Date.now() - startTime })
          return response
        } catch (error: any) {
          simpleLlmLogger.logCall('Ollama', 'generateResponse', prompt, null, error, { processingTime: Date.now() - startTime })
          throw error
        }
      }
    }

    console.log('✅ Ollama service wrapped with simple LLM logging')
  } catch (error: any) {
    console.error('❌ Failed to wrap Ollama service:', error.message)
  }

  return ollamaService
}

// Simple middleware that won't crash
function simpleLlmSummaryMiddleware(req: express.Request, res: express.Response, next: express.NextFunction) {
  if (req.path === '/api/llm/summary') {
    return res.json({
      success: true,
      summary: simpleLlmLogger.getSummary(),
      recentCalls: simpleLlmLogger.getCalls().slice(-5)
    })
  }
  next()
}

export {
  SimpleLLMLogger,
  simpleLlmLogger,
  wrapOllamaServiceSafely,
  simpleLlmSummaryMiddleware
}