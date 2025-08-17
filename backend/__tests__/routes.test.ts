import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import request from 'supertest'
import express from 'express'
import { analysisRoutes } from '../routes/analysisRoutes'
import { ollamaRoutes } from '../routes/ollamaRoutes'
import { forecastRoutes } from '../routes/forecastRoutes'
import { healthRoutes } from '../routes/healthRoutes'

// Mock the services
vi.mock('../services/OllamaService')
vi.mock('../services/ForecastService')
vi.mock('../services/ConversationContextService')

describe('Backend API Routes', () => {
  let app: express.Application

  beforeEach(() => {
    app = express()
    app.use(express.json())
    app.use('/api/analysis', analysisRoutes)
    app.use('/api/ollama', ollamaRoutes)
    app.use('/api/forecast', forecastRoutes)
    app.use('/api/health', healthRoutes)
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('Analysis Routes', () => {
    describe('POST /api/analysis/generate', () => {
      it('should generate cell explanation successfully', async () => {
        const mockExplanation = {
          explanation: 'This cell represents quarterly revenue',
          insights: ['Strong growth', 'Above average']
        }

        // Mock the OllamaService
        const { OllamaService } = await import('../services/OllamaService')
        const mockOllamaService = vi.mocked(OllamaService)
        mockOllamaService.prototype.explainFormula = vi.fn().mockResolvedValue(mockExplanation)

        const response = await request(app)
          .post('/api/analysis/generate')
          .send({
            selectedCell: {
              rowIndex: 0,
              colIndex: 1,
              rowData: {
                name: 'Total Revenue',
                values: [10000, 2500],
                isCalculated: false,
                category: 'revenue'
              },
              columnName: 'Q1 2024',
              value: 2500
            },
            config: {
              statementType: 'income-statement',
              industry: 'Technology',
              timeScale: 'Quarterly',
              companySize: 'Medium'
            }
          })

        expect(response.status).toBe(200)
        expect(response.body.explanation).toBe('This cell represents quarterly revenue')
        expect(response.body.insights).toHaveLength(2)
      })

      it('should handle missing required fields', async () => {
        const response = await request(app)
          .post('/api/analysis/generate')
          .send({
            // Missing selectedCell and config
          })

        expect(response.status).toBe(400)
        expect(response.body.error).toContain('Missing required fields')
      })

      it('should handle service errors gracefully', async () => {
        const { OllamaService } = await import('../services/OllamaService')
        const mockOllamaService = vi.mocked(OllamaService)
        mockOllamaService.prototype.explainFormula = vi.fn().mockRejectedValue(new Error('Service unavailable'))

        const response = await request(app)
          .post('/api/analysis/generate')
          .send({
            selectedCell: {
              rowIndex: 0,
              colIndex: 1,
              rowData: { name: 'Revenue', values: [100], isCalculated: false, category: 'revenue' },
              columnName: 'Q1',
              value: 100
            },
            config: { statementType: 'income-statement' }
          })

        expect(response.status).toBe(200) // Should still return 200 with fallback
        expect(response.body.explanation).toContain('AI service is currently unavailable')
      })
    })

    describe('POST /api/analysis/chat', () => {
      it('should process chat messages successfully', async () => {
        const mockResponse = {
          message: 'I can help you with revenue analysis',
          actions: []
        }

        const { OllamaService } = await import('../services/OllamaService')
        const mockOllamaService = vi.mocked(OllamaService)
        mockOllamaService.prototype.processConversation = vi.fn().mockResolvedValue(mockResponse.message)

        const response = await request(app)
          .post('/api/analysis/chat')
          .send({
            message: 'Analyze my revenue trends',
            data: {
              columns: ['TTM', 'Q1 2024'],
              rows: [{
                name: 'Revenue',
                values: [10000, 2500],
                isCalculated: false,
                category: 'revenue'
              }]
            },
            config: {
              statementType: 'income-statement',
              industry: 'Technology'
            }
          })

        expect(response.status).toBe(200)
        expect(response.body.message).toBe('I can help you with revenue analysis')
        expect(response.body.actions).toEqual([])
      })

      it('should handle chat processing errors', async () => {
        const { OllamaService } = await import('../services/OllamaService')
        const mockOllamaService = vi.mocked(OllamaService)
        mockOllamaService.prototype.processConversation = vi.fn().mockRejectedValue(new Error('Chat service error'))

        const response = await request(app)
          .post('/api/analysis/chat')
          .send({
            message: 'Test message',
            data: { columns: [], rows: [] },
            config: { statementType: 'income-statement' }
          })

        expect(response.status).toBe(200) // Should return fallback response
        expect(response.body.message).toContain('Sorry, I encountered an error')
      })
    })

    describe('GET /api/analysis/status', () => {
      it('should return service status', async () => {
        const { OllamaService } = await import('../services/OllamaService')
        const mockOllamaService = vi.mocked(OllamaService)
        mockOllamaService.prototype.healthCheck = vi.fn().mockResolvedValue({
          status: 'healthy',
          available: true,
          model: 'gemma3:latest'
        })

        const response = await request(app)
          .get('/api/analysis/status')

        expect(response.status).toBe(200)
        expect(response.body.status).toBe('healthy')
        expect(response.body.available).toBe(true)
      })
    })
  })

  describe('Ollama Routes', () => {
    describe('POST /api/ollama/chat', () => {
      it('should handle direct Ollama chat requests', async () => {
        const { OllamaService } = await import('../services/OllamaService')
        const mockOllamaService = vi.mocked(OllamaService)
        mockOllamaService.prototype.generateResponse = vi.fn().mockResolvedValue('Direct Ollama response')

        const response = await request(app)
          .post('/api/ollama/chat')
          .send({
            prompt: 'Explain financial modeling',
            context: {}
          })

        expect(response.status).toBe(200)
        expect(response.body.response).toBe('Direct Ollama response')
      })

      it('should handle Ollama service unavailability', async () => {
        const { OllamaService } = await import('../services/OllamaService')
        const mockOllamaService = vi.mocked(OllamaService)
        mockOllamaService.prototype.generateResponse = vi.fn().mockRejectedValue(new Error('Ollama unavailable'))

        const response = await request(app)
          .post('/api/ollama/chat')
          .send({
            prompt: 'Test prompt',
            context: {}
          })

        expect(response.status).toBe(503)
        expect(response.body.error).toContain('Ollama service unavailable')
      })
    })

    describe('POST /api/ollama/analyze', () => {
      it('should analyze financial data', async () => {
        const mockAnalysis = {
          insights: ['Revenue growing steadily'],
          warnings: [],
          recommendations: ['Consider expanding'],
          summary: 'Strong financial performance'
        }

        const { OllamaService } = await import('../services/OllamaService')
        const mockOllamaService = vi.mocked(OllamaService)
        mockOllamaService.prototype.analyzeFinancials = vi.fn().mockResolvedValue(mockAnalysis)

        const response = await request(app)
          .post('/api/ollama/analyze')
          .send({
            data: {
              revenue: 100000,
              expenses: 60000,
              profit: 40000
            },
            context: {
              industry: 'Technology',
              timeframe: 'quarterly'
            }
          })

        expect(response.status).toBe(200)
        expect(response.body.insights).toContain('Revenue growing steadily')
        expect(response.body.summary).toBe('Strong financial performance')
      })
    })

    describe('GET /api/ollama/status', () => {
      it('should return Ollama service health', async () => {
        const { OllamaService } = await import('../services/OllamaService')
        const mockOllamaService = vi.mocked(OllamaService)
        mockOllamaService.prototype.isAvailable = vi.fn().mockResolvedValue(true)
        mockOllamaService.prototype.getAvailableModels = vi.fn().mockResolvedValue(['gemma3:latest'])

        const response = await request(app)
          .get('/api/ollama/status')

        expect(response.status).toBe(200)
        expect(response.body.available).toBe(true)
        expect(response.body.models).toContain('gemma3:latest')
      })
    })
  })

  describe('Forecast Routes', () => {
    describe('POST /api/forecast/generate', () => {
      it('should generate forecasts successfully', async () => {
        const mockForecast = {
          projectedValues: [2750, 2860, 2970],
          methodology: 'Linear trend analysis',
          assumptions: ['Consistent growth rate'],
          confidence: 0.85
        }

        const { ForecastService } = await import('../services/ForecastService')
        const mockForecastService = vi.mocked(ForecastService)
        mockForecastService.prototype.generateForecast = vi.fn().mockResolvedValue(mockForecast)

        const response = await request(app)
          .post('/api/forecast/generate')
          .send({
            historicalData: [2000, 2200, 2400, 2500],
            periods: 3,
            options: {
              industry: 'Technology',
              lineItemType: 'revenue',
              seasonalityEnabled: true
            }
          })

        expect(response.status).toBe(200)
        expect(response.body.projectedValues).toHaveLength(3)
        expect(response.body.confidence).toBe(0.85)
        expect(response.body.methodology).toBe('Linear trend analysis')
      })

      it('should handle invalid forecast parameters', async () => {
        const response = await request(app)
          .post('/api/forecast/generate')
          .send({
            // Missing required fields
            periods: 3
          })

        expect(response.status).toBe(400)
        expect(response.body.error).toContain('Missing required parameters')
      })

      it('should handle forecast service errors', async () => {
        const { ForecastService } = await import('../services/ForecastService')
        const mockForecastService = vi.mocked(ForecastService)
        mockForecastService.prototype.generateForecast = vi.fn().mockRejectedValue(new Error('Forecast failed'))

        const response = await request(app)
          .post('/api/forecast/generate')
          .send({
            historicalData: [100, 200, 300],
            periods: 2,
            options: { industry: 'Technology' }
          })

        expect(response.status).toBe(500)
        expect(response.body.error).toContain('Failed to generate forecast')
      })
    })

    describe('POST /api/forecast/batch', () => {
      it('should handle batch forecasting', async () => {
        const mockBatchResults = [
          {
            lineItem: 'Revenue',
            projectedValues: [2750, 2860],
            confidence: 0.85
          },
          {
            lineItem: 'Expenses',
            projectedValues: [1650, 1716],
            confidence: 0.80
          }
        ]

        const { ForecastService } = await import('../services/ForecastService')
        const mockForecastService = vi.mocked(ForecastService)
        mockForecastService.prototype.batchForecast = vi.fn().mockResolvedValue(mockBatchResults)

        const response = await request(app)
          .post('/api/forecast/batch')
          .send({
            lineItems: [
              {
                name: 'Revenue',
                historicalData: [2000, 2200, 2400, 2500],
                type: 'revenue'
              },
              {
                name: 'Expenses',
                historicalData: [1200, 1320, 1440, 1500],
                type: 'expense'
              }
            ],
            periods: 2,
            options: { industry: 'Technology' }
          })

        expect(response.status).toBe(200)
        expect(response.body.results).toHaveLength(2)
        expect(response.body.results[0].lineItem).toBe('Revenue')
        expect(response.body.results[1].lineItem).toBe('Expenses')
      })
    })

    describe('POST /api/forecast/validate', () => {
      it('should validate forecast parameters', async () => {
        const response = await request(app)
          .post('/api/forecast/validate')
          .send({
            historicalData: [100, 200, 300, 400],
            periods: 3,
            options: {
              industry: 'Technology',
              lineItemType: 'revenue'
            }
          })

        expect(response.status).toBe(200)
        expect(response.body.valid).toBe(true)
        expect(response.body.warnings).toEqual([])
      })

      it('should detect invalid parameters', async () => {
        const response = await request(app)
          .post('/api/forecast/validate')
          .send({
            historicalData: [100], // Too few data points
            periods: 10, // Too many periods
            options: {}
          })

        expect(response.status).toBe(200)
        expect(response.body.valid).toBe(false)
        expect(response.body.errors.length).toBeGreaterThan(0)
      })
    })
  })

  describe('Health Routes', () => {
    describe('GET /api/health', () => {
      it('should return overall system health', async () => {
        // Mock all services as healthy
        const { OllamaService } = await import('../services/OllamaService')
        const { ForecastService } = await import('../services/ForecastService')
        
        const mockOllamaService = vi.mocked(OllamaService)
        const mockForecastService = vi.mocked(ForecastService)
        
        mockOllamaService.prototype.healthCheck = vi.fn().mockResolvedValue({
          status: 'healthy',
          available: true
        })
        
        mockForecastService.prototype.healthCheck = vi.fn().mockResolvedValue({
          status: 'healthy',
          available: true
        })

        const response = await request(app)
          .get('/api/health')

        expect(response.status).toBe(200)
        expect(response.body.status).toBe('healthy')
        expect(response.body.services.ollama.status).toBe('healthy')
        expect(response.body.services.forecast.status).toBe('healthy')
      })

      it('should report unhealthy status when services are down', async () => {
        const { OllamaService } = await import('../services/OllamaService')
        const mockOllamaService = vi.mocked(OllamaService)
        
        mockOllamaService.prototype.healthCheck = vi.fn().mockResolvedValue({
          status: 'unhealthy',
          available: false,
          error: 'Connection failed'
        })

        const response = await request(app)
          .get('/api/health')

        expect(response.status).toBe(503)
        expect(response.body.status).toBe('unhealthy')
        expect(response.body.services.ollama.status).toBe('unhealthy')
      })
    })

    describe('GET /api/health/detailed', () => {
      it('should return detailed health information', async () => {
        const response = await request(app)
          .get('/api/health/detailed')

        expect(response.status).toBe(200)
        expect(response.body).toHaveProperty('timestamp')
        expect(response.body).toHaveProperty('uptime')
        expect(response.body).toHaveProperty('memory')
        expect(response.body).toHaveProperty('services')
      })
    })
  })

  describe('Error Handling and Middleware', () => {
    it('should handle malformed JSON requests', async () => {
      const response = await request(app)
        .post('/api/analysis/generate')
        .send('invalid json')
        .set('Content-Type', 'application/json')

      expect(response.status).toBe(400)
    })

    it('should handle requests to non-existent endpoints', async () => {
      const response = await request(app)
        .get('/api/nonexistent')

      expect(response.status).toBe(404)
    })

    it('should handle large request payloads', async () => {
      const largeData = {
        data: {
          columns: Array(1000).fill('Column'),
          rows: Array(1000).fill({
            name: 'Row',
            values: Array(1000).fill(100),
            isCalculated: false,
            category: 'test'
          })
        }
      }

      const response = await request(app)
        .post('/api/analysis/generate')
        .send(largeData)

      // Should handle large payloads gracefully
      expect(response.status).toBeLessThan(500)
    })

    it('should include proper CORS headers', async () => {
      const response = await request(app)
        .get('/api/health')

      expect(response.headers).toHaveProperty('access-control-allow-origin')
    })

    it('should handle concurrent requests', async () => {
      const { OllamaService } = await import('../services/OllamaService')
      const mockOllamaService = vi.mocked(OllamaService)
      mockOllamaService.prototype.healthCheck = vi.fn().mockResolvedValue({
        status: 'healthy',
        available: true
      })

      // Send multiple concurrent requests
      const requests = Array(10).fill(null).map(() => 
        request(app).get('/api/health')
      )

      const responses = await Promise.all(requests)

      responses.forEach(response => {
        expect(response.status).toBe(200)
        expect(response.body.status).toBe('healthy')
      })
    })
  })
})