import express from 'express'
import { DatabaseService } from './services/DatabaseService'
import { OllamaService } from './services/OllamaService'
import { TimeScaleService } from './services/TimeScaleService'
import { wrapOllamaServiceSafely, simpleLlmSummaryMiddleware } from './middleware/simpleLlmLogger'
import { loggingMiddleware, aiLoggingMiddleware } from './middleware/loggingMiddleware'
import { wrapOllamaService } from './utils/ollamaLogger'
import { logger } from './utils/logger'
import { modelRoutes } from './routes/modelRoutes'
import { analysisRoutes } from './routes/analysisRoutes'
import { ollamaRoutes } from './routes/ollamaRoutes'
import { forecastRoutes } from './routes/forecastRoutes'
import { contextRoutes } from './routes/contextRoutes'
import { healthRoutes } from './routes/healthRoutes'
import { documentRoutes } from './routes/documentRoutes'
import { wbsRoutes } from './routes/wbsRoutes'
import { formulaRoutes } from './routes/formulaRoutes'
import gridRoutes from './routes/gridRoutes'
import documentWorkflowRoutes from './routes/documentWorkflowRoutes'
import streamlinedGridRoutes from './routes/streamlinedGridRoutes'
import deterministicGridRoutes from './routes/deterministicGridRoutes'
import fastGridRoutes from './routes/fastGridRoutes'

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(express.json({ limit: '50mb' }))

// Add request/response logging middleware
app.use(loggingMiddleware)

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*')
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization')
  if (req.method === 'OPTIONS') {
    res.sendStatus(200)
  } else {
    next()
  }
})

// Initialize services
const dbService = new DatabaseService()
const baseOllamaService = new OllamaService()
const ollamaService = wrapOllamaService(wrapOllamaServiceSafely(baseOllamaService))
const timeScaleService = new TimeScaleService()

// Initialize database
dbService.initialize().catch(console.error)

// Initialize enhanced Ollama service with health monitoring
const initializeOllamaService = async () => {
  try {
    console.log('Initializing enhanced Ollama service...')
    
    // Warm up the model
    await ollamaService.warmupModel()
    
    // Start health monitoring
    await ollamaService.monitorHealth()
    
    console.log('Enhanced Ollama service initialized successfully')
  } catch (error) {
    console.warn('Ollama service initialization failed:', error)
    console.log('Service will continue with fallback capabilities')
  }
}

// Initialize Ollama service asynchronously
initializeOllamaService()

// Make services available to routes
app.locals.dbService = dbService
app.locals.ollamaService = ollamaService
app.locals.timeScaleService = timeScaleService

// Simple LLM Logging Middleware
app.use(simpleLlmSummaryMiddleware)

// Routes with enhanced logging for AI-related endpoints
app.use('/api/models', modelRoutes)
app.use('/api/analysis', analysisRoutes)
app.use('/api/ollama', aiLoggingMiddleware, ollamaRoutes)
app.use('/api/forecast', forecastRoutes)
app.use('/api/context', contextRoutes)
app.use('/api/health', healthRoutes)
app.use('/api/documents', aiLoggingMiddleware, documentRoutes)
app.use('/api/wbs', aiLoggingMiddleware, wbsRoutes)
app.use('/api/formulas', formulaRoutes)
app.use('/api/grid', gridRoutes)
app.use('/api/streamlined-grid', aiLoggingMiddleware, streamlinedGridRoutes)
app.use('/api/deterministic-grid', deterministicGridRoutes)
app.use('/api/fast-grid', fastGridRoutes)
app.use('/api/workflow', aiLoggingMiddleware, documentWorkflowRoutes)

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// Logs endpoint for debugging
app.get('/api/logs', (req, res) => {
  try {
    const lines = parseInt(req.query.lines as string) || 50
    const logs = logger.getRecentLogs(lines)
    res.json({ 
      success: true, 
      logs: logs,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to retrieve logs',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Clear logs endpoint
app.post('/api/logs/clear', (req, res) => {
  try {
    logger.clearLogs()
    res.json({ 
      success: true, 
      message: 'Logs cleared successfully',
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: 'Failed to clear logs',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err)
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message 
  })
})

app.listen(PORT, () => {
  console.log(`Financial Modeling Tool API running on port ${PORT}`)
})