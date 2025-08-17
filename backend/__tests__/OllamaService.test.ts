import { describe, it, expect, beforeEach, vi, Mock } from 'vitest'
import { OllamaService } from '../services/OllamaService'

// Mock the Ollama client
vi.mock('ollama', () => ({
  Ollama: vi.fn().mockImplementation(() => ({
    generate: vi.fn(),
    list: vi.fn()
  }))
}))

describe('OllamaService', () => {
  let ollamaService: OllamaService
  let mockOllama: any

  beforeEach(() => {
    ollamaService = new OllamaService()
    mockOllama = (ollamaService as any).ollama
  })

  describe('explainFormula', () => {
    it('should return formula explanation when AI service is available', async () => {
      const mockResponse = {
        response: JSON.stringify({
          plainEnglish: 'This formula calculates gross profit by subtracting cost of goods sold from revenue',
          stepByStep: ['Take total revenue', 'Subtract cost of goods sold', 'Result is gross profit'],
          example: {
            description: 'Example with $100k revenue and $60k COGS',
            inputs: { revenue: 100000, cogs: 60000 },
            formula: 'revenue - cogs',
            result: 40000,
            steps: ['100000 - 60000 = 40000'],
            explanation: 'This shows a healthy 40% gross margin'
          },
          assumptions: ['Revenue is accurately recorded', 'COGS includes all direct costs'],
          limitations: ['Does not account for operating expenses'],
          confidence: 0.95,
          relatedConcepts: ['Gross Margin', 'Operating Profit']
        })
      }

      mockOllama.generate.mockResolvedValue(mockResponse)

      const result = await ollamaService.explainFormula('revenue - cogs', { statementType: 'IncomeStatement' })

      expect(result.plainEnglish).toContain('gross profit')
      expect(result.stepByStep).toHaveLength(3)
      expect(result.example.result).toBe(40000)
      expect(result.confidence).toBe(0.95)
      expect(result.relatedConcepts).toContain('Gross Margin')
    })

    it('should return fallback explanation when AI service fails', async () => {
      mockOllama.generate.mockRejectedValue(new Error('Service unavailable'))

      const result = await ollamaService.explainFormula('revenue - cogs', {})

      expect(result.plainEnglish).toContain('revenue - cogs')
      expect(result.limitations).toContain('AI service unavailable for detailed explanation')
      expect(result.confidence).toBe(0.5)
    })

    it('should handle malformed JSON responses', async () => {
      mockOllama.generate.mockResolvedValue({ response: 'invalid json' })

      const result = await ollamaService.explainFormula('revenue - cogs', {})

      expect(result.plainEnglish).toContain('revenue - cogs')
      expect(result.confidence).toBe(0.5)
    })
  })

  describe('analyzeFinancials', () => {
    it('should return comprehensive financial analysis', async () => {
      const mockResponse = {
        response: JSON.stringify({
          insights: [{
            type: 'insight',
            title: 'Strong Revenue Growth',
            description: 'Revenue increased 25% year-over-year',
            confidence: 0.9,
            impact: 'high',
            actionable: false,
            relatedItems: ['revenue']
          }],
          warnings: [{
            type: 'data_quality',
            severity: 'warning',
            message: 'Cash flow declining despite profit growth',
            suggestedFix: 'Review working capital management'
          }],
          recommendations: ['Improve inventory turnover', 'Reduce accounts receivable days'],
          ratios: [{
            name: 'Current Ratio',
            value: 1.5,
            formula: 'Current Assets / Current Liabilities',
            interpretation: 'Adequate liquidity',
            benchmark: 2.0,
            category: 'Liquidity',
            isGood: false
          }],
          trends: [{
            lineItem: 'revenue',
            trend: 'increasing',
            growthRate: 0.25,
            confidence: 0.85
          }],
          anomalies: [{
            lineItem: 'marketing_expense',
            period: '2023-Q3',
            expectedValue: 50000,
            actualValue: 85000,
            deviation: 0.7,
            severity: 'medium',
            explanation: 'Marketing spend 70% above expected'
          }],
          summary: 'Overall financial health is strong',
          confidence: 0.88
        })
      }

      mockOllama.generate.mockResolvedValue(mockResponse)

      const result = await ollamaService.analyzeFinancials({
        revenue: 1000000,
        expenses: 600000,
        profit: 400000
      })

      expect(result.insights).toHaveLength(1)
      expect(result.insights[0].title).toBe('Strong Revenue Growth')
      expect(result.ratios).toHaveLength(1)
      expect(result.ratios![0].name).toBe('Current Ratio')
      expect(result.trends).toHaveLength(1)
      expect(result.anomalies).toHaveLength(1)
      expect(result.confidence).toBe(0.88)
    })

    it('should return fallback analysis when service fails', async () => {
      mockOllama.generate.mockRejectedValue(new Error('Service unavailable'))

      const result = await ollamaService.analyzeFinancials({ revenue: 100000 })

      expect(result.insights[0].title).toBe('Analysis Unavailable')
      expect(result.warnings[0].message).toContain('Unable to perform AI-powered analysis')
      expect(result.confidence).toBe(0.1)
    })
  })

  describe('suggestLineItems', () => {
    it('should return line item suggestions for income statement', async () => {
      const mockResponse = {
        response: JSON.stringify([
          {
            name: 'total_revenue',
            displayName: 'Total Revenue',
            category: 'Revenue',
            subcategory: 'Operating Revenue',
            description: 'Total sales revenue from all operations',
            isRequired: true,
            defaultFormula: 'product_sales + service_revenue',
            dataType: 'currency',
            priority: 10
          },
          {
            name: 'cost_of_goods_sold',
            displayName: 'Cost of Goods Sold',
            category: 'Cost of Sales',
            description: 'Direct costs of production',
            isRequired: true,
            dataType: 'currency',
            priority: 9
          }
        ])
      }

      mockOllama.generate.mockResolvedValue(mockResponse)

      const result = await ollamaService.suggestLineItems('IncomeStatement', 'Technology', 'Medium')

      expect(result).toHaveLength(2)
      expect(result[0].name).toBe('total_revenue')
      expect(result[0].isRequired).toBe(true)
      expect(result[0].priority).toBe(10)
      expect(result[1].name).toBe('cost_of_goods_sold')
    })

    it('should return default line items when service fails', async () => {
      mockOllama.generate.mockRejectedValue(new Error('Service unavailable'))

      const result = await ollamaService.suggestLineItems('IncomeStatement')

      expect(result.length).toBeGreaterThan(0)
      expect(result[0].name).toBe('total_revenue')
      expect(result[0].dataType).toBe('currency')
    })
  })

  describe('validateCalculation', () => {
    it('should validate calculation accuracy', async () => {
      const mockResponse = {
        response: JSON.stringify({
          isValid: true,
          errors: [],
          warnings: ['Result seems unusually high'],
          suggestions: ['Verify input data accuracy']
        })
      }

      mockOllama.generate.mockResolvedValue(mockResponse)

      const result = await ollamaService.validateCalculation(
        { formula: 'revenue - expenses', result: 1000000 },
        { revenue: 1200000, expenses: 200000 }
      )

      expect(result.isValid).toBe(true)
      expect(result.errors).toHaveLength(0)
      expect(result.warnings).toContain('Result seems unusually high')
      expect(result.suggestions).toContain('Verify input data accuracy')
    })
  })

  describe('detectAnomalies', () => {
    it('should detect financial anomalies', async () => {
      const mockResponse = {
        response: JSON.stringify([
          {
            lineItem: 'marketing_expense',
            period: '2023-Q3',
            expectedValue: 50000,
            actualValue: 85000,
            deviation: 0.7,
            severity: 'medium',
            explanation: 'Marketing spend 70% above historical average'
          }
        ])
      }

      mockOllama.generate.mockResolvedValue(mockResponse)

      const result = await ollamaService.detectAnomalies(
        { marketing_expense: 85000 },
        { marketing_expense_avg: 50000 }
      )

      expect(result).toHaveLength(1)
      expect(result[0].lineItem).toBe('marketing_expense')
      expect(result[0].deviation).toBe(0.7)
      expect(result[0].severity).toBe('medium')
    })
  })

  describe('generateInsights', () => {
    it('should generate actionable business insights', async () => {
      const mockResponse = {
        response: JSON.stringify([
          {
            type: 'insight',
            title: 'Revenue Growth Acceleration',
            description: 'Revenue growth has accelerated to 25% YoY',
            confidence: 0.9,
            impact: 'high',
            actionable: true,
            relatedItems: ['revenue', 'growth_rate']
          }
        ])
      }

      mockOllama.generate.mockResolvedValue(mockResponse)

      const result = await ollamaService.generateInsights(
        { revenue: 1000000, growth_rate: 0.25 },
        'growth_analysis'
      )

      expect(result).toHaveLength(1)
      expect(result[0].title).toBe('Revenue Growth Acceleration')
      expect(result[0].confidence).toBe(0.9)
      expect(result[0].actionable).toBe(true)
    })
  })

  describe('explainVariance', () => {
    it('should explain variance between forecast and actual', async () => {
      const mockResponse = {
        response: 'The 20% variance above forecast is primarily due to stronger than expected demand in Q3, driven by successful product launch and favorable market conditions. This positive variance indicates strong business performance and may suggest conservative forecasting. Consider revising future forecasts upward and investigating scalability to maintain this growth trajectory.'
      }

      mockOllama.generate.mockResolvedValue(mockResponse)

      const result = await ollamaService.explainVariance(
        100000, // forecast
        120000, // actual
        { period: '2023-Q3', lineItem: 'revenue' }
      )

      expect(result).toContain('20%')
      expect(result).toContain('stronger than expected demand')
      expect(result).toContain('positive variance')
    })

    it('should provide basic variance explanation when service fails', async () => {
      mockOllama.generate.mockRejectedValue(new Error('Service unavailable'))

      const result = await ollamaService.explainVariance(100000, 120000, {})

      expect(result).toContain('20000 (20.0%)')
      expect(result).toContain('Unable to generate detailed explanation')
    })
  })

  describe('service health and availability', () => {
    it('should check if service is available', async () => {
      mockOllama.list.mockResolvedValue({ models: [] })

      const result = await ollamaService.isAvailable()

      expect(result).toBe(true)
      expect(mockOllama.list).toHaveBeenCalled()
    })

    it('should return false when service is unavailable', async () => {
      mockOllama.list.mockRejectedValue(new Error('Connection failed'))

      const result = await ollamaService.isAvailable()

      expect(result).toBe(false)
    })

    it('should get available models', async () => {
      mockOllama.list.mockResolvedValue({
        models: [
          { name: 'gemma3:latest' },
          { name: 'gemma3:latest' }
        ]
      })

      const result = await ollamaService.getAvailableModels()

      expect(result).toEqual(['gemma3:latest', 'gemma3:latest'])
    })

    it('should perform health check', async () => {
      mockOllama.list.mockResolvedValue({ models: [] })

      const result = await ollamaService.healthCheck()

      expect(result.status).toBe('healthy')
      expect(result.available).toBe(true)
      expect(result.model).toBe('gemma3:latest')
    })
  })

  describe('error handling and retries', () => {
    it('should retry on failure and eventually succeed', async () => {
      mockOllama.generate
        .mockRejectedValueOnce(new Error('Temporary failure'))
        .mockRejectedValueOnce(new Error('Another failure'))
        .mockResolvedValue({
          response: JSON.stringify({
            plainEnglish: 'Success on third attempt',
            stepByStep: [],
            example: { description: '', inputs: {}, formula: '', result: 0, steps: [], explanation: '' },
            assumptions: [],
            limitations: [],
            confidence: 0.8,
            relatedConcepts: []
          })
        })

      const result = await ollamaService.explainFormula('test', {})

      expect(result.plainEnglish).toBe('Success on third attempt')
      expect(mockOllama.generate).toHaveBeenCalledTimes(3)
    })

    it('should fall back to default model after retries', async () => {
      const service = new OllamaService('primary:latest', 'fallback:latest', 2)
      const mockOllamaInstance = (service as any).ollama

      mockOllamaInstance.generate
        .mockRejectedValueOnce(new Error('Primary model failed'))
        .mockResolvedValue({
          response: JSON.stringify({
            plainEnglish: 'Fallback model response',
            stepByStep: [],
            example: { description: '', inputs: {}, formula: '', result: 0, steps: [], explanation: '' },
            assumptions: [],
            limitations: [],
            confidence: 0.7,
            relatedConcepts: []
          })
        })

      const result = await service.explainFormula('test', {})

      expect(result.plainEnglish).toBe('Fallback model response')
      expect(mockOllamaInstance.generate).toHaveBeenCalledTimes(2)
    })

    it('should handle timeout errors', async () => {
      const service = new OllamaService('test:latest', 'fallback:latest', 1, 100) // 100ms timeout
      const mockOllamaInstance = (service as any).ollama

      mockOllamaInstance.generate.mockImplementation(() => 
        new Promise(resolve => setTimeout(resolve, 200)) // Takes 200ms, exceeds timeout
      )

      const result = await service.explainFormula('test', {})

      expect(result.confidence).toBe(0.5) // Should fall back to default
    })
  })
})