import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import fs from 'fs'
import path from 'path'

// Test configuration
const API_BASE_URL = 'http://localhost:3001'
const LOG_FILE = 'test-results.log'

// Test utilities
class TestLogger {
  constructor() {
    this.logs = []
    this.startTime = Date.now()
  }

  log(level, message, data = null) {
    const timestamp = new Date().toISOString()
    const logEntry = {
      timestamp,
      level,
      message,
      data,
      elapsed: Date.now() - this.startTime
    }
    
    this.logs.push(logEntry)
    console.log(`[${timestamp}] ${level.toUpperCase()}: ${message}`)
    
    if (data) {
      console.log('Data:', JSON.stringify(data, null, 2))
    }
  }

  info(message, data) { this.log('info', message, data) }
  success(message, data) { this.log('success', message, data) }
  error(message, data) { this.log('error', message, data) }
  warn(message, data) { this.log('warn', message, data) }

  saveToFile() {
    const logContent = this.logs.map(log => {
      const dataStr = log.data ? `\nData: ${JSON.stringify(log.data, null, 2)}` : ''
      return `[${log.timestamp}] ${log.level.toUpperCase()}: ${log.message}${dataStr}\n`
    }).join('\n')

    fs.writeFileSync(LOG_FILE, logContent)
    console.log(`\n📝 Test results saved to ${LOG_FILE}`)
  }
}

const logger = new TestLogger()

// Test data
const testPrompts = [
  {
    name: 'SaaS Profitability Analysis',
    prompt: 'Create a profitability analysis for my SaaS startup with MRR and churn metrics',
    expectedType: 'profitability-analysis',
    expectedIndustry: 'saas'
  },
  {
    name: 'Manufacturing Break-Even',
    prompt: 'I need a break-even analysis for my manufacturing business with fixed and variable costs',
    expectedType: 'break-even-analysis',
    expectedIndustry: 'manufacturing'
  },
  {
    name: 'Healthcare Cash Flow',
    prompt: 'Generate a cash flow forecast for my medical clinic with patient volume projections',
    expectedType: 'cash-flow-forecast',
    expectedIndustry: 'healthcare'
  },
  {
    name: 'Tech ROI Analysis',
    prompt: 'Create an ROI analysis for our software development project with NPV calculations',
    expectedType: 'roi-analysis',
    expectedIndustry: 'technology'
  }
]

// API helper functions
async function apiCall(endpoint, method = 'GET', body = null) {
  const url = `${API_BASE_URL}${endpoint}`
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json'
    }
  }

  if (body) {
    options.body = JSON.stringify(body)
  }

  logger.info(`API Call: ${method} ${endpoint}`)
  
  try {
    const response = await fetch(url, options)
    const data = await response.json()
    
    if (!response.ok) {
      logger.error(`API Error: ${response.status}`, { url, status: response.status, data })
      throw new Error(`API call failed: ${response.status} - ${data.error || 'Unknown error'}`)
    }

    logger.success(`API Success: ${method} ${endpoint}`, { status: response.status })
    return data
  } catch (error) {
    logger.error(`API Exception: ${method} ${endpoint}`, { error: error.message })
    throw error
  }
}

