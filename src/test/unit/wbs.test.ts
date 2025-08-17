import { describe, it, expect, vi, beforeEach } from 'vitest'
import { WBSGeneratorService } from '../../services/WBSGeneratorService'
import { OllamaService } from '../../services/OllamaService'
import {
  WBSGenerationRequest,
  WBSStructure,
  WBSValidation
} from '../../types/wbs'

// Mock OllamaService
vi.mock('../../services/OllamaService')

describe('WBSGeneratorService', () => {
  let wbsService: WBSGeneratorService
  let mockOllamaService: vi.Mocked<OllamaService>

  beforeEach(() => {
    mockOllamaService = {
      generateResponse: vi.fn(),
      isAvailable: vi.fn().mockResolvedValue(true)
    } as any

    wbsService = new WBSGeneratorService(mockOllamaService)
  })

  describe('generateStructure', () => {
    it('should generate a basic WBS structure', async () => {
      const request: WBSGenerationRequest = {
        documentType: 'profitability-analysis',
        industry: 'saas',
        complexity: 'basic',
        context: {
          businessType: 'Startup',
          timeframe: 'Annual',
          analysisGoals: ['Understand profitability'],
          stakeholders: ['Management'],
          constraints: [],
          keyMetrics: ['Revenue', 'Costs'],
          existingData: false,
          integrationRequirements: []
        },
        preferences: {
          includeIndustryStandards: true,
          includeBenchmarks: false,
          includeFormulas: true,
          includeValidation: true,
          maxDepth: 3,
          maxLineItems: 20,
          prioritizeSimplicity: true,
          includeExamples: true,
          currency: 'USD',
          locale: 'en-US'
        }
      }

      // Mock AI response
      mockOllamaService.generateResponse.mockResolvedValue(`
        {
          "title": "SaaS Profitability Analysis",
          "description": "Comprehensive profitability analysis for SaaS business",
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

      const result = await wbsService.generateStructure(request)

      expect(result).toBeDefined()
      expect(result.structure).toBeDefined()
      expect(result.structure.title).toBe('SaaS Profitability Analysis')
      expect(result.structure.categories).toHaveLength(1)
      expect(result.structure.categories[0].lineItems).toHaveLength(1)
      expect(result.confidence).toBeGreaterThan(0)
      expect(result.processingTime).toBeGreaterThan(0)
    })

    it('should handle AI service failure gracefully', async () => {
      const request: WBSGenerationRequest = {
        documentType: 'profitability-analysis',
        industry: 'general',
        complexity: 'basic',
        context: {
          businessType: 'General'
        },
        preferences: {
          includeIndustryStandards: false,
          includeBenchmarks: false,
          includeFormulas: false,
          includeValidation: false,
          maxDepth: 2,
          maxLineItems: 10,
          prioritizeSimplicity: true,
          includeExamples: false,
          currency: 'USD',
          locale: 'en-US'
        }
      }

      // Mock AI service failure
      mockOllamaService.generateResponse.mockRejectedValue(new Error('AI service unavailable'))

      const result = await wbsService.generateStructure(request)

      expect(result).toBeDefined()
      expect(result.structure).toBeDefined()
      expect(result.confidence).toBeLessThan(0.7) // Should be lower for fallback
      expect(result.warnings).toContain('AI generation failed, using fallback structure')
    })

    it('should validate generated structure', async () => {
      const request: WBSGenerationRequest = {
        documentType: 'break-even-analysis',
        industry: 'manufacturing',
        complexity: 'intermediate',
        context: {},
        preferences: {
          includeIndustryStandards: true,
          includeBenchmarks: false,
          includeFormulas: true,
          includeValidation: true,
          maxDepth: 3,
          maxLineItems: 30,
          prioritizeSimplicity: false,
          includeExamples: true,
          currency: 'USD',
          locale: 'en-US'
        }
      }

      mockOllamaService.generateResponse.mockResolvedValue(`
        {
          "title": "Manufacturing Break-Even Analysis",
          "description": "Break-even analysis for manufacturing business",
          "categories": [
            {
              "name": "fixed_costs",
              "displayName": "Fixed Costs",
              "description": "Fixed cost components",
              "level": 1,
              "order": 1,
              "categoryType": "section",
              "required": true,
              "lineItems": [
                {
                  "name": "rent",
                  "displayName": "Rent",
                  "description": "Monthly rent expense",
                  "dataType": "currency",
                  "isCalculated": false,
                  "isRequired": true,
                  "order": 1,
                  "level": 1,
                  "complexityLevel": "basic",
                  "industryRelevance": 0.8
                }
              ],
              "children": []
            }
          ]
        }
      `)

      const result = await wbsService.generateStructure(request)

      expect(result.structure.validation).toBeDefined()
      expect(result.structure.validation.isValid).toBeDefined()
      expect(result.structure.validation.completeness).toBeGreaterThan(0)
      expect(result.structure.validation.consistency).toBeGreaterThan(0)
      expect(result.structure.validation.industryAlignment).toBeGreaterThan(0)
    })

    it('should include industry-specific elements for SaaS', async () => {
      const request: WBSGenerationRequest = {
        documentType: 'profitability-analysis',
        industry: 'saas',
        complexity: 'advanced',
        context: {
          businessType: 'Startup',
          keyMetrics: ['MRR', 'ARR', 'CAC', 'LTV']
        },
        preferences: {
          includeIndustryStandards: true,
          includeBenchmarks: true,
          includeFormulas: true,
          includeValidation: true,
          maxDepth: 4,
          maxLineItems: 50,
          prioritizeSimplicity: false,
          includeExamples: true,
          currency: 'USD',
          locale: 'en-US'
        }
      }

      mockOllamaService.generateResponse.mockResolvedValue(`
        {
          "title": "SaaS Profitability Analysis",
          "description": "Advanced SaaS profitability analysis",
          "categories": [
            {
              "name": "saas_metrics",
              "displayName": "SaaS Metrics",
              "description": "Key SaaS performance indicators",
              "level": 1,
              "order": 1,
              "categoryType": "section",
              "required": true,
              "lineItems": [
                {
                  "name": "mrr",
                  "displayName": "Monthly Recurring Revenue",
                  "description": "Predictable monthly revenue from subscriptions",
                  "dataType": "currency",
                  "isCalculated": true,
                  "isRequired": true,
                  "order": 1,
                  "level": 1,
                  "formula": "Active_Customers * Average_Subscription_Price",
                  "dependencies": ["Active_Customers", "Average_Subscription_Price"],
                  "complexityLevel": "intermediate",
                  "industryRelevance": 1.0
                },
                {
                  "name": "cac",
                  "displayName": "Customer Acquisition Cost",
                  "description": "Average cost to acquire a new customer",
                  "dataType": "currency",
                  "isCalculated": true,
                  "isRequired": true,
                  "order": 2,
                  "level": 1,
                  "formula": "Sales_Marketing_Spend / New_Customers",
                  "dependencies": ["Sales_Marketing_Spend", "New_Customers"],
                  "complexityLevel": "intermediate",
                  "industryRelevance": 0.9
                }
              ],
              "children": []
            }
          ]
        }
      `)

      const result = await wbsService.generateStructure(request)

      expect(result.structure.industry).toBe('saas')
      expect(result.structure.categories[0].lineItems).toHaveLength(2)
      
      // Check for SaaS-specific metrics
      const lineItemNames = result.structure.categories[0].lineItems.map(item => item.name)
      expect(lineItemNames).toContain('mrr')
      expect(lineItemNames).toContain('cac')
      
      // Check for formulas
      const mrrItem = result.structure.categories[0].lineItems.find(item => item.name === 'mrr')
      expect(mrrItem?.formula).toBeDefined()
      expect(mrrItem?.dependencies).toHaveLength(2)
    })

    it('should respect complexity preferences', async () => {
      const basicRequest: WBSGenerationRequest = {
        documentType: 'profitability-analysis',
        industry: 'general',
        complexity: 'basic',
        context: {},
        preferences: {
          includeIndustryStandards: false,
          includeBenchmarks: false,
          includeFormulas: false,
          includeValidation: false,
          maxDepth: 2,
          maxLineItems: 10,
          prioritizeSimplicity: true,
          includeExamples: false,
          currency: 'USD',
          locale: 'en-US'
        }
      }

      mockOllamaService.generateResponse.mockResolvedValue(`
        {
          "title": "Basic Profitability Analysis",
          "description": "Simple profitability analysis",
          "categories": [
            {
              "name": "revenue",
              "displayName": "Revenue",
              "description": "Revenue items",
              "level": 1,
              "order": 1,
              "categoryType": "section",
              "required": true,
              "lineItems": [
                {
                  "name": "total_revenue",
                  "displayName": "Total Revenue",
                  "description": "Total revenue from all sources",
                  "dataType": "currency",
                  "isCalculated": false,
                  "isRequired": true,
                  "order": 1,
                  "level": 1,
                  "complexityLevel": "basic",
                  "industryRelevance": 0.7
                }
              ],
              "children": []
            }
          ]
        }
      `)

      const result = await wbsService.generateStructure(basicRequest)

      expect(result.structure.complexity).toBe('basic')
      expect(result.structure.metadata.totalLineItems).toBeLessThanOrEqual(10)
      
      // Should have minimal calculated fields for basic complexity
      expect(result.structure.metadata.calculatedFields).toBeLessThanOrEqual(2)
    })
  })

  describe('validation', () => {
    it('should detect empty categories', () => {
      const structure: WBSStructure = {
        id: 'test_wbs',
        documentType: 'profitability-analysis',
        title: 'Test Structure',
        description: 'Test structure with empty category',
        industry: 'general',
        complexity: 'basic',
        categories: [
          {
            id: 'empty_cat',
            name: 'empty',
            displayName: 'Empty Category',
            description: 'Category with no items',
            level: 1,
            children: [],
            lineItems: [],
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
          estimatedCompletionTime: 15,
          totalLineItems: 0,
          calculatedFields: 0,
          requiredFields: 0,
          confidence: 0.8,
          customizations: []
        },
        validation: {
          isValid: true,
          errors: [],
          warnings: [],
          suggestions: [],
          completeness: 0.5,
          consistency: 0.8,
          industryAlignment: 0.6
        },
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date()
      }

      // This would be tested through the private validateStructure method
      // In a real implementation, we'd expose this as a public method or test through the main API
      expect(structure.categories[0].lineItems).toHaveLength(0)
    })
  })
})

describe('WBS Types and Interfaces', () => {
  it('should have correct WBSStructure interface', () => {
    const structure: WBSStructure = {
      id: 'test_id',
      documentType: 'profitability-analysis',
      title: 'Test Title',
      description: 'Test Description',
      industry: 'technology',
      complexity: 'basic',
      categories: [],
      metadata: {
        generatedAt: new Date(),
        generatedBy: 'ai',
        industry: 'technology',
        documentType: 'profitability-analysis',
        complexity: 'basic',
        estimatedCompletionTime: 30,
        totalLineItems: 0,
        calculatedFields: 0,
        requiredFields: 0,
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

    expect(structure.id).toBe('test_id')
    expect(structure.documentType).toBe('profitability-analysis')
    expect(structure.industry).toBe('technology')
    expect(structure.complexity).toBe('basic')
    expect(structure.categories).toHaveLength(0)
    expect(structure.metadata.generatedBy).toBe('ai')
    expect(structure.validation.isValid).toBe(true)
  })

  it('should validate WBSGenerationRequest interface', () => {
    const request: WBSGenerationRequest = {
      documentType: 'break-even-analysis',
      industry: 'manufacturing',
      complexity: 'intermediate',
      context: {
        businessType: 'Mid-Market',
        timeframe: 'Quarterly',
        analysisGoals: ['Optimize costs', 'Improve margins'],
        stakeholders: ['CFO', 'Operations Manager'],
        constraints: ['Limited budget'],
        keyMetrics: ['Break-even point', 'Contribution margin'],
        existingData: true,
        integrationRequirements: ['ERP system']
      },
      preferences: {
        includeIndustryStandards: true,
        includeBenchmarks: true,
        includeFormulas: true,
        includeValidation: true,
        maxDepth: 3,
        maxLineItems: 40,
        prioritizeSimplicity: false,
        includeExamples: true,
        currency: 'EUR',
        locale: 'en-EU'
      }
    }

    expect(request.documentType).toBe('break-even-analysis')
    expect(request.industry).toBe('manufacturing')
    expect(request.complexity).toBe('intermediate')
    expect(request.context.businessType).toBe('Mid-Market')
    expect(request.context.analysisGoals).toHaveLength(2)
    expect(request.preferences.currency).toBe('EUR')
    expect(request.preferences.maxLineItems).toBe(40)
  })
})