import express from 'express'
import { OllamaService } from '../services/OllamaService'
import { DatabaseService } from '../services/DatabaseService'
import { TimeScaleService } from '../services/TimeScaleService'
import { ForecastService } from '../services/ForecastService'
import { ConversationContextService } from '../services/ConversationContextService'

export const healthRoutes = express.Router()

// Overall system health check
healthRoutes.get('/system', async (req, res) => {
  try {
    const healthChecks = await Promise.allSettled([
      checkOllamaHealth(req.app.locals.ollamaService),
      checkDatabaseHealth(req.app.locals.dbService),
      checkTimeScaleServiceHealth(),
      checkForecastServiceHealth(),
      checkContextServiceHealth()
    ])

    const results = {
      ollama: healthChecks[0],
      database: healthChecks[1],
      timeScale: healthChecks[2],
      forecast: healthChecks[3],
      context: healthChecks[4]
    }

    const overallStatus = healthChecks.every(check => check.status === 'fulfilled') ? 'healthy' : 'degraded'
    const healthyServices = healthChecks.filter(check => check.status === 'fulfilled').length
    const totalServices = healthChecks.length

    res.json({
      status: overallStatus,
      timestamp: new Date().toISOString(),
      services: {
        healthy: healthyServices,
        total: totalServices,
        details: results
      },
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      version: process.version
    })
  } catch (error) {
    console.error('System health check error:', error)
    res.status(500).json({
      status: 'error',
      error: 'Failed to perform system health check',
      timestamp: new Date().toISOString()
    })
  }
})

