import { describe, it, expect, beforeEach, vi } from 'vitest'
import { DocumentClassificationService, DocumentRequest, ClassificationResult } from '../../services/DocumentClassificationService'
import { OllamaService } from '../../services/OllamaService'

// Mock OllamaService
vi.mock('../../services/OllamaService')

describe('DocumentClassificationService', () => {
  let classificationService: DocumentClassificationService
  let mockOllamaService: vi.Mocked<OllamaService>

  beforeEach(() => {
    mockOllamaService = {
      generateResponse: vi.fn(),
      isAvailable: vi.fn().mockResolvedValue(true)
    } as any

    classificationService = new DocumentClassificationService(mockOllamaService)
  })

  describe('Document Type Extraction', () => {
    it('should identify profitability analysis requests', () => {
      const prompt = 'I need to analyze the profitability of my SaaS business'
      const result = classificationService.extractDocumentType(prompt)
      expect(result).toBe('profitability-analysis')
    })

    it('should identify break-even analysis requests', () => {
      const prompt = 'Help me calculate the break-even point for my new product'
      const result = classificationService.extractDocumentType(prompt)
      expect(result).toBe('break-even-analysis')
    })

    it('should identify cash flow forecast requests', () => {
      const prompt = 'I want to create a cash flow forecast for the next 12 months'
      const result = classificationService.extractDocumentType(prompt)
      expect(result).toBe('cash-flow-forecast')
    })

    it('should identify ROI analysis requests', () => {
      const prompt = 'Calculate ROI and NPV for this investment opportunity'
      const result = classificationService.extractDocumentType(prompt)
      expect(result).toBe('roi-analysis')
    })

    it('should default to custom for unclear requests', () => {
      const prompt = 'I need some financial help'
      const result = classificationService.extractDocumentType(prompt)
      expect(result).toBe('custom')
    })
  })

  describe('Industry Identification', () => {
    it('should identify SaaS industry', () => {
      const prompt = 'SaaS business with recurring revenue and churn analysis'
      const result = classificationService.identifyIndustry(prompt)
      expect(result).toBe('saas')
    })

    it('should identify technology industry', () => {
      const prompt = 'Software startup with app development costs'
      const result = classificationService.identifyIndustry(prompt)
      expect(result).toBe('technology')
    })

    it('should identify healthcare industry', () => {
      const prompt = 'Medical clinic with patient volume analysis'
      const result = classificationService.identifyIndustry(prompt)
      expect(result).toBe('healthcare')
    })

    it('should identify manufacturing industry', () => {
      const prompt = 'Manufacturing company with production costs'
      const result = classificationService.identifyIndustry(prompt)
      expect(result).toBe('manufacturing')
    })

    it('should default to general for unclear industry', () => {
      const prompt = 'Business analysis needed'
      const result = classificationService.identifyIndustry(prompt)
      expect(result).toBe('general')
    })
  })

  describe('Complexity Determination', () => {
    it('should identify advanced complexity', () => {
      const prompt = 'NPV analysis with sensitivity and Monte Carlo simulation'
      const result = classificationService.determineComplexity(prompt)
      expect(result).toBe('advanced')
    })

    it('should identify intermediate complexity', () => {
      const prompt = 'Variance analysis with forecasting and projections'
      const result = classificationService.determineComplexity(prompt)
      expect(result).toBe('intermediate')
    })

    it('should identify basic complexity', () => {
      const prompt = 'Simple overview of basic financial metrics'
      const result = classificationService.determineComplexity(prompt)
      expect(result).toBe('basic')
    })

    it('should default to basic for unclear complexity', () => {
      const prompt = 'Financial stuff'
      const result = classificationService.determineComplexity(prompt)
      expect(result).toBe('basic')
    })
  })

  describe('Full Classification', () => {
    it('should classify a comprehensive SaaS profitability request', async () => {
      const request: DocumentRequest = {
        prompt: 'I need a profitability analysis for my SaaS business with MRR, churn, and customer acquisition costs',
        context: {
          industry: 'saas',
          timeframe: 'monthly',
          complexity: 'intermediate'
        }
      }

      // Mock AI response
      mockOllamaService.generateResponse.mockResolvedValue(`{
        "documentType": "profitability-analysis",
        "industry": "saas",
        "complexity": "intermediate",
        "confidence": 0.9,
        "title": "SaaS Profitability Analysis",
        "description": "Comprehensive analysis of SaaS business profitability including MRR, churn, and CAC metrics",
        "extractedContext": {
          "timeframe": "monthly",
          "businessType": "SaaS",
          "keyMetrics": ["MRR", "churn rate", "CAC", "LTV"],
          "objectives": ["analyze profitability", "optimize customer acquisition"]
        },
        "suggestedImprovements": []
      }`)

      const result = await classificationService.classifyRequest(request)

      expect(result.documentType).toBe('profitability-analysis')
      expect(result.industry).toBe('saas')
      expect(result.complexity).toBe('intermediate')
      expect(result.confidence).toBeGreaterThan(0.8)
      expect(result.title).toContain('Profitability')
      expect(result.extractedContext.keyMetrics).toContain('MRR')
    })

    it('should handle AI service failures gracefully', async () => {
      const request: DocumentRequest = {
        prompt: 'Break-even analysis for manufacturing business'
      }

      // Mock AI failure
      mockOllamaService.generateResponse.mockRejectedValue(new Error('AI service unavailable'))

      const result = await classificationService.classifyRequest(request)

      expect(result.documentType).toBe('break-even-analysis')
      expect(result.industry).toBe('manufacturing')
      expect(result.confidence).toBeLessThan(0.8) // Fallback should have lower confidence
      expect(result.suggestedImprovements).toHaveLength(3) // Should have default suggestions
    })

    it('should handle malformed AI responses', async () => {
      const request: DocumentRequest = {
        prompt: 'Cash flow forecast for retail business'
      }

      // Mock malformed AI response
      mockOllamaService.generateResponse.mockResolvedValue('This is not valid JSON')

      const result = await classificationService.classifyRequest(request)

      expect(result.documentType).toBe('cash-flow-forecast')
      expect(result.industry).toBe('retail')
      expect(result.confidence).toBeLessThan(0.8) // Should use fallback
    })
  })

  describe('Classification Validation', () => {
    it('should validate high-confidence classifications as valid', () => {
      const classification: ClassificationResult = {
        documentType: 'profitability-analysis',
        industry: 'saas',
        complexity: 'intermediate',
        confidence: 0.9,
        title: 'SaaS Profitability Analysis',
        description: 'Comprehensive profitability analysis for SaaS business',
        extractedContext: {
          keyMetrics: ['MRR', 'churn'],
          objectives: ['analyze profitability']
        },
        suggestedImprovements: []
      }

      const isValid = classificationService.validateClassification(classification)
      expect(isValid).toBe(true)
    })

    it('should invalidate low-confidence classifications', () => {
      const classification: ClassificationResult = {
        documentType: 'custom',
        industry: 'general',
        complexity: 'basic',
        confidence: 0.3,
        title: '',
        description: '',
        extractedContext: {},
        suggestedImprovements: []
      }

      const isValid = classificationService.validateClassification(classification)
      expect(isValid).toBe(false)
    })
  })

  describe('Confidence Breakdown', () => {
    it('should provide detailed confidence breakdown', () => {
      const classification: ClassificationResult = {
        documentType: 'profitability-analysis',
        industry: 'saas',
        complexity: 'intermediate',
        confidence: 0.85,
        title: 'SaaS Profitability Analysis',
        description: 'Comprehensive analysis',
        extractedContext: {
          industry: 'saas',
          businessType: 'SaaS',
          timeframe: 'monthly',
          keyMetrics: ['MRR', 'churn'],
          objectives: ['analyze profitability'],
          stakeholders: ['management']
        },
        suggestedImprovements: []
      }

      const breakdown = classificationService.getConfidenceBreakdown(classification)

      expect(breakdown.overall).toBeGreaterThan(0.7)
      expect(breakdown.factors.documentTypeConfidence).toBe(0.8)
      expect(breakdown.factors.industryConfidence).toBe(0.7)
      expect(breakdown.factors.contextCompleteness).toBeGreaterThan(0.8)
      expect(breakdown.recommendations).toHaveLength(0) // Should have no recommendations for good classification
    })

    it('should provide recommendations for poor classifications', () => {
      const classification: ClassificationResult = {
        documentType: 'custom',
        industry: 'general',
        complexity: 'basic',
        confidence: 0.4,
        title: 'Analysis',
        description: 'Some analysis',
        extractedContext: {},
        suggestedImprovements: []
      }

      const breakdown = classificationService.getConfidenceBreakdown(classification)

      expect(breakdown.overall).toBeLessThan(0.5)
      expect(breakdown.recommendations).toContain('Use more specific financial analysis terms')
      expect(breakdown.recommendations).toContain('Mention your industry or business type')
      expect(breakdown.recommendations).toContain('Provide more context about your analysis goals')
    })
  })

  describe('Suggestions Generation', () => {
    it('should provide relevant suggestions for short prompts', () => {
      const prompt = 'help'
      const suggestions = classificationService.getSuggestions(prompt)

      expect(suggestions).toContain('Try providing more details about what you want to analyze')
      expect(suggestions).toContain('Mention your industry (e.g., technology, healthcare, manufacturing)')
      expect(suggestions).toContain('Specify the time period (e.g., monthly, quarterly, 3-year forecast)')
    })

    it('should provide fewer suggestions for detailed prompts', () => {
      const prompt = 'I need a comprehensive profitability analysis for my SaaS technology startup focusing on monthly recurring revenue, customer acquisition costs, and churn rates over the next 12 months'
      const suggestions = classificationService.getSuggestions(prompt)

      expect(suggestions.length).toBeLessThan(3) // Should have fewer suggestions for detailed prompts
    })
  })

  describe('Feedback Integration', () => {
    it('should record feedback and improve future classifications', async () => {
      const originalPrompt = 'business analysis'
      const classification: ClassificationResult = {
        documentType: 'custom',
        industry: 'general',
        complexity: 'basic',
        confidence: 0.6,
        title: 'Business Analysis',
        description: 'General business analysis',
        extractedContext: {},
        suggestedImprovements: []
      }

      const feedback = {
        isAccurate: false,
        correctDocumentType: 'profitability-analysis',
        correctIndustry: 'saas',
        comments: 'This should be a SaaS profitability analysis'
      }

      await classificationService.recordFeedback(originalPrompt, classification, feedback)

      // Test that feedback improves future similar requests
      const similarRequest: DocumentRequest = {
        prompt: 'business analysis for my company'
      }

      const improvedResult = await classificationService.classifyRequest(similarRequest)
      
      // The feedback service should provide suggestions based on previous feedback
      expect(improvedResult.suggestedImprovements.length).toBeGreaterThan(0)
    })
  })

  describe('Error Handling', () => {
    it('should handle network errors gracefully', async () => {
      const request: DocumentRequest = {
        prompt: 'financial analysis'
      }

      // Mock network error
      mockOllamaService.generateResponse.mockRejectedValue(new Error('Network error'))

      const result = await classificationService.classifyRequest(request)

      expect(result).toBeDefined()
      expect(result.confidence).toBeLessThan(0.8) // Should use fallback
      expect(result.suggestedImprovements).toHaveLength(3) // Should have default suggestions
    })

    it('should handle empty prompts', async () => {
      const request: DocumentRequest = {
        prompt: ''
      }

      const result = await classificationService.classifyRequest(request)

      expect(result).toBeDefined()
      expect(result.documentType).toBe('custom')
      expect(result.confidence).toBeLessThan(0.7)
    })
  })
})