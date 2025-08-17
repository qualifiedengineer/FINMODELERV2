import request from 'supertest'
import express from 'express'
import { documentRoutes } from '../routes/documentRoutes'
import { OllamaService } from '../services/OllamaService'

// Mock OllamaService
const mockOllamaService = {
  generateResponse: jest.fn(),
  isAvailable: jest.fn().mockResolvedValue(true)
}

// Create test app
const app = express()
app.use(express.json())
app.locals.ollamaService = mockOllamaService
app.use('/api/documents', documentRoutes)

describe('Document Classification Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('POST /api/documents/classify', () => {
    it('should classify a document request successfully', async () => {
      const mockAIResponse = `{
        "documentType": "profitability-analysis",
        "industry": "saas",
        "complexity": "intermediate",
        "confidence": 0.9,
        "title": "SaaS Profitability Analysis",
        "description": "Comprehensive profitability analysis for SaaS business",
        "extractedContext": {
          "timeframe": "monthly",
          "businessType": "SaaS",
          "keyMetrics": ["MRR", "churn", "CAC"],
          "objectives": ["analyze profitability", "optimize metrics"]
        },
        "suggestedImprovements": []
      }`

      mockOllamaService.generateResponse.mockResolvedValue(mockAIResponse)

      const response = await request(app)
        .post('/api/documents/classify')
        .send({
          prompt: 'I need a profitability analysis for my SaaS business',
          context: { industry: 'saas' }
        })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.classification).toBeDefined()
      expect(response.body.classification.documentType).toBe('profitability-analysis')
      expect(response.body.classification.industry).toBe('saas')
      expect(response.body.classification.confidence).toBe(0.9)
    })

    it('should handle missing prompt', async () => {
      const response = await request(app)
        .post('/api/documents/classify')
        .send({})

      expect(response.status).toBe(400)
      expect(response.body.error).toContain('Prompt is required')
      expect(response.body.code).toBe('MISSING_PROMPT')
    })

    it('should provide fallback classification when AI fails', async () => {
      mockOllamaService.generateResponse.mockRejectedValue(new Error('AI service unavailable'))

      const response = await request(app)
        .post('/api/documents/classify')
        .send({
          prompt: 'break-even analysis for manufacturing business'
        })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.fallback).toBe(true)
      expect(response.body.classification.documentType).toBe('break-even-analysis')
      expect(response.body.classification.industry).toBe('manufacturing')
    })

    it('should handle malformed AI responses', async () => {
      mockOllamaService.generateResponse.mockResolvedValue('Invalid JSON response')

      const response = await request(app)
        .post('/api/documents/classify')
        .send({
          prompt: 'cash flow forecast'
        })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.fallback).toBe(true)
      expect(response.body.classification.documentType).toBe('cash-flow-forecast')
    })
  })

  describe('GET /api/documents/types', () => {
    it('should return available document types', async () => {
      const response = await request(app)
        .get('/api/documents/types')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.documentTypes).toBeDefined()
      expect(response.body.count).toBeGreaterThan(0)
      
      // Check specific document types
      expect(response.body.documentTypes['profitability-analysis']).toBeDefined()
      expect(response.body.documentTypes['break-even-analysis']).toBeDefined()
      expect(response.body.documentTypes['cash-flow-forecast']).toBeDefined()
      
      // Check structure of document type
      const profitabilityAnalysis = response.body.documentTypes['profitability-analysis']
      expect(profitabilityAnalysis.title).toBe('Profitability Analysis')
      expect(profitabilityAnalysis.description).toBeDefined()
      expect(profitabilityAnalysis.keyMetrics).toBeInstanceOf(Array)
    })
  })

  describe('GET /api/documents/industries', () => {
    it('should return available industries', async () => {
      const response = await request(app)
        .get('/api/documents/industries')

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.industries).toBeDefined()
      expect(response.body.count).toBeGreaterThan(0)
      
      // Check specific industries
      expect(response.body.industries['technology']).toBeDefined()
      expect(response.body.industries['saas']).toBeDefined()
      expect(response.body.industries['healthcare']).toBeDefined()
      
      // Check structure of industry
      const technology = response.body.industries['technology']
      expect(technology.name).toBe('Technology')
      expect(technology.characteristics).toBeInstanceOf(Array)
      expect(technology.commonMetrics).toBeInstanceOf(Array)
      expect(technology.typicalMargins).toBeDefined()
    })
  })

  describe('POST /api/documents/feedback', () => {
    it('should record feedback successfully', async () => {
      const feedbackData = {
        originalPrompt: 'business analysis',
        classification: {
          documentType: 'custom',
          industry: 'general',
          complexity: 'basic',
          confidence: 0.5
        },
        feedback: {
          isAccurate: false,
          correctDocumentType: 'profitability-analysis',
          correctIndustry: 'saas',
          comments: 'Should be SaaS profitability analysis'
        },
        userId: 'test-user'
      }

      const response = await request(app)
        .post('/api/documents/feedback')
        .send(feedbackData)

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.message).toContain('Feedback recorded successfully')
      expect(response.body.feedbackId).toBeDefined()
    })

    it('should handle missing feedback data', async () => {
      const response = await request(app)
        .post('/api/documents/feedback')
        .send({})

      expect(response.status).toBe(400)
      expect(response.body.error).toContain('Missing required fields')
      expect(response.body.code).toBe('MISSING_FEEDBACK_DATA')
    })
  })

  describe('POST /api/documents/validate', () => {
    it('should validate a good classification', async () => {
      const classification = {
        documentType: 'profitability-analysis',
        industry: 'saas',
        complexity: 'intermediate',
        confidence: 0.9,
        title: 'SaaS Profitability Analysis',
        description: 'Comprehensive profitability analysis for SaaS business',
        extractedContext: {
          keyMetrics: ['MRR', 'churn'],
          timeframe: 'monthly'
        }
      }

      const response = await request(app)
        .post('/api/documents/validate')
        .send({ classification })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.isValid).toBe(true)
      expect(response.body.validation).toBeDefined()
      expect(response.body.validation.issues).toHaveLength(0)
    })

    it('should identify issues in poor classification', async () => {
      const classification = {
        documentType: 'custom',
        industry: 'general',
        complexity: 'basic',
        confidence: 0.3,
        title: '',
        description: '',
        extractedContext: {}
      }

      const response = await request(app)
        .post('/api/documents/validate')
        .send({ classification })

      expect(response.status).toBe(200)
      expect(response.body.success).toBe(true)
      expect(response.body.isValid).toBe(false)
      expect(response.body.validation.issues.length).toBeGreaterThan(0)
      expect(response.body.validation.suggestions.length).toBeGreaterThan(0)
    })

    it('should handle missing classification data', async () => {
      const response = await request(app)
        .post('/api/documents/validate')
        .send({})

      expect(response.status).toBe(400)
      expect(response.body.error).toContain('Classification data is required')
      expect(response.body.code).toBe('MISSING_CLASSIFICATION')
    })
  })

  describe('Document Type Extraction', () => {
    it('should extract profitability analysis type', async () => {
      const response = await request(app)
        .post('/api/documents/classify')
        .send({
          prompt: 'I need to analyze the profitability and margins of my business'
        })

      expect(response.status).toBe(200)
      expect(response.body.classification.documentType).toBe('profitability-analysis')
    })

    it('should extract break-even analysis type', async () => {
      const response = await request(app)
        .post('/api/documents/classify')
        .send({
          prompt: 'Help me calculate the break-even point for my new product launch'
        })

      expect(response.status).toBe(200)
      expect(response.body.classification.documentType).toBe('break-even-analysis')
    })

    it('should extract cash flow forecast type', async () => {
      const response = await request(app)
        .post('/api/documents/classify')
        .send({
          prompt: 'I want to create a cash flow forecast for the next year'
        })

      expect(response.status).toBe(200)
      expect(response.body.classification.documentType).toBe('cash-flow-forecast')
    })

    it('should extract ROI analysis type', async () => {
      const response = await request(app)
        .post('/api/documents/classify')
        .send({
          prompt: 'Calculate ROI and NPV for this investment opportunity'
        })

      expect(response.status).toBe(200)
      expect(response.body.classification.documentType).toBe('roi-analysis')
    })
  })

  describe('Industry Identification', () => {
    it('should identify SaaS industry', async () => {
      const response = await request(app)
        .post('/api/documents/classify')
        .send({
          prompt: 'SaaS business profitability with MRR and churn analysis'
        })

      expect(response.status).toBe(200)
      expect(response.body.classification.industry).toBe('saas')
    })

    it('should identify technology industry', async () => {
      const response = await request(app)
        .post('/api/documents/classify')
        .send({
          prompt: 'Software startup financial analysis with app development costs'
        })

      expect(response.status).toBe(200)
      expect(response.body.classification.industry).toBe('technology')
    })

    it('should identify healthcare industry', async () => {
      const response = await request(app)
        .post('/api/documents/classify')
        .send({
          prompt: 'Medical clinic profitability with patient volume metrics'
        })

      expect(response.status).toBe(200)
      expect(response.body.classification.industry).toBe('healthcare')
    })
  })

  describe('Complexity Determination', () => {
    it('should identify advanced complexity', async () => {
      const response = await request(app)
        .post('/api/documents/classify')
        .send({
          prompt: 'NPV analysis with Monte Carlo simulation and sensitivity analysis'
        })

      expect(response.status).toBe(200)
      expect(response.body.classification.complexity).toBe('advanced')
    })

    it('should identify intermediate complexity', async () => {
      const response = await request(app)
        .post('/api/documents/classify')
        .send({
          prompt: 'Variance analysis with forecasting and trend projections'
        })

      expect(response.status).toBe(200)
      expect(response.body.classification.complexity).toBe('intermediate')
    })

    it('should identify basic complexity', async () => {
      const response = await request(app)
        .post('/api/documents/classify')
        .send({
          prompt: 'Simple financial overview with basic metrics'
        })

      expect(response.status).toBe(200)
      expect(response.body.classification.complexity).toBe('basic')
    })
  })
})