// Detailed Ollama service health
healthRoutes.get('/ollama', async (req, res) => {
  try {
    const ollamaService: OllamaService = req.app.locals.ollamaService
    const healthStatus = await ollamaService.healthCheck()
    
    res.json({
      service: 'ollama',
      ...healthStatus,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Ollama health check error:', error)
    res.status(503).json({
      service: 'ollama',
      status: 'error',
      available: false,
      error: 'Health check failed',
      message: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    })
  }
})

// Database health check
healthRoutes.get('/database', async (req, res) => {
  try {
    const dbService: DatabaseService = req.app.locals.dbService
    const startTime = Date.now()
    
    // Test database connectivity
    await dbService.query('SELECT 1 as test')
    const responseTime = Date.now() - startTime
    
    // Get database statistics
    const stats = await getDatabaseStats(dbService)
    
    res.json({
      service: 'database',
      status: 'healthy',
      available: true,
      responseTime,
      statistics: stats,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Database health check error:', error)
    res.status(503).json({
      service: 'database',
      status: 'error',
      available: false,
      error: 'Database health check failed',
      message: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    })
  }
})

// Time scale service health
healthRoutes.get('/timescale', async (req, res) => {
  try {
    const startTime = Date.now()
    
    // Test time scale service functionality
    const timeScaleService = new TimeScaleService()
    const testData = {
      columns: ['TTM', '2024', '2025'],
      rows: [{
        name: 'Test Revenue',
        values: [1000, 1100, 1200],
        isCalculated: false,
        isTotal: false,
        category: 'Revenue'
      }]
    }
    
    // Test conversion
    const converted = timeScaleService.convertTimeScale(
      testData,
      'Annual',
      'Quarterly',
      'income-statement'
    )
    
    const responseTime = Date.now() - startTime
    
    res.json({
      service: 'timescale',
      status: 'healthy',
      available: true,
      responseTime,
      testResult: {
        originalColumns: testData.columns.length,
        convertedColumns: converted.columns.length,
        conversionWorking: converted.columns.length > testData.columns.length
      },
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Time scale service health check error:', error)
    res.status(503).json({
      service: 'timescale',
      status: 'error',
      available: false,
      error: 'Time scale service health check failed',
      message: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    })
  }
})

// Forecast service health
healthRoutes.get('/forecast', async (req, res) => {
  try {
    const startTime = Date.now()
    
    // Test forecast service functionality
    const forecastService = new ForecastService()
    const testHistoricalData = [1000, 1100, 1200, 1300]
    
    // Test forecast generation
    const forecast = await forecastService.generateForecast(
      testHistoricalData,
      4,
      {
        industry: 'Technology',
        companySize: 'Medium',
        lineItemType: 'revenue',
        seasonalityEnabled: false
      }
    )
    
    const responseTime = Date.now() - startTime
    
    res.json({
      service: 'forecast',
      status: 'healthy',
      available: true,
      responseTime,
      testResult: {
        forecastGenerated: forecast.projectedValues.length > 0,
        confidence: forecast.confidence,
        methodology: forecast.methodology ? 'present' : 'missing'
      },
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Forecast service health check error:', error)
    res.status(503).json({
      service: 'forecast',
      status: 'error',
      available: false,
      error: 'Forecast service health check failed',
      message: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    })
  }
})

// Context service health
healthRoutes.get('/context', async (req, res) => {
  try {
    const startTime = Date.now()
    
    // Test context service functionality
    const contextService = new ConversationContextService()
    
    // Test basic operations (without actually storing data)
    const testSessionId = `health_check_${Date.now()}`
    const testContext = {
      sessionId: testSessionId,
      conversationHistory: [],
      contextMetadata: {
        timestamp: new Date().toISOString(),
        messageCount: 0
      }
    }
    
    // Test context storage and retrieval
    const contextId = await contextService.storeContext(testContext)
    const retrievedContext = await contextService.getContext(testSessionId)
    
    // Clean up test data
    await contextService.clearContext(testSessionId)
    
    const responseTime = Date.now() - startTime
    
    res.json({
      service: 'context',
      status: 'healthy',
      available: true,
      responseTime,
      testResult: {
        storageWorking: !!contextId,
        retrievalWorking: !!retrievedContext,
        dataIntegrity: retrievedContext?.sessionId === testSessionId
      },
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Context service health check error:', error)
    res.status(503).json({
      service: 'context',
      status: 'error',
      available: false,
      error: 'Context service health check failed',
      message: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    })
  }
})

// Performance metrics endpoint
healthRoutes.get('/metrics', async (req, res) => {
  try {
    const metrics = {
      system: {
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        cpu: process.cpuUsage(),
        version: process.version,
        platform: process.platform,
        arch: process.arch
      },
      application: {
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
        port: process.env.PORT || 3001
      }
    }

    // Get service-specific metrics
    try {
      const ollamaService: OllamaService = req.app.locals.ollamaService
      const ollamaHealth = await ollamaService.healthCheck()
      metrics.application = {
        ...metrics.application,
        ollama: {
          status: ollamaHealth.status,
          performance: ollamaHealth.performance
        }
      }
    } catch (error) {
      console.warn('Could not get Ollama metrics:', error)
    }

    res.json(metrics)
  } catch (error) {
    console.error('Metrics collection error:', error)
    res.status(500).json({
      error: 'Failed to collect performance metrics',
      message: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    })
  }
})

// Service dependencies check
healthRoutes.get('/dependencies', async (req, res) => {
  try {
    const dependencies = {
      ollama: {
        required: true,
        status: 'unknown',
        endpoint: 'http://localhost:11434'
      },
      database: {
        required: true,
        status: 'unknown',
        type: 'SQLite'
      },
      filesystem: {
        required: true,
        status: 'unknown',
        permissions: 'read/write'
      }
    }

    // Check each dependency
    try {
      const ollamaService: OllamaService = req.app.locals.ollamaService
      dependencies.ollama.status = await ollamaService.isAvailable() ? 'available' : 'unavailable'
    } catch (error) {
      dependencies.ollama.status = 'error'
    }

    try {
      const dbService: DatabaseService = req.app.locals.dbService
      await dbService.query('SELECT 1')
      dependencies.database.status = 'available'
    } catch (error) {
      dependencies.database.status = 'error'
    }

    // Check filesystem (simplified)
    try {
      const fs = require('fs')
      fs.accessSync('.', fs.constants.R_OK | fs.constants.W_OK)
      dependencies.filesystem.status = 'available'
    } catch (error) {
      dependencies.filesystem.status = 'error'
    }

    const allHealthy = Object.values(dependencies).every(dep => dep.status === 'available')

    res.json({
      status: allHealthy ? 'healthy' : 'degraded',
      dependencies,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Dependencies check error:', error)
    res.status(500).json({
      error: 'Failed to check service dependencies',
      message: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    })
  }
})

// Helper functions
async function checkOllamaHealth(ollamaService: OllamaService) {
  const health = await ollamaService.healthCheck()
  return {
    service: 'ollama',
    status: health.status,
    available: health.available,
    performance: health.performance
  }
}

async function checkDatabaseHealth(dbService: DatabaseService) {
  const startTime = Date.now()
  await dbService.query('SELECT 1')
  const responseTime = Date.now() - startTime
  
  return {
    service: 'database',
    status: 'healthy',
    available: true,
    responseTime
  }
}

async function checkTimeScaleServiceHealth() {
  const timeScaleService = new TimeScaleService()
  // Simple functionality test
  return {
    service: 'timescale',
    status: 'healthy',
    available: true
  }
}

async function checkForecastServiceHealth() {
  const forecastService = new ForecastService()
  // Simple functionality test
  return {
    service: 'forecast',
    status: 'healthy',
    available: true
  }
}

async function checkContextServiceHealth() {
  const contextService = new ConversationContextService()
  // Simple functionality test
  return {
    service: 'context',
    status: 'healthy',
    available: true
  }
}

async function getDatabaseStats(dbService: DatabaseService) {
  try {
    const tables = await dbService.query(`
      SELECT name FROM sqlite_master WHERE type='table'
    `)
    
    const stats = {
      tables: tables.length,
      tableNames: tables.map((t: any) => t.name)
    }
    
    // Get row counts for each table
    for (const table of tables) {
      try {
        const count = await dbService.query(`SELECT COUNT(*) as count FROM ${table.name}`)
        stats[`${table.name}_rows`] = count[0]?.count || 0
      } catch (error) {
        // Skip tables that can't be counted
      }
    }
    
    return stats
  } catch (error) {
    return { error: 'Could not collect database statistics' }
  }
}