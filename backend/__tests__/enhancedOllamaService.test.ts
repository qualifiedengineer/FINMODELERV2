import { describe, it, expect, beforeEach, vi } from 'vitest'
import { OllamaService } from '../services/OllamaService'

// Mock Ollama
vi.mock('ollama', () => ({
  Ollama: vi.fn().mockImplementation(() => ({
    generate: vi.fn().mockResolvedValue({
      response: 'Test response'
    }),
    list: vi.fn().mockResolvedValue({
      models: [{ name: 'gemma3:latest' }]
    })
  }))
}))

describe('Enhanced OllamaService', () => {
  let ollamaService: OllamaService

  beforeEach(() => {
    ollamaService = new OllamaService()
  })

  describe('Multi-turn conversation processing', () => {
    it('should process conversation with context management', async () => {
      const conversationHistory = [
        {
          id: '1',
          type: 'user' as const,
          content: 'Switch to quarterly view',
          timestamp: new Date(),
          intent: 'time_scale_change',
          confidence: 0.9
        }
      ]

      const currentData = {
        rows: [
          { name: 'Revenue', values: [1000, 1100, 1200], isCalculated: false }
        ],
        columns: ['TTM', '2024', '2025']
      }

      const config = {
        statementType: 'income-statement',
        industry: 'Technology',
        companySize: 'Medium',
        timeScale: 'Annual'
      }

      const result = await ollamaService.processConversation(
        'Change to monthly periods',
        conversationHistory,
        currentData,
        config
      )

      expect(result).toHaveProperty('message')
      expect(result).toHaveProperty('actions')
      expect(result).toHaveProperty('intent')
      expect(result).toHaveProperty('confidence')
      expect(Array.isArray(result.actions)).toBe(true)
    })
  })

  describe('Health monitoring', () => {
    it('should provide comprehensive health status', async () => {
      const healthStatus = await ollamaService.healthCheck()

      expect(healthStatus).toHaveProperty('status')
      expect(healthStatus).toHaveProperty('model')
      expect(healthStatus).toHaveProperty('available')
      expect(healthStatus).toHaveProperty('performance')
      expect(healthStatus.performance).toHaveProperty('responseTime')
      expect(healthStatus.performance).toHaveProperty('warmupTime')
      expect(healthStatus.performance).toHaveProperty('averageResponseTime')
      expect(healthStatus.performance).toHaveProperty('successRate')
    })
  })

  describe('Model warming', () => {
    it('should warm up the model successfully', async () => {
      await expect(ollamaService.warmupModel()).resolves.not.toThrow()
    })
  })

  describe('Service availability', () => {
    it('should check if service is available', async () => {
      const isAvailable = await ollamaService.isAvailable()
      expect(typeof isAvailable).toBe('boolean')
    })
  })

  describe('Enhanced response generation', () => {
    it('should generate contextual responses', async () => {
      const response = await ollamaService.generateResponse(
        'Test prompt for financial modeling'
      )
      
      expect(typeof response).toBe('string')
      expect(response.length).toBeGreaterThan(0)
    })
  })
})