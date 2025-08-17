import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { generateCellExplanation } from '../../utils/cellExplanationGenerator'
import { processChatMessage } from '../../utils/chatProcessor'
import { createMockAppConfig, mockFetch } from '../testUtils'

describe('AI Services Integration', () => {
  beforeEach(() => {
    // Reset all mocks before each test
    vi.clearAllMocks()
  })

  afterEach(() => {
    // Clean up after each test
    vi.restoreAllMocks()
  })

  describe('Cell Explanation Generation', () => {
    it('should generate explanation for single cell', async () => {
      const mockResponse = {
        explanation: 'This cell represents quarterly revenue of $2,500',
        insights: ['Revenue shows steady growth', 'Performance above industry average']
      }
      mockFetch(mockResponse)

      const selectedCell = {
        rowIndex: 0,
        colIndex: 1,
        rowData: {
          name: 'Total Revenue',
          values: [10000, 2500, 2600, 2700, 2800],
          isCalculated: false,
          isTotal: true,
          category: 'revenue',
          description: 'Total sales revenue'
        },
        columnName: 'Q1 2024',
        value: 2500
      }

      const config = createMockAppConfig()
      const result = await generateCellExplanation(selectedCell, null, config)

      expect(result.explanation).toContain('quarterly revenue')
      expect(result.insights).toHaveLength(2)
      expect(result.insights[0]).toContain('steady growth')
    })

    it('should handle range selection explanation', async () => {
      const mockResponse = {
        explanation: 'This range shows revenue trend over 3 quarters',
        insights: ['Consistent growth pattern', 'Total range value: $7,800']
      }
      mockFetch(mockResponse)

      const selectedRange = {
        startRow: 0,
        endRow: 0,
        startCol: 1,
        endCol: 3,
        cells: [
          {
            rowIndex: 0,
            colIndex: 1,
            rowData: {
              name: 'Total Revenue',
              values: [10000, 2500, 2600, 2700, 2800],
              isCalculated: false,
              isTotal: true,
              category: 'revenue',
              description: 'Total sales revenue'
            },
            columnName: 'Q1 2024',
            value: 2500
          }
        ]
      }

      const config = createMockAppConfig()
      const result = await generateCellExplanation(null, selectedRange, config)

      expect(result.explanation).toContain('range shows revenue trend')
      expect(result.insights).toContain('Consistent growth pattern')
    })

    it('should fallback gracefully when AI service fails', async () => {
      mockFetch(null, 500) // Mock server error

      const selectedCell = {
        rowIndex: 0,
        colIndex: 1,
        rowData: {
          name: 'Total Revenue',
          values: [10000, 2500, 2600, 2700, 2800],
          isCalculated: false,
          isTotal: true,
          category: 'revenue',
          description: 'Total sales revenue'
        },
        columnName: 'Q1 2024',
        value: 2500
      }

      const config = createMockAppConfig()
      const result = await generateCellExplanation(selectedCell, null, config)

      expect(result.explanation).toContain('AI service is currently unavailable')
      expect(result.insights).toHaveLength(0)
    })

    it('should include formula explanation for calculated cells', async () => {
      const mockResponse = {
        explanation: 'Gross Profit is calculated as Total Revenue minus Cost of Revenue',
        insights: ['Healthy gross margin of 35%', 'Consistent profitability']
      }
      mockFetch(mockResponse)

      const calculatedCell = {
        rowIndex: 2,
        colIndex: 1,
        rowData: {
          name: 'Gross Profit',
          values: [3500, 875, 910, 945, 980],
          isCalculated: true,
          isTotal: true,
          category: 'gross_profit',
          formula: 'Total Revenue - Cost of Revenue',
          description: 'Revenue minus Cost of Revenue'
        },
        columnName: 'Q1 2024',
        value: 875
      }

      const config = createMockAppConfig()
      const result = await generateCellExplanation(calculatedCell, null, config)

      expect(result.explanation).toContain('calculated as Total Revenue minus Cost of Revenue')
      expect(result.insights).toContain('Healthy gross margin')
    })
  })

  describe('Chat Message Processing', () => {
    it('should process time scale change requests', async () => {
      const mockResponse = {
        message: 'I\'ll switch your view to monthly periods.',
        actions: [{
          type: 'time_scale_change',
          payload: { newTimeScale: 'Monthly' }
        }]
      }
      mockFetch(mockResponse)

      const mockData = {
        columns: ['TTM', 'Q1 2024', 'Q2 2024'],
        rows: []
      }

      const config = createMockAppConfig()
      const result = await processChatMessage(
        'Switch to monthly view',
        mockData,
        config
      )

      expect(result.message).toContain('switch your view to monthly')
      expect(result.actions).toHaveLength(1)
      expect(result.actions[0].type).toBe('time_scale_change')
      expect(result.actions[0].payload.newTimeScale).toBe('Monthly')
    })

    it('should process data modification requests', async () => {
      const mockResponse = {
        message: 'I\'ve increased the revenue values by 10%.',
        actions: [{
          type: 'data_modification',
          payload: {
            modifiedRows: ['Total Revenue'],
            changes: [{ row: 0, multiplier: 1.1 }]
          }
        }]
      }
      mockFetch(mockResponse)

      const mockData = {
        columns: ['TTM', 'Q1 2024', 'Q2 2024'],
        rows: [{
          name: 'Total Revenue',
          values: [10000, 2500, 2600],
          isCalculated: false,
          isTotal: true,
          category: 'revenue',
          description: 'Total sales revenue'
        }]
      }

      const config = createMockAppConfig()
      const result = await processChatMessage(
        'Increase revenue by 10%',
        mockData,
        config
      )

      expect(result.message).toContain('increased the revenue values by 10%')
      expect(result.actions).toHaveLength(1)
      expect(result.actions[0].type).toBe('data_modification')
    })

    it('should handle projection generation requests', async () => {
      const mockResponse = {
        message: 'I\'ve generated 5-year projections based on historical trends.',
        actions: [{
          type: 'forecast_generation',
          payload: {
            projectedData: {
              columns: ['TTM', '2024', '2025', '2026', '2027', '2028'],
              rows: []
            }
          }
        }]
      }
      mockFetch(mockResponse)

      const mockData = {
        columns: ['TTM', '2022', '2023'],
        rows: []
      }

      const config = createMockAppConfig()
      const result = await processChatMessage(
        'Generate 5-year projections',
        mockData,
        config
      )

      expect(result.message).toContain('generated 5-year projections')
      expect(result.actions[0].type).toBe('forecast_generation')
    })

    it('should provide analytical responses for data questions', async () => {
      const mockResponse = {
        message: 'Your revenue growth rate is 4% quarter-over-quarter, which is strong for the technology industry.',
        actions: []
      }
      mockFetch(mockResponse)

      const mockData = {
        columns: ['TTM', 'Q1 2024', 'Q2 2024', 'Q3 2024'],
        rows: [{
          name: 'Total Revenue',
          values: [10000, 2500, 2600, 2700],
          isCalculated: false,
          isTotal: true,
          category: 'revenue',
          description: 'Total sales revenue'
        }]
      }

      const config = createMockAppConfig()
      const result = await processChatMessage(
        'What is my revenue growth rate?',
        mockData,
        config
      )

      expect(result.message).toContain('revenue growth rate is 4%')
      expect(result.actions).toHaveLength(0)
    })

    it('should handle multi-turn conversations with context', async () => {
      const mockResponse = {
        message: 'Based on our previous discussion about revenue, the 10% increase would bring Q1 revenue to $2,750.',
        actions: []
      }
      mockFetch(mockResponse)

      const mockData = {
        columns: ['TTM', 'Q1 2024'],
        rows: [{
          name: 'Total Revenue',
          values: [10000, 2500],
          isCalculated: false,
          isTotal: true,
          category: 'revenue',
          description: 'Total sales revenue'
        }]
      }

      const config = createMockAppConfig()
      const conversationHistory = [
        { role: 'user', content: 'What is my Q1 revenue?' },
        { role: 'assistant', content: 'Your Q1 revenue is $2,500.' }
      ]

      const result = await processChatMessage(
        'What if I increase it by 10%?',
        mockData,
        config,
        conversationHistory
      )

      expect(result.message).toContain('Based on our previous discussion')
      expect(result.message).toContain('$2,750')
    })

    it('should handle errors gracefully in chat processing', async () => {
      mockFetch(null, 500) // Mock server error

      const mockData = {
        columns: ['TTM'],
        rows: []
      }

      const config = createMockAppConfig()
      const result = await processChatMessage(
        'Test message',
        mockData,
        config
      )

      expect(result.message).toContain('Sorry, I encountered an error')
      expect(result.actions).toHaveLength(0)
    })
  })

  describe('Service Health and Availability', () => {
    it('should check AI service availability', async () => {
      mockFetch({ status: 'healthy', available: true })

      const response = await fetch('/api/analysis/status')
      const result = await response.json()

      expect(result.status).toBe('healthy')
      expect(result.available).toBe(true)
    })

    it('should handle service unavailability', async () => {
      mockFetch(null, 503) // Service unavailable

      try {
        const response = await fetch('/api/analysis/status')
        expect(response.status).toBe(503)
      } catch (error) {
        expect(error).toBeDefined()
      }
    })

    it('should provide fallback responses when service is down', async () => {
      // Mock service unavailable for explanation
      mockFetch(null, 503)

      const selectedCell = {
        rowIndex: 0,
        colIndex: 1,
        rowData: {
          name: 'Total Revenue',
          values: [10000, 2500],
          isCalculated: false,
          isTotal: true,
          category: 'revenue',
          description: 'Total sales revenue'
        },
        columnName: 'Q1 2024',
        value: 2500
      }

      const config = createMockAppConfig()
      const result = await generateCellExplanation(selectedCell, null, config)

      expect(result.explanation).toContain('AI service is currently unavailable')
      expect(result.explanation).toContain('Total Revenue')
      expect(result.explanation).toContain('2500')
    })
  })

  describe('Performance and Timeout Handling', () => {
    it('should handle slow AI responses with timeout', async () => {
      // Mock slow response
      mockFetch(
        new Promise(resolve => 
          setTimeout(() => resolve({
            explanation: 'Delayed response',
            insights: []
          }), 5000) // 5 second delay
        )
      )

      const selectedCell = {
        rowIndex: 0,
        colIndex: 1,
        rowData: {
          name: 'Total Revenue',
          values: [10000, 2500],
          isCalculated: false,
          isTotal: true,
          category: 'revenue',
          description: 'Total sales revenue'
        },
        columnName: 'Q1 2024',
        value: 2500
      }

      const config = createMockAppConfig()
      
      // Should timeout and provide fallback
      const result = await generateCellExplanation(selectedCell, null, config)
      
      expect(result.explanation).toContain('AI service is currently unavailable')
    }, 10000) // 10 second test timeout

    it('should batch multiple requests efficiently', async () => {
      const mockResponses = [
        { explanation: 'Response 1', insights: [] },
        { explanation: 'Response 2', insights: [] },
        { explanation: 'Response 3', insights: [] }
      ]

      let callCount = 0
      global.fetch = vi.fn().mockImplementation(() => {
        const response = mockResponses[callCount++]
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve(response)
        })
      })

      const cells = [
        {
          rowIndex: 0,
          colIndex: 1,
          rowData: {
            name: 'Revenue',
            values: [2500],
            isCalculated: false,
            isTotal: true,
            category: 'revenue',
            description: 'Revenue'
          },
          columnName: 'Q1',
          value: 2500
        },
        {
          rowIndex: 1,
          colIndex: 1,
          rowData: {
            name: 'Expenses',
            values: [1500],
            isCalculated: false,
            isTotal: true,
            category: 'expenses',
            description: 'Expenses'
          },
          columnName: 'Q1',
          value: 1500
        },
        {
          rowIndex: 2,
          colIndex: 1,
          rowData: {
            name: 'Profit',
            values: [1000],
            isCalculated: true,
            isTotal: true,
            category: 'profit',
            formula: 'Revenue - Expenses',
            description: 'Profit'
          },
          columnName: 'Q1',
          value: 1000
        }
      ]

      const config = createMockAppConfig()
      
      // Process multiple explanations
      const results = await Promise.all(
        cells.map(cell => generateCellExplanation(cell, null, config))
      )

      expect(results).toHaveLength(3)
      expect(results[0].explanation).toBe('Response 1')
      expect(results[1].explanation).toBe('Response 2')
      expect(results[2].explanation).toBe('Response 3')
      expect(callCount).toBe(3)
    })
  })
})