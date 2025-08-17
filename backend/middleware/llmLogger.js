/**
 * LLM Call Logging Middleware
 * Intercepts and logs ALL LLM/AI service calls with complete data
 */

const fs = require('fs')
const path = require('path')

class LLMLogger {
  constructor() {
    this.calls = []
    this.logFile = path.join(process.cwd(), 'llm-calls.log')
    this.startTime = Date.now()
    
    // Initialize log file with header
    this.initializeLogFile()
  }

  initializeLogFile() {
    const header = [
      '='.repeat(100),
      'LLM CALL TRACKING LOG',
      '='.repeat(100),
      `Started: ${new Date().toISOString()}`,
      `Process: ${process.pid}`,
      `Node Version: ${process.version}`,
      'Tracking: ALL LLM calls and responses',
      '='.repeat(100),
      ''
    ].join('\n')
    
    fs.writeFileSync(this.logFile, header)
    console.log(`📝 LLM logging initialized: ${this.logFile}`)
  }

  logCall(service, method, prompt, response, error = null, metadata = {}) {
    const call = {
      id: this.calls.length + 1,
      timestamp: new Date().toISOString(),
      elapsed: Date.now() - this.startTime,
      service,
      method,
      prompt: this.truncateText(prompt, 500),
      fullPrompt: prompt,
      response: this.truncateText(response, 1000),
      fullResponse: response,
      error: error ? error.message : null,
      errorStack: error ? error.stack : null,
      metadata,
      success: !error,
      promptLength: prompt ? (typeof prompt === 'string' ? prompt.length : JSON.stringify(prompt).length) : 0,
      responseLength: response ? (typeof response === 'string' ? response.length : JSON.stringify(response).length) : 0
    }

    this.calls.push(call)
    this.writeToFile(call)
    
    // Enhanced console logging
    console.log(`\n🤖 LLM CALL #${call.id} - ${service}.${method}`)
    console.log(`⏱️  ${call.elapsed}ms | ${call.timestamp}`)
    console.log(`📊 Prompt: ${call.promptLength} chars | Response: ${call.responseLength} chars`)
    console.log(`📤 PROMPT PREVIEW:`)
    console.log(this.truncateText(prompt, 300))
    
    if (error) {
      console.log(`❌ ERROR: ${error.message}`)
      if (error.stack) {
        console.log(`📚 STACK: ${error.stack.split('\n')[0]}`)
      }
    } else {
      console.log(`📥 RESPONSE PREVIEW:`)
      console.log(this.truncateText(response, 300))
    }
    console.log('─'.repeat(80))
    
    // Force immediate file write
    this.flushToFile()
  }

  truncateText(text, maxLength) {
    if (!text) return null
    if (typeof text !== 'string') {
      text = JSON.stringify(text, null, 2)
    }
    return text.length > maxLength ? text.substring(0, maxLength) + '...[TRUNCATED]' : text
  }

  writeToFile(call) {
    const logEntry = [
      `\n${'='.repeat(100)}`,
      `🤖 LLM CALL #${call.id} - ${call.service}.${call.method}`,
      `${'='.repeat(100)}`,
      `⏰ Timestamp: ${call.timestamp}`,
      `⏱️  Elapsed Time: ${call.elapsed}ms`,
      `✅ Success: ${call.success}`,
      `📊 Prompt Length: ${call.promptLength} characters`,
      `📊 Response Length: ${call.responseLength} characters`,
      `🔧 Metadata: ${JSON.stringify(call.metadata, null, 2)}`,
      '',
      '📤 COMPLETE PROMPT:',
      '-'.repeat(50),
      call.fullPrompt || '[NULL]',
      '',
      call.error ? '❌ ERROR DETAILS:' : '📥 COMPLETE RESPONSE:',
      '-'.repeat(50),
      call.error ? `Error: ${call.error}\nStack: ${call.errorStack || 'No stack trace'}` : (call.fullResponse || '[NULL]'),
      '',
      `${'='.repeat(100)}`,
      ''
    ].join('\n')

    try {
      fs.appendFileSync(this.logFile, logEntry)
    } catch (writeError) {
      console.error('❌ Failed to write to LLM log file:', writeError.message)
    }
  }

  flushToFile() {
    // Force file system to flush the write buffer
    try {
      const fd = fs.openSync(this.logFile, 'a')
      fs.fsyncSync(fd)
      fs.closeSync(fd)
    } catch (error) {
      // Ignore flush errors
    }
  }

  getSummary() {
    return {
      totalCalls: this.calls.length,
      successfulCalls: this.calls.filter(c => c.success).length,
      failedCalls: this.calls.filter(c => !c.success).length,
      services: [...new Set(this.calls.map(c => c.service))],
      methods: [...new Set(this.calls.map(c => c.method))],
      totalTime: Date.now() - this.startTime
    }
  }
}

// Global logger instance
const llmLogger = new LLMLogger()