// Test suites
describe('AI Document Generation System Tests', () => {
  beforeAll(async () => {
    logger.info('🚀 Starting AI Document Generation Tests')
    logger.info('Test Configuration', {
      apiBaseUrl: API_BASE_URL,
      logFile: LOG_FILE,
      testPrompts: testPrompts.length
    })

    // Test API connectivity
    try {
      await apiCall('/api/health')
      logger.success('✅ API connectivity confirmed')
    } catch (error) {
      logger.error('❌ API connectivity failed', { error: error.message })
      throw new Error('Cannot connect to API. Make sure the backend is running on port 3001.')
    }
  })

  afterAll(() => {
    logger.info('🏁 All tests completed')
    logger.saveToFile()
  })

  describe('1. Document Classification Tests', () => {
    testPrompts.forEach((testCase) => {
      it(`should classify "${testCase.name}" correctly`, async () => {
        logger.info(`Testing classification: ${testCase.name}`)
        
        const result = await apiCall('/api/documents/classify', 'POST', {
          prompt: testCase.prompt
        })

        expect(result.success).toBe(true)
        expect(result.classification).toBeDefined()
        expect(result.classification.documentType).toBe(testCase.expectedType)
        expect(result.classification.confidence).toBeGreaterThan(0.5)

        logger.success(`✅ Classification successful for ${testCase.name}`, {
          documentType: result.classification.documentType,
          industry: result.classification.industry,
          confidence: result.classification.confidence,
          title: result.classification.title
        })
      })
    })

    it('should handle invalid prompts gracefully', async () => {
      logger.info('Testing invalid prompt handling')
      
      try {
        const result = await apiCall('/api/documents/classify', 'POST', {
          prompt: ''
        })
        
        expect(result.success).toBe(false)
        logger.success('✅ Invalid prompt handled correctly')
      } catch (error) {
        expect(error.message).toContain('400')
        logger.success('✅ Invalid prompt rejected with 400 error')
      }
    })
  })

  describe('2. WBS Generation Tests', () => {
    testPrompts.forEach((testCase) => {
      it(`should generate WBS for "${testCase.name}"`, async () => {
        logger.info(`Testing WBS generation: ${testCase.name}`)
        
        // First classify the document
        const classification = await apiCall('/api/documents/classify', 'POST', {
          prompt: testCase.prompt
        })

        // Then generate WBS
        const wbsResult = await apiCall('/api/wbs/generate', 'POST', {
          documentType: classification.classification.documentType,
          industry: classification.classification.industry,
          complexity: 'intermediate',
          context: {
            businessType: 'General',
            timeframe: 'Annual'
          },
          preferences: {
            includeIndustryStandards: true,
            includeFormulas: true,
            maxLineItems: 20,
            currency: 'USD'
          }
        })

        expect(wbsResult.success).toBe(true)
        expect(wbsResult.result.structure).toBeDefined()
        expect(wbsResult.result.structure.categories).toBeDefined()
        expect(wbsResult.result.structure.categories.length).toBeGreaterThan(0)
        expect(wbsResult.result.confidence).toBeGreaterThan(0.5)

        logger.success(`✅ WBS generation successful for ${testCase.name}`, {
          structureId: wbsResult.result.structure.id,
          title: wbsResult.result.structure.title,
          categories: wbsResult.result.structure.categories.length,
          totalLineItems: wbsResult.result.structure.metadata.totalLineItems,
          confidence: wbsResult.result.confidence
        })
      })
    })

    it('should validate WBS structure requirements', async () => {
      logger.info('Testing WBS validation requirements')
      
      try {
        await apiCall('/api/wbs/generate', 'POST', {
          // Missing required fields
        })
      } catch (error) {
        expect(error.message).toContain('400')
        logger.success('✅ WBS validation correctly rejects incomplete requests')
      }
    })
  })

  describe('3. Formula Generation Tests', () => {
    it('should generate formulas for a WBS structure', async () => {
      logger.info('Testing formula generation')
      
      // First get a WBS structure
      const classification = await apiCall('/api/documents/classify', 'POST', {
        prompt: testPrompts[0].prompt
      })

      const wbsResult = await apiCall('/api/wbs/generate', 'POST', {
        documentType: classification.classification.documentType,
        industry: classification.classification.industry,
        complexity: 'intermediate',
        context: { businessType: 'General' },
        preferences: { includeFormulas: true }
      })

      // Generate formulas
      const formulaResult = await apiCall('/api/formulas/generate', 'POST', {
        wbsStructure: wbsResult.result.structure,
        industry: classification.classification.industry,
        documentType: classification.classification.documentType,
        complexity: 'intermediate'
      })

      expect(formulaResult.success).toBe(true)
      expect(formulaResult.result).toBeDefined()
      expect(formulaResult.result.formulaSet).toBeDefined()

      logger.success('✅ Formula generation successful', {
        formulaCount: formulaResult.result.formulaSet.formulas?.length || 0,
        confidence: formulaResult.result.confidence,
        processingTime: formulaResult.result.processingTime
      })
    })
  })

  describe('4. Grid Generation Tests', () => {
    it('should generate financial grid', async () => {
      logger.info('Testing grid generation')
      
      // Get classification and WBS
      const classification = await apiCall('/api/documents/classify', 'POST', {
        prompt: testPrompts[0].prompt
      })

      const wbsResult = await apiCall('/api/wbs/generate', 'POST', {
        documentType: classification.classification.documentType,
        industry: classification.classification.industry,
        complexity: 'intermediate',
        context: { businessType: 'General' },
        preferences: { includeFormulas: true }
      })

      // Generate formulas
      const formulaResult = await apiCall('/api/formulas/generate', 'POST', {
        wbsStructure: wbsResult.result.structure,
        industry: classification.classification.industry,
        documentType: classification.classification.documentType
      })

      // Generate grid
      const gridResult = await apiCall('/api/grid/generate', 'POST', {
        structure: wbsResult.result.structure,
        formulas: formulaResult.result.formulaSet,
        options: {
          timeConfiguration: {
            scale: 'annual',
            periods: 5,
            labels: ['TTM', '2024', '2025', '2026', '2027']
          },
          includeHistorical: true,
          generateSampleData: true,
          currency: 'USD'
        }
      })

      expect(gridResult.success).toBe(true)
      expect(gridResult.data).toBeDefined()

      logger.success('✅ Grid generation successful', {
        gridId: gridResult.data.id,
        columns: gridResult.data.columns?.length || 0,
        rows: gridResult.data.rows?.length || 0
      })
    })
  })

  describe('5. End-to-End Integration Tests', () => {
    testPrompts.forEach((testCase) => {
      it(`should complete full document generation for "${testCase.name}"`, async () => {
        logger.info(`🔄 Full integration test: ${testCase.name}`)
        const startTime = Date.now()

        try {
          // Step 1: Classification
          logger.info('Step 1: Document Classification')
          const classification = await apiCall('/api/documents/classify', 'POST', {
            prompt: testCase.prompt
          })

          // Step 2: WBS Generation
          logger.info('Step 2: WBS Structure Generation')
          const wbsResult = await apiCall('/api/wbs/generate', 'POST', {
            documentType: classification.classification.documentType,
            industry: classification.classification.industry,
            complexity: 'intermediate',
            context: {
              businessType: 'General',
              timeframe: 'Annual'
            },
            preferences: {
              includeIndustryStandards: true,
              includeFormulas: true,
              maxLineItems: 15,
              currency: 'USD'
            }
          })

          // Step 3: Formula Generation
          logger.info('Step 3: Formula Generation')
          const formulaResult = await apiCall('/api/formulas/generate', 'POST', {
            wbsStructure: wbsResult.result.structure,
            industry: classification.classification.industry,
            documentType: classification.classification.documentType,
            complexity: 'intermediate'
          })

          // Step 4: Grid Generation
          logger.info('Step 4: Grid Generation')
          const gridResult = await apiCall('/api/grid/generate', 'POST', {
            structure: wbsResult.result.structure,
            formulas: formulaResult.result.formulaSet,
            options: {
              timeConfiguration: {
                scale: 'annual',
                periods: 5,
                labels: ['TTM', '2024', '2025', '2026', '2027']
              },
              includeHistorical: true,
              generateSampleData: true,
              currency: 'USD'
            }
          })

          const totalTime = Date.now() - startTime

          // Validate complete document
          expect(classification.success).toBe(true)
          expect(wbsResult.success).toBe(true)
          expect(formulaResult.success).toBe(true)
          expect(gridResult.success).toBe(true)

          const document = {
            id: `doc_${Date.now()}`,
            title: wbsResult.result.structure.title,
            type: classification.classification.documentType,
            industry: classification.classification.industry,
            confidence: Math.min(
              classification.classification.confidence,
              wbsResult.result.confidence,
              formulaResult.result.confidence
            ),
            structure: wbsResult.result.structure,
            formulas: formulaResult.result.formulaSet,
            grid: gridResult.data,
            processingTime: totalTime
          }

          logger.success(`🎉 COMPLETE DOCUMENT GENERATED: ${testCase.name}`, {
            documentId: document.id,
            title: document.title,
            type: document.type,
            industry: document.industry,
            confidence: document.confidence,
            categories: document.structure.categories.length,
            totalLineItems: document.structure.metadata.totalLineItems,
            formulaCount: document.formulas.formulas?.length || 0,
            gridRows: document.grid.rows?.length || 0,
            gridColumns: document.grid.columns?.length || 0,
            totalProcessingTime: `${totalTime}ms`,
            steps: {
              classification: '✅',
              wbsGeneration: '✅',
              formulaGeneration: '✅',
              gridGeneration: '✅'
            }
          })

        } catch (error) {
          logger.error(`❌ Integration test failed for ${testCase.name}`, {
            error: error.message,
            stack: error.stack
          })
          throw error
        }
      })
    })
  })

  describe('6. Performance Tests', () => {
    it('should complete document generation within reasonable time', async () => {
      logger.info('Testing performance benchmarks')
      const startTime = Date.now()

      const classification = await apiCall('/api/documents/classify', 'POST', {
        prompt: 'Create a simple profitability analysis'
      })

      const wbsResult = await apiCall('/api/wbs/generate', 'POST', {
        documentType: classification.classification.documentType,
        industry: classification.classification.industry,
        complexity: 'basic',
        context: { businessType: 'General' },
        preferences: { includeFormulas: true, maxLineItems: 10 }
      })

      const totalTime = Date.now() - startTime

      expect(totalTime).toBeLessThan(30000) // Should complete within 30 seconds
      
      logger.success('✅ Performance test passed', {
        totalTime: `${totalTime}ms`,
        benchmark: 'Under 30 seconds',
        passed: totalTime < 30000
      })
    })
  })

  describe('7. Error Handling Tests', () => {
    it('should handle API failures gracefully', async () => {
      logger.info('Testing error handling')

      // Test invalid endpoint
      try {
        await apiCall('/api/invalid-endpoint')
      } catch (error) {
        expect(error.message).toContain('404')
        logger.success('✅ 404 errors handled correctly')
      }

      // Test malformed requests
      try {
        await apiCall('/api/wbs/generate', 'POST', { invalid: 'data' })
      } catch (error) {
        expect(error.message).toContain('400')
        logger.success('✅ Malformed requests rejected correctly')
      }
    })
  })
})

describe('8. System Health Tests', () => {
  it('should verify all services are healthy', async () => {
    logger.info('Testing system health')

    const health = await apiCall('/api/health')
    
    expect(health.status).toBe('ok')
    logger.success('✅ System health check passed', health)
  })

  it('should verify Ollama integration', async () => {
    logger.info('Testing Ollama integration')

    try {
      const ollamaHealth = await apiCall('/api/ollama/health')
      
      expect(ollamaHealth.status).toBeDefined()
      logger.success('✅ Ollama integration healthy', {
        status: ollamaHealth.status,
        available: ollamaHealth.available
      })
    } catch (error) {
      logger.warn('⚠️ Ollama health check failed (may be expected)', {
        error: error.message
      })
    }
  })
})