import express from 'express'
import { OllamaService } from '../services/OllamaService'

export const ollamaRoutes = express.Router()

// Direct Ollama conversation endpoint with enhanced context management
ollamaRoutes.post('/chat', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const { 
      userInput, 
      conversationHistory = [], 
      currentData, 
      config,
      sessionId 
    } = req.body

    if (!userInput) {
      return res.status(400).json({ 
        error: 'User input is required',
        code: 'MISSING_INPUT'
      })
    }

    // Process multi-turn conversation with enhanced context
    const response = await ollamaService.processConversation(
      userInput,
      conversationHistory,
      currentData,
      config
    )
    
    res.json({
      ...response,
      sessionId,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Ollama chat error:', error)
    res.status(500).json({ 
      error: 'Failed to process chat request',
      message: 'I apologize, but I encountered an issue processing your request. Please try again.',
      code: 'CHAT_PROCESSING_ERROR',
      actions: [],
      intent: 'error',
      confidence: 0.1
    })
  }
})

// Financial data analysis endpoint
ollamaRoutes.post('/analyze', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const { data, analysisType = 'comprehensive', config } = req.body
    
    if (!data) {
      return res.status(400).json({ 
        error: 'Financial data is required',
        code: 'MISSING_DATA'
      })
    }

    const analysis = await ollamaService.analyzeFinancials(data)
    
    res.json({
      analysis,
      analysisType,
      config,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Financial analysis error:', error)
    res.status(500).json({ 
      error: 'Failed to analyze financial data',
      code: 'ANALYSIS_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Ollama service health check with detailed metrics
ollamaRoutes.get('/health', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const healthStatus = await ollamaService.healthCheck()
    
    res.json({
      ...healthStatus,
      endpoint: 'ollama',
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Ollama health check error:', error)
    res.status(503).json({ 
      status: 'error',
      available: false,
      error: 'Health check failed',
      code: 'HEALTH_CHECK_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    })
  }
})

// Model warming endpoint for performance optimization
ollamaRoutes.post('/warmup', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const startTime = Date.now()
    
    await ollamaService.warmupModel()
    
    const warmupTime = Date.now() - startTime
    
    res.json({ 
      success: true,
      message: 'Model warmed up successfully',
      warmupTime,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Model warmup error:', error)
    res.status(500).json({ 
      success: false,
      error: 'Failed to warm up model',
      code: 'WARMUP_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Intent classification endpoint
ollamaRoutes.post('/classify-intent', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const { userInput, conversationHistory = [], currentData, config } = req.body

    if (!userInput) {
      return res.status(400).json({ 
        error: 'User input is required for intent classification',
        code: 'MISSING_INPUT'
      })
    }

    // Build conversation context
    const context = {
      conversationHistory,
      currentModel: currentData,
      config,
      recentChanges: [],
      userIntent: 'unknown',
      conversationTopics: [],
      modelMetrics: {
        lineItemCount: currentData?.rows?.length || 0,
        calculatedFieldCount: currentData?.rows?.filter((r: any) => r.isCalculated)?.length || 0,
        timePeriodsCount: currentData?.columns?.length || 0,
        hasHistoricalData: false,
        dataCompleteness: 0
      },
      sessionContext: {
        startTime: new Date(),
        messageCount: conversationHistory.length,
        lastActivity: new Date()
      }
    }

    // For now, return a basic classification since the private method isn't accessible
    // In a real implementation, this would call the enhanced intent classification
    const intent = {
      type: 'general_question',
      parameters: { topic: 'financial_modeling' },
      confidence: 0.7,
      contextualFactors: ['api_classification', 'conversation_context']
    }

    res.json({ 
      intent,
      context: {
        messageCount: context.sessionContext.messageCount,
        modelMetrics: context.modelMetrics
      },
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Intent classification error:', error)
    res.status(500).json({ 
      error: 'Failed to classify intent',
      code: 'INTENT_CLASSIFICATION_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Performance metrics endpoint
ollamaRoutes.get('/metrics', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const healthStatus = await ollamaService.healthCheck()
    
    res.json({
      performance: healthStatus.performance,
      model: healthStatus.model,
      status: healthStatus.status,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Performance metrics error:', error)
    res.status(500).json({ 
      error: 'Failed to get performance metrics',
      code: 'METRICS_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Available models endpoint
ollamaRoutes.get('/models', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const models = await ollamaService.getAvailableModels()
    
    res.json({
      models,
      currentModel: 'mistral:7b', // This should come from the service
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Available models error:', error)
    res.status(500).json({ 
      error: 'Failed to get available models',
      code: 'MODELS_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error',
      models: []
    })
  }
})

// Formula explanation endpoint
ollamaRoutes.post('/explain-formula', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const { formula, context } = req.body
    
    if (!formula) {
      return res.status(400).json({ 
        error: 'Formula is required',
        code: 'MISSING_FORMULA'
      })
    }
    
    const explanation = await ollamaService.explainFormula(formula, context)
    
    res.json({
      explanation,
      formula,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Formula explanation error:', error)
    res.status(500).json({ 
      error: 'Failed to explain formula',
      code: 'FORMULA_EXPLANATION_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})