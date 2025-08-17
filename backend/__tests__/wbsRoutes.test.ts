import request from 'supertest'
import express from 'express'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { wbsRoutes } from '../routes/wbsRoutes'
import { OllamaService } from '../services/OllamaService'

// Mock OllamaService
vi.mock('../services/OllamaService')

describe('WBS Routes', () => {
  let app: express.Application
  let mockOllamaService: vi.Mocked<OllamaService>

  beforeEach(() => {
    app = express()
    app.use(express.json())
    
    mockOllamaService = {
      generateResponse: vi.fn(),
      isAvailable: vi.fn().mockResolvedValue(true)
    } as any

    app.locals.ollamaService = mockOllamaService
    app.use('/api/wbs', wbsRoutes)
  })

  describe('POST /api/wbs/generate', () => {
    it('should generate WBS structure successfully', async () => {
      const generationRequest = {
        documentType: 'profitability-analysis',
        industry: 'saas',
        complexity: 'basic',
        context: {
          businessType: 'Startup',
          timeframe: 'Annual'
        },
        preferences: {
          includeIndustryStandards: true,
          includeFormulas: true,
          maxDepth: 3,
          maxLineItems: 20,
          currency: 'USD'
        }
      }

      // Mock AI response
      mockOllamaService.generateResponse.mockResolvedValue(`
        {
          "title": "SaaS Profitability Analysis",
          "description": "Comprehensive profitability analysis",
          "categories": [
            {
              "name": "revenue",
              "displayName": "Revenue",
              "description": "Revenue streams",
              "level": 1,
              "order": 1,
              "categoryType": "section",
              "required": true,
              "lineItems": [
                {
                  "name": "mrr",
                  "displayName": "Monthly Recurring Revenue",
                  "description": "Predictable monthly revenue",
                  "dataType": "currency",
                  "isCalculated": false,
                  "isRequired": true,
                  "order": 1,
                  "level": 1,
                  "complexityLevel": "basic",
                  "industryRelevance": 1.0
                }
              ],
              "children": []
            }
          ]
        }
      `)

      const response = await request(app)
        .post('/api/wbs/generate')
        .send(generationRequest)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.result).toBeDefined()
      expect(response.body.result.structure).toBeDefined()
      expect(response.body.result.structure.title).toBe('SaaS Profitability Analysis')
      expect(response.body.result.confidence).toBeGreaterThan(0)
      expect(response.body.result.processingTime).toBeGreaterThan(0)
    })

    it('should return 400 for missing required fields', async () => {
      const invalidRequest = {
        // Missing documentType, industry, complexity
        context: {},
        preferences: {}
      }

      const response = await request(app)
        .post('/api/wbs/generate')
        .send(invalidRequest)
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toContain('Missing required fields')
      expect(response.body.code).toBe('MISSING_REQUIRED_FIELDS')
    })

    it('should handle AI service failure gracefully', async () => {
      const generationRequest = {
        documentType: 'profitability-analysis',
        industry: 'general',
        complexity: 'basic',
        context: {},
        preferences: {}
      }

      // Mock AI service failure
      mockOllamaService.generateResponse.mockRejectedValue(new Error('AI service unavailable'))

      const response = await request(app)
        .post('/api/wbs/generate')
        .send(generationRequest)
        .expect(500)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Failed to generate WBS structure')
      expect(response.body.code).toBe('WBS_GENERATION_ERROR')
    })

    it('should apply default preferences when not provided', async () => {
      const minimalRequest = {
        documentType: 'break-even-analysis',
        industry: 'manufacturing',
        complexity: 'intermediate'
      }

      mockOllamaService.generateResponse.mockResolvedValue(`
        {
          "title": "Break-Even Analysis",
          "description": "Manufacturing break-even analysis",
          "categories": []
        }
      `)

      const response = await request(app)
        .post('/api/wbs/generate')
        .send(minimalRequest)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.result.structure).toBeDefined()
    })
  })

  describe('POST /api/wbs/validate', () => {
    it('should validate WBS structure', async () => {
      const structure = {
        id: 'test_wbs',
        documentType: 'profitability-analysis',
        title: 'Test Structure',
        description: 'Test structure',
        industry: 'general',
        complexity: 'basic',
        categories: [
          {
            id: 'cat_1',
            name: 'revenue',
            displayName: 'Revenue',
            description: 'Revenue items',
            level: 1,
            children: [],
            lineItems: [
              {
                id: 'li_1',
                name: 'total_revenue',
                displayName: 'Total Revenue',
                description: 'Total revenue',
                dataType: 'currency',
                isCalculated: false,
                isRequired: true,
                category: 'cat_1',
                order: 1,
                level: 1,
                dependencies: [],
                validationRules: [],
                formatting: [],
                industryRelevance: 0.8,
                complexityLevel: 'basic'
              }
            ],
            order: 1,
            isCollapsible: true,
            isExpanded: true,
            categoryType: 'section',
            industrySpecific: false,
            required: true
          }
        ],
        metadata: {
          generatedAt: new Date(),
          generatedBy: 'ai',
          industry: 'general',
          documentType: 'profitability-analysis',
          complexity: 'basic',
          estimatedCompletionTime: 30,
          totalLineItems: 1,
          calculatedFields: 0,
          requiredFields: 1,
          confidence: 0.8,
          customizations: []
        },
        validation: {
          isValid: true,
          errors: [],
          warnings: [],
          suggestions: [],
          completeness: 0.8,
          consistency: 0.8,
          industryAlignment: 0.8
        },
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date()
      }

      const response = await request(app)
        .post('/api/wbs/validate')
        .send({ structure })
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.validation).toBeDefined()
      expect(response.body.isValid).toBe(true)
    })

    it('should return 400 for missing structure', async () => {
      const response = await request(app)
        .post('/api/wbs/validate')
        .send({})
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('WBS structure is required for validation')
      expect(response.body.code).toBe('MISSING_STRUCTURE')
    })
  })

  describe('POST /api/wbs/optimize', () => {
    it('should optimize WBS structure', async () => {
      const structure = {
        id: 'test_wbs',
        title: 'Test Structure',
        categories: []
      }

      const options = {
        optimizeFor: 'completeness',
        removeRedundancy: true,
        consolidateCategories: false
      }

      const response = await request(app)
        .post('/api/wbs/optimize')
        .send({ structure, options })
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.result).toBeDefined()
      expect(response.body.result.originalStructure).toBeDefined()
      expect(response.body.result.optimizedStructure).toBeDefined()
      expect(response.body.result.metrics).toBeDefined()
    })

    it('should return 400 for missing structure', async () => {
      const response = await request(app)
        .post('/api/wbs/optimize')
        .send({ options: {} })
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('WBS structure is required for optimization')
      expect(response.body.code).toBe('MISSING_STRUCTURE')
    })
  })

  describe('GET /api/wbs/templates', () => {
    it('should return available templates', async () => {
      const response = await request(app)
        .get('/api/wbs/templates')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.templates).toBeDefined()
      expect(Array.isArray(response.body.templates)).toBe(true)
      expect(response.body.total).toBeGreaterThanOrEqual(0)
    })

    it('should filter templates by document type', async () => {
      const response = await request(app)
        .get('/api/wbs/templates?documentType=profitability-analysis')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.templates).toBeDefined()
      
      // All returned templates should match the filter
      response.body.templates.forEach((template: any) => {
        expect(template.documentType).toBe('profitability-analysis')
      })
    })

    it('should filter templates by industry', async () => {
      const response = await request(app)
        .get('/api/wbs/templates?industry=manufacturing')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.templates).toBeDefined()
      
      // All returned templates should match the filter or be general
      response.body.templates.forEach((template: any) => {
        expect(['manufacturing', 'general']).toContain(template.industry)
      })
    })
  })

  describe('GET /api/wbs/templates/:id', () => {
    it('should return specific template', async () => {
      const templateId = 'template_test_123'

      const response = await request(app)
        .get(`/api/wbs/templates/${templateId}`)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.template).toBeDefined()
      expect(response.body.template.id).toBe(templateId)
      expect(response.body.template.structure).toBeDefined()
    })
  })

  describe('POST /api/wbs/export', () => {
    it('should export WBS structure as JSON', async () => {
      const structure = {
        id: 'test_wbs',
        title: 'Test Structure',
        description: 'Test export',
        categories: []
      }

      const options = {
        format: 'json',
        includeMetadata: true
      }

      const response = await request(app)
        .post('/api/wbs/export')
        .send({ structure, options })
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.result).toBeDefined()
      expect(response.body.result.format).toBe('json')
      expect(response.body.result.data).toBeDefined()
      expect(response.body.result.filename).toContain('.json')
    })

    it('should export WBS structure as CSV', async () => {
      const structure = {
        id: 'test_wbs',
        title: 'Test Structure',
        categories: [
          {
            displayName: 'Revenue',
            lineItems: [
              {
                displayName: 'Total Revenue',
                dataType: 'currency',
                isRequired: true,
                formula: ''
              }
            ]
          }
        ]
      }

      const options = {
        format: 'csv'
      }

      const response = await request(app)
        .post('/api/wbs/export')
        .send({ structure, options })
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.result.format).toBe('csv')
      expect(response.body.result.data).toContain('Category,Line Item,Data Type,Required,Formula')
      expect(response.body.result.filename).toContain('.csv')
    })

    it('should return 400 for missing structure', async () => {
      const response = await request(app)
        .post('/api/wbs/export')
        .send({ options: { format: 'json' } })
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('WBS structure is required for export')
      expect(response.body.code).toBe('MISSING_STRUCTURE')
    })

    it('should return 400 for unsupported format', async () => {
      const structure = { id: 'test', categories: [] }
      const options = { format: 'xml' }

      const response = await request(app)
        .post('/api/wbs/export')
        .send({ structure, options })
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Unsupported export format')
      expect(response.body.code).toBe('UNSUPPORTED_FORMAT')
    })
  })

  describe('POST /api/wbs/import', () => {
    it('should import WBS structure from JSON', async () => {
      const jsonData = {
        id: 'imported_wbs',
        title: 'Imported Structure',
        description: 'Imported from JSON',
        categories: []
      }

      const options = {
        format: 'json',
        preserveIds: false
      }

      const response = await request(app)
        .post('/api/wbs/import')
        .send({ data: jsonData, options })
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.result.success).toBe(true)
      expect(response.body.result.structure).toBeDefined()
      expect(response.body.result.statistics).toBeDefined()
    })

    it('should import WBS structure from JSON string', async () => {
      const jsonString = JSON.stringify({
        id: 'imported_wbs',
        title: 'Imported Structure',
        categories: []
      })

      const options = {
        format: 'json'
      }

      const response = await request(app)
        .post('/api/wbs/import')
        .send({ data: jsonString, options })
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.result.structure).toBeDefined()
    })

    it('should return 400 for invalid JSON', async () => {
      const invalidJson = '{ invalid json }'
      const options = { format: 'json' }

      const response = await request(app)
        .post('/api/wbs/import')
        .send({ data: invalidJson, options })
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Invalid JSON format')
      expect(response.body.code).toBe('INVALID_JSON')
    })

    it('should return 400 for missing data', async () => {
      const response = await request(app)
        .post('/api/wbs/import')
        .send({ options: { format: 'json' } })
        .expect(400)

      expect(response.body.success).toBe(false)
      expect(response.body.error).toBe('Import data is required')
      expect(response.body.code).toBe('MISSING_DATA')
    })
  })

  describe('GET /api/wbs/search', () => {
    it('should search WBS structures', async () => {
      const response = await request(app)
        .get('/api/wbs/search')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.result).toBeDefined()
      expect(response.body.result.structures).toBeDefined()
      expect(response.body.result.templates).toBeDefined()
      expect(response.body.result.facets).toBeDefined()
    })

    it('should search with query parameters', async () => {
      const response = await request(app)
        .get('/api/wbs/search?query=profitability&documentType=profitability-analysis&industry=saas')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.result).toBeDefined()
    })
  })

  describe('GET /api/wbs/industry-standards/:industry', () => {
    it('should return industry standards for SaaS', async () => {
      const response = await request(app)
        .get('/api/wbs/industry-standards/saas')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.standards).toBeDefined()
      expect(response.body.industry).toBe('saas')
      expect(Array.isArray(response.body.standards)).toBe(true)
      
      // Should have SaaS-specific standards
      if (response.body.standards.length > 0) {
        expect(response.body.standards[0].industry).toBe('saas')
      }
    })

    it('should return industry standards for manufacturing', async () => {
      const response = await request(app)
        .get('/api/wbs/industry-standards/manufacturing')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.industry).toBe('manufacturing')
      expect(response.body.standards).toBeDefined()
    })

    it('should return empty array for unknown industry', async () => {
      const response = await request(app)
        .get('/api/wbs/industry-standards/unknown-industry')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.industry).toBe('unknown-industry')
      expect(response.body.standards).toHaveLength(0)
    })
  })
})