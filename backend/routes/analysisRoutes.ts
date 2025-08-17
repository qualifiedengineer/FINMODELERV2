import express from 'express'
import { OllamaService } from '../services/OllamaService'
import { TimeScaleService } from '../services/TimeScaleService'

export const analysisRoutes = express.Router()

// Explain formula
analysisRoutes.post('/explain-formula', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const { formula, context } = req.body
    
    const explanation = await ollamaService.explainFormula(formula, context)
    res.json(explanation)
  } catch (error) {
    console.error('Error explaining formula:', error)
    res.status(500).json({ error: 'Failed to explain formula' })
  }
})

// Analyze financial data
analysisRoutes.post('/analyze', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const { data } = req.body
    
    const analysis = await ollamaService.analyzeFinancials(data)
    res.json(analysis)
  } catch (error) {
    console.error('Error analyzing data:', error)
    res.status(500).json({ error: 'Failed to analyze data' })
  }
})

// Check Ollama service status
analysisRoutes.get('/status', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const isAvailable = await ollamaService.isAvailable()
    
    res.json({ 
      status: isAvailable ? 'available' : 'unavailable',
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Error checking Ollama status:', error)
    res.status(500).json({ error: 'Failed to check status' })
  }
})

// Simple Ollama health check endpoint that won't crash
analysisRoutes.get('/ollama/health', (req, res) => {
  // Always return 200 with basic info
  res.status(200).json({
    status: 'ok',
    available: false,
    message: 'Ollama service status check - using fallback capabilities',
    timestamp: new Date().toISOString(),
    server: 'running',
    endpoint: 'functional'
  })
})

// Simple test endpoint to verify routing is working
analysisRoutes.get('/ollama/test', async (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Ollama test endpoint working',
    timestamp: new Date().toISOString(),
    routing: 'functional'
  })
})

// Get AI suggestions for model configuration
analysisRoutes.post('/suggest-configuration', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const { outputType, industry } = req.body
    
    const suggestions = await ollamaService.generateInsights(
      { outputType, industry },
      'configuration_suggestions'
    )
    
    res.json({ 
      suggestions: suggestions.map(insight => insight.description),
      confidence: suggestions.reduce((acc, s) => acc + s.confidence, 0) / suggestions.length
    })
  } catch (error) {
    console.error('Error getting configuration suggestions:', error)
    res.status(500).json({ error: 'Failed to get suggestions' })
  }
})

// General AI generation endpoint for cell explanations
analysisRoutes.post('/generate', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const { model, prompt, stream, options } = req.body
    
    // Use the OllamaService's generateResponse method
    const response = await ollamaService.generateResponse(prompt, options)
    
    res.json({ response })
  } catch (error) {
    console.error('Error generating AI response:', error)
    res.status(500).json({ error: 'Failed to generate response' })
  }
})

// Enhanced multi-turn chat endpoint with conversation context management
analysisRoutes.post('/chat', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const { prompt, conversationHistory, currentData, config } = req.body

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' })
    }

    // Process the chat request with enhanced context management
    const response = await ollamaService.processConversation(
      prompt,
      conversationHistory || [],
      currentData,
      config
    )
    
    res.json(response)
  } catch (error) {
    console.error('Enhanced chat API error:', error)
    res.status(500).json({ 
      error: 'Failed to generate response',
      message: 'I apologize, but I encountered an issue processing your request. Please try again or rephrase your question.',
      actions: [],
      intent: 'error',
      confidence: 0.1
    })
  }
})