// Middleware to wrap ALL Ollama service calls
function wrapOllamaService(ollamaService) {
  console.log('🔧 Wrapping Ollama service with comprehensive LLM logging...')
  
  const originalGenerateResponse = ollamaService.generateResponse
  const originalProcessConversation = ollamaService.processConversation
  const originalExplainFormula = ollamaService.explainFormula
  const originalAnalyzeFinancials = ollamaService.analyzeFinancials
  const originalHealthCheck = ollamaService.healthCheck
  const originalWarmupModel = ollamaService.warmupModel

  // Wrap generateResponse
  ollamaService.generateResponse = async function(prompt, options = {}) {
    const startTime = Date.now()
    try {
      const response = await originalGenerateResponse.call(this, prompt, options)
      const processingTime = Date.now() - startTime
      
      llmLogger.logCall('Ollama', 'generateResponse', prompt, response, null, {
        options,
        processingTime,
        model: this.model || 'unknown'
      })
      
      return response
    } catch (error) {
      const processingTime = Date.now() - startTime
      llmLogger.logCall('Ollama', 'generateResponse', prompt, null, error, {
        options,
        processingTime,
        model: this.model || 'unknown'
      })
      throw error
    }
  }

  // Wrap processConversation
  if (originalProcessConversation) {
    ollamaService.processConversation = async function(userInput, conversationHistory, currentData, config) {
      const startTime = Date.now()
      try {
        const response = await originalProcessConversation.call(this, userInput, conversationHistory, currentData, config)
        const processingTime = Date.now() - startTime
        
        llmLogger.logCall('Ollama', 'processConversation', userInput, JSON.stringify(response), null, {
          conversationLength: conversationHistory?.length || 0,
          hasCurrentData: !!currentData,
          config,
          processingTime
        })
        
        return response
      } catch (error) {
        const processingTime = Date.now() - startTime
        llmLogger.logCall('Ollama', 'processConversation', userInput, null, error, {
          conversationLength: conversationHistory?.length || 0,
          processingTime
        })
        throw error
      }
    }
  }

  // Wrap explainFormula
  if (originalExplainFormula) {
    ollamaService.explainFormula = async function(formula, context) {
      const startTime = Date.now()
      try {
        const response = await originalExplainFormula.call(this, formula, context)
        const processingTime = Date.now() - startTime
        
        llmLogger.logCall('Ollama', 'explainFormula', `Formula: ${formula}`, JSON.stringify(response), null, {
          context,
          processingTime,
          model: this.model || 'unknown'
        })
        
        return response
      } catch (error) {
        const processingTime = Date.now() - startTime
        llmLogger.logCall('Ollama', 'explainFormula', `Formula: ${formula}`, null, error, {
          context,
          processingTime,
          model: this.model || 'unknown'
        })
        throw error
      }
    }
  }

  // Wrap analyzeFinancials
  if (originalAnalyzeFinancials) {
    ollamaService.analyzeFinancials = async function(data) {
      const startTime = Date.now()
      try {
        const response = await originalAnalyzeFinancials.call(this, data)
        const processingTime = Date.now() - startTime
        
        llmLogger.logCall('Ollama', 'analyzeFinancials', `Financial Data Analysis (${JSON.stringify(data).length} chars)`, JSON.stringify(response), null, {
          dataSize: JSON.stringify(data).length,
          processingTime,
          model: this.model || 'unknown'
        })
        
        return response
      } catch (error) {
        const processingTime = Date.now() - startTime
        llmLogger.logCall('Ollama', 'analyzeFinancials', `Financial Data Analysis`, null, error, {
          processingTime,
          model: this.model || 'unknown'
        })
        throw error
      }
    }
  }

  // Wrap healthCheck (to track model status)
  if (originalHealthCheck) {
    ollamaService.healthCheck = async function() {
      const startTime = Date.now()
      try {
        const response = await originalHealthCheck.call(this)
        const processingTime = Date.now() - startTime
        
        llmLogger.logCall('Ollama', 'healthCheck', 'Health Check Request', JSON.stringify(response), null, {
          processingTime,
          model: this.model || 'unknown'
        })
        
        return response
      } catch (error) {
        const processingTime = Date.now() - startTime
        llmLogger.logCall('Ollama', 'healthCheck', 'Health Check Request', null, error, {
          processingTime,
          model: this.model || 'unknown'
        })
        throw error
      }
    }
  }

  // Wrap warmupModel
  if (originalWarmupModel) {
    ollamaService.warmupModel = async function() {
      const startTime = Date.now()
      try {
        const response = await originalWarmupModel.call(this)
        const processingTime = Date.now() - startTime
        
        llmLogger.logCall('Ollama', 'warmupModel', 'Model Warmup Request', 'Model warmed up successfully', null, {
          processingTime,
          model: this.model || 'unknown'
        })
        
        return response
      } catch (error) {
        const processingTime = Date.now() - startTime
        llmLogger.logCall('Ollama', 'warmupModel', 'Model Warmup Request', null, error, {
          processingTime,
          model: this.model || 'unknown'
        })
        throw error
      }
    }
  }

  console.log('✅ Ollama service wrapped with comprehensive LLM logging')
  return ollamaService
}

// Express middleware to log LLM summary
function llmSummaryMiddleware(req, res, next) {
  // Add summary endpoint
  if (req.path === '/api/llm/summary') {
    return res.json({
      success: true,
      summary: llmLogger.getSummary(),
      recentCalls: llmLogger.calls.slice(-5).map(call => ({
        id: call.id,
        service: call.service,
        method: call.method,
        timestamp: call.timestamp,
        success: call.success,
        promptLength: call.fullPrompt?.length || 0,
        responseLength: call.fullResponse?.length || 0
      }))
    })
  }
  
  next()
}

module.exports = {
  LLMLogger,
  llmLogger,
  wrapOllamaService,
  llmSummaryMiddleware
}