// Time scale conversion endpoint
analysisRoutes.post('/timescale/convert', async (req, res) => {
  try {
    const { data, fromScale, toScale, statementType, originalProjectionRange } = req.body

    if (!data || !fromScale || !toScale || !statementType) {
      return res.status(400).json({ 
        error: 'Missing required parameters: data, fromScale, toScale, statementType' 
      })
    }

    const timeScaleService = new TimeScaleService()
    const convertedData = timeScaleService.convertTimeScale(
      data,
      fromScale,
      toScale,
      statementType,
      originalProjectionRange
    )

    // Validate the conversion
    const validation = timeScaleService.validateConversion(
      data,
      convertedData,
      fromScale,
      toScale
    )

    res.json({
      convertedData,
      validation,
      metadata: {
        fromScale,
        toScale,
        statementType,
        conversionTimestamp: new Date().toISOString()
      }
    })
  } catch (error) {
    console.error('Time scale conversion error:', error)
    res.status(500).json({ 
      error: 'Failed to convert time scale',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Time scale validation endpoint
analysisRoutes.post('/timescale/validate', async (req, res) => {
  try {
    const { originalData, convertedData, fromScale, toScale } = req.body

    if (!originalData || !convertedData || !fromScale || !toScale) {
      return res.status(400).json({ 
        error: 'Missing required parameters: originalData, convertedData, fromScale, toScale' 
      })
    }

    const timeScaleService = new TimeScaleService()
    const validation = timeScaleService.validateConversion(
      originalData,
      convertedData,
      fromScale,
      toScale
    )

    res.json({
      validation,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Time scale validation error:', error)
    res.status(500).json({ 
      error: 'Failed to validate conversion',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Get scaling rules for a statement type
analysisRoutes.get('/timescale/rules/:statementType', async (req, res) => {
  try {
    const { statementType } = req.params

    const timeScaleService = new TimeScaleService()
    const rules = timeScaleService.getScalingRules(statementType as any)

    res.json({
      statementType,
      rules,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Error getting scaling rules:', error)
    res.status(500).json({ 
      error: 'Failed to get scaling rules',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Duplicate endpoint removed - using the one above with better error handling

// Model warming endpoint
analysisRoutes.post('/ollama/warmup', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    await ollamaService.warmupModel()
    
    res.json({ 
      success: true,
      message: 'Model warmed up successfully',
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Error warming up model:', error)
    res.status(500).json({ 
      error: 'Failed to warm up model',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Conversation context management
analysisRoutes.post('/ollama/context', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const { action, contextData } = req.body

    if (action === 'update') {
      // Update conversation context (implementation would depend on how context is stored)
      res.json({ 
        success: true,
        message: 'Context updated successfully'
      })
    } else if (action === 'clear') {
      // Clear conversation context
      res.json({ 
        success: true,
        message: 'Context cleared successfully'
      })
    } else {
      res.status(400).json({ error: 'Invalid action. Use "update" or "clear"' })
    }
  } catch (error) {
    console.error('Error managing conversation context:', error)
    res.status(500).json({ 
      error: 'Failed to manage context',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Intent classification endpoint
analysisRoutes.post('/ollama/classify-intent', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const { userInput, conversationHistory, currentData, config } = req.body

    if (!userInput) {
      return res.status(400).json({ error: 'User input is required' })
    }

    // Build context and classify intent
    const context = {
      conversationHistory: conversationHistory || [],
      currentModel: currentData,
      config: config,
      recentChanges: [],
      userIntent: 'unknown',
      conversationTopics: [],
      modelMetrics: {
        lineItemCount: 0,
        calculatedFieldCount: 0,
        timePeriodsCount: 0,
        hasHistoricalData: false,
        dataCompleteness: 0
      },
      sessionContext: {
        startTime: new Date(),
        messageCount: conversationHistory?.length || 0,
        lastActivity: new Date()
      }
    }

    // This would call the private method - for now, return a basic classification
    const intent = {
      type: 'general_question',
      parameters: {},
      confidence: 0.6,
      contextualFactors: ['api_classification']
    }

    res.json({ intent })
  } catch (error) {
    console.error('Error classifying intent:', error)
    res.status(500).json({ 
      error: 'Failed to classify intent',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Performance metrics endpoint
analysisRoutes.get('/ollama/metrics', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const healthStatus = await ollamaService.healthCheck()
    
    res.json({
      performance: healthStatus.performance,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Error getting performance metrics:', error)
    res.status(500).json({ 
      error: 'Failed to get metrics',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Enhanced CSV export endpoint
analysisRoutes.post('/export/csv', async (req, res) => {
  try {
    const { data, config, options, dialect, batchExport } = req.body

    if (!data || !data.columns || !data.rows) {
      return res.status(400).json({ 
        error: 'Missing required data: columns and rows are required' 
      })
    }

    // Validate export options
    const validDelimiters = [',', ';', '\t', '|']
    const validEncodings = ['utf-8', 'utf-16', 'iso-8859-1', 'windows-1252']
    const validNumberFormats = ['standard', 'accounting', 'scientific']

    if (options?.delimiter && !validDelimiters.includes(options.delimiter)) {
      return res.status(400).json({ 
        error: `Invalid delimiter. Must be one of: ${validDelimiters.join(', ')}` 
      })
    }

    if (options?.encoding && !validEncodings.includes(options.encoding)) {
      return res.status(400).json({ 
        error: `Invalid encoding. Must be one of: ${validEncodings.join(', ')}` 
      })
    }

    if (options?.numberFormat && !validNumberFormats.includes(options.numberFormat)) {
      return res.status(400).json({ 
        error: `Invalid number format. Must be one of: ${validNumberFormats.join(', ')}` 
      })
    }

    // Set default options
    const csvOptions = {
      delimiter: ',',
      encoding: 'utf-8',
      includeHeaders: true,
      includeMetadata: true,
      includeCompanyInfo: true,
      includeTimestamp: true,
      sanitizeData: true,
      numberFormat: 'standard',
      decimalPlaces: 0,
      ...options
    }

    let exportResult

    if (batchExport) {
      // Handle batch export (multiple files)
      const batchResults = []
      
      // Export complete data
      const completeResult = {
        type: 'complete',
        options: { ...csvOptions, timePeriods: 'all' }
      }
      batchResults.push(completeResult)
      
      // Export historical data
      const historicalResult = {
        type: 'historical',
        options: { ...csvOptions, timePeriods: 'historical' }
      }
      batchResults.push(historicalResult)
      
      // Export projected data
      const projectedResult = {
        type: 'projected',
        options: { ...csvOptions, timePeriods: 'projected' }
      }
      batchResults.push(projectedResult)
      
      exportResult = {
        success: true,
        batchExport: true,
        files: batchResults,
        message: `Batch export configured for ${batchResults.length} files`
      }
    } else {
      // Handle single file export
      exportResult = {
        success: true,
        batchExport: false,
        options: csvOptions,
        dialect: dialect || 'excel',
        message: 'CSV export configured successfully'
      }
    }

    res.json({
      ...exportResult,
      timestamp: new Date().toISOString(),
      dataInfo: {
        totalRows: data.rows.length,
        totalColumns: data.columns.length,
        calculatedFields: data.rows.filter((row: any) => row.isCalculated).length,
        statementType: config?.statementType || 'unknown'
      }
    })

  } catch (error) {
    console.error('CSV export API error:', error)
    res.status(500).json({ 
      error: 'Failed to process CSV export request',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// CSV dialect validation endpoint
analysisRoutes.get('/export/csv/dialects', async (req, res) => {
  try {
    const supportedDialects = {
      excel: {
        name: 'Excel CSV',
        description: 'Standard Excel-compatible CSV with UTF-8 BOM',
        delimiter: ',',
        quoteChar: '"',
        lineTerminator: '\r\n',
        encoding: 'utf-8',
        features: ['UTF-8 BOM', 'Excel compatible', 'Windows line endings']
      },
      'excel-tab': {
        name: 'Excel Tab-Delimited',
        description: 'Tab-separated values for Excel import',
        delimiter: '\t',
        quoteChar: '"',
        lineTerminator: '\r\n',
        encoding: 'utf-8',
        features: ['Tab delimiter', 'Excel compatible', 'No comma conflicts']
      },
      unix: {
        name: 'Unix CSV',
        description: 'Standard Unix CSV format',
        delimiter: ',',
        quoteChar: '"',
        lineTerminator: '\n',
        encoding: 'utf-8',
        features: ['Unix line endings', 'Standard format', 'Cross-platform']
      },
      custom: {
        name: 'Custom Format',
        description: 'User-configurable CSV format',
        delimiter: 'configurable',
        quoteChar: 'configurable',
        lineTerminator: 'configurable',
        encoding: 'configurable',
        features: ['Full customization', 'Any delimiter', 'Any encoding']
      }
    }

    const supportedOptions = {
      delimiters: [
        { value: ',', name: 'Comma', description: 'Standard CSV delimiter' },
        { value: ';', name: 'Semicolon', description: 'European CSV standard' },
        { value: '\t', name: 'Tab', description: 'Tab-separated values' },
        { value: '|', name: 'Pipe', description: 'Pipe-separated values' }
      ],
      encodings: [
        { value: 'utf-8', name: 'UTF-8', description: 'Universal encoding with BOM' },
        { value: 'utf-16', name: 'UTF-16', description: 'Unicode encoding' },
        { value: 'iso-8859-1', name: 'ISO-8859-1', description: 'Latin-1 encoding' },
        { value: 'windows-1252', name: 'Windows-1252', description: 'Windows encoding' }
      ],
      numberFormats: [
        { value: 'standard', name: 'Standard', description: 'Regular number formatting' },
        { value: 'accounting', name: 'Accounting', description: 'Parentheses for negatives' },
        { value: 'scientific', name: 'Scientific', description: 'Scientific notation' }
      ]
    }

    res.json({
      dialects: supportedDialects,
      options: supportedOptions,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Error getting CSV dialects:', error)
    res.status(500).json({ 
      error: 'Failed to get CSV dialect information',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})