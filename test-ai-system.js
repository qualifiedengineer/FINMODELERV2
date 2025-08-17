#!/usr/bin/env node

/**
 * AI Document Generation System Test Suite
 * Comprehensive tests with detailed logging
 */

import fs from 'fs'
import path from 'path'

// Configuration
const API_BASE_URL = 'http://localhost:3001'
const LOG_FILE = 'ai-system-test-results.log'

// Test Logger Class
class TestLogger {
  constructor() {
    this.logs = []
    this.startTime = Date.now()
    this.testResults = {
      total: 0,
      passed: 0,
      failed: 0,
      errors: []
    }
  }

  log(level, message, data = null) {
    const timestamp = new Date().toISOString()
    const elapsed = Date.now() - this.startTime
    
    const logEntry = {
      timestamp,
      level,
      message,
      data,
      elapsed: `${elapsed}ms`
    }
    
    this.logs.push(logEntry)
    
    const prefix = {
      'info': '📋',
      'success': '✅',
      'error': '❌',
      'warn': '⚠️',
      'test': '🧪'
    }[level] || '📝'
    
    console.log(`${prefix} [${elapsed}ms] ${message}`)
    
    if (data && typeof data === 'object') {
      console.log('   Data:', JSON.stringify(data, null, 2))
    }
  }

  info(message, data) { this.log('info', message, data) }
  success(message, data) { this.log('success', message, data) }
  error(message, data) { this.log('error', message, data) }
  warn(message, data) { this.log('warn', message, data) }
  test(message, data) { this.log('test', message, data) }

  recordTest(name, passed, error = null) {
    this.testResults.total++
    if (passed) {
      this.testResults.passed++
      this.success(`TEST PASSED: ${name}`)
    } else {
      this.testResults.failed++
      this.testResults.errors.push({ name, error: error?.message || 'Unknown error' })
      this.error(`TEST FAILED: ${name}`, { error: error?.message })
    }
  }

  saveResults() {
    const summary = {
      testSummary: this.testResults,
      totalTime: Date.now() - this.startTime,
      timestamp: new Date().toISOString()
    }

    const logContent = [
      '='.repeat(80),
      'AI DOCUMENT GENERATION SYSTEM TEST RESULTS',
      '='.repeat(80),
      `Generated: ${summary.timestamp}`,
      `Total Time: ${summary.totalTime}ms`,
      `Tests: ${summary.testSummary.total} | Passed: ${summary.testSummary.passed} | Failed: ${summary.testSummary.failed}`,
      '',
      'DETAILED LOG:',
      '='.repeat(40),
      ...this.logs.map(log => {
        const dataStr = log.data ? `\n   Data: ${JSON.stringify(log.data, null, 2)}` : ''
        return `[${log.elapsed}] ${log.level.toUpperCase()}: ${log.message}${dataStr}`
      }),
      '',
      'TEST SUMMARY:',
      '='.repeat(40),
      JSON.stringify(summary, null, 2),
      '='.repeat(80)
    ].join('\n')

    fs.writeFileSync(LOG_FILE, logContent)
    
    console.log('\n' + '='.repeat(60))
    console.log('📊 TEST SUMMARY')
    console.log('='.repeat(60))
    console.log(`📋 Total Tests: ${summary.testSummary.total}`)
    console.log(`✅ Passed: ${summary.testSummary.passed}`)
    console.log(`❌ Failed: ${summary.testSummary.failed}`)
    console.log(`⏱️  Total Time: ${summary.totalTime}ms`)
    console.log(`📝 Results saved to: ${LOG_FILE}`)
    console.log('='.repeat(60))

    return summary
  }
}

// API Helper
async function apiCall(endpoint, method = 'GET', body = null) {
  const url = `${API_BASE_URL}${endpoint}`
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' }
  }

  if (body) {
    options.body = JSON.stringify(body)
  }

  const response = await fetch(url, options)
  const data = await response.json()
  
  if (!response.ok) {
    throw new Error(`API ${response.status}: ${data.error || 'Unknown error'}`)
  }

  return data
}

// Test Data
const testCases = [
  {
    name: 'SaaS Profitability Analysis',
    prompt: 'Create a profitability analysis for my SaaS startup with MRR and customer metrics',
    expectedType: 'profitability-analysis',
    expectedIndustry: 'saas'
  },
  {
    name: 'Manufacturing Break-Even',
    prompt: 'Generate a break-even analysis for manufacturing with fixed and variable costs',
    expectedType: 'break-even-analysis',
    expectedIndustry: 'manufacturing'
  },
  {
    name: 'Healthcare Cash Flow',
    prompt: 'Create a cash flow forecast for a medical clinic with patient projections',
    expectedType: 'cash-flow-forecast',
    expectedIndustry: 'healthcare'
  }
]

// Main Test Runner
async function runTests() {
  const logger = new TestLogger()
  
  logger.info('🚀 Starting AI Document Generation System Tests')
  logger.info('Configuration', {
    apiBaseUrl: API_BASE_URL,
    logFile: LOG_FILE,
    testCases: testCases.length
  })

  try {
    // Test 1: API Connectivity
    logger.test('Testing API connectivity...')
    try {
      const health = await apiCall('/api/health')
      logger.recordTest('API Connectivity', health.status === 'ok', null)
    } catch (error) {
      logger.recordTest('API Connectivity', false, error)
      throw new Error('Cannot proceed without API connectivity')
    }

    // Test 2: Document Classification
    logger.test('Testing Document Classification...')
    for (const testCase of testCases) {
      try {
        const result = await apiCall('/api/documents/classify', 'POST', {
          prompt: testCase.prompt
        })

        const passed = result.success && 
                      result.classification && 
                      result.classification.confidence > 0.5

        logger.recordTest(`Classification: ${testCase.name}`, passed)
        
        if (passed) {
          logger.info(`Classification Result for ${testCase.name}`, {
            documentType: result.classification.documentType,
            industry: result.classification.industry,
            confidence: result.classification.confidence,
            title: result.classification.title
          })
        }
      } catch (error) {
        logger.recordTest(`Classification: ${testCase.name}`, false, error)
      }
    }

    // Test 3: WBS Generation
    logger.test('Testing WBS Generation...')
    for (const testCase of testCases) {
      try {
        // First classify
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
            maxLineItems: 15,
            currency: 'USD'
          }
        })

        const passed = wbsResult.success && 
                      wbsResult.result.structure && 
                      wbsResult.result.structure.categories.length > 0

        logger.recordTest(`WBS Generation: ${testCase.name}`, passed)
        
        if (passed) {
          logger.info(`WBS Result for ${testCase.name}`, {
            structureId: wbsResult.result.structure.id,
            title: wbsResult.result.structure.title,
            categories: wbsResult.result.structure.categories.length,
            totalLineItems: wbsResult.result.structure.metadata.totalLineItems,
            confidence: wbsResult.result.confidence
          })
        }
      } catch (error) {
        logger.recordTest(`WBS Generation: ${testCase.name}`, false, error)
      }
    }

    // Test 4: Formula Generation
    logger.test('Testing Formula Generation...')
    try {
      // Get a sample WBS structure
      const classification = await apiCall('/api/documents/classify', 'POST', {
        prompt: testCases[0].prompt
      })

      const wbsResult = await apiCall('/api/wbs/generate', 'POST', {
        documentType: classification.classification.documentType,
        industry: classification.classification.industry,
        complexity: 'intermediate',
        context: { businessType: 'General' },
        preferences: { includeFormulas: true }
      })

      // Test formula generation
      const formulaResult = await apiCall('/api/formulas/generate', 'POST', {
        wbsStructure: wbsResult.result.structure,
        industry: classification.classification.industry,
        documentType: classification.classification.documentType,
        complexity: 'intermediate'
      })

      const passed = formulaResult.success && formulaResult.result

      logger.recordTest('Formula Generation', passed)
      
      if (passed) {
        logger.info('Formula Generation Result', {
          formulaCount: formulaResult.result.formulaSet?.formulas?.length || 0,
          confidence: formulaResult.result.confidence,
          processingTime: formulaResult.result.processingTime
        })
      }
    } catch (error) {
      logger.recordTest('Formula Generation', false, error)
    }

    // Test 5: Grid Generation
    logger.test('Testing Grid Generation...')
    try {
      // Get sample data
      const classification = await apiCall('/api/documents/classify', 'POST', {
        prompt: testCases[0].prompt
      })

      const wbsResult = await apiCall('/api/wbs/generate', 'POST', {
        documentType: classification.classification.documentType,
        industry: classification.classification.industry,
        complexity: 'basic',
        context: { businessType: 'General' },
        preferences: { includeFormulas: true, maxLineItems: 10 }
      })

      const formulaResult = await apiCall('/api/formulas/generate', 'POST', {
        wbsStructure: wbsResult.result.structure,
        industry: classification.classification.industry,
        documentType: classification.classification.documentType
      })

      // Test grid generation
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

      const passed = gridResult.success && gridResult.data

      logger.recordTest('Grid Generation', passed)
      
      if (passed) {
        logger.info('Grid Generation Result', {
          gridId: gridResult.data.id,
          columns: gridResult.data.columns?.length || 0,
          rows: gridResult.data.rows?.length || 0
        })
      }
    } catch (error) {
      logger.recordTest('Grid Generation', false, error)
    }

    // Test 6: End-to-End Integration
    logger.test('Testing End-to-End Integration...')
    const integrationTestCase = testCases[0] // Use first test case
    
    try {
      const startTime = Date.now()
      
      // Step 1: Classification
      const classification = await apiCall('/api/documents/classify', 'POST', {
        prompt: integrationTestCase.prompt
      })

      // Step 2: WBS Generation
      const wbsResult = await apiCall('/api/wbs/generate', 'POST', {
        documentType: classification.classification.documentType,
        industry: classification.classification.industry,
        complexity: 'intermediate',
        context: { businessType: 'General', timeframe: 'Annual' },
        preferences: { includeIndustryStandards: true, includeFormulas: true, maxLineItems: 12 }
      })

      // Step 3: Formula Generation
      const formulaResult = await apiCall('/api/formulas/generate', 'POST', {
        wbsStructure: wbsResult.result.structure,
        industry: classification.classification.industry,
        documentType: classification.classification.documentType,
        complexity: 'intermediate'
      })

      // Step 4: Grid Generation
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
      
      const passed = classification.success && 
                    wbsResult.success && 
                    formulaResult.success && 
                    gridResult.success

      logger.recordTest('End-to-End Integration', passed)
      
      if (passed) {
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
          processingTime: totalTime
        }

        logger.success('🎉 COMPLETE DOCUMENT GENERATED!', {
          documentId: document.id,
          title: document.title,
          type: document.type,
          industry: document.industry,
          confidence: document.confidence,
          categories: wbsResult.result.structure.categories.length,
          totalLineItems: wbsResult.result.structure.metadata.totalLineItems,
          formulaCount: formulaResult.result.formulaSet?.formulas?.length || 0,
          gridRows: gridResult.data.rows?.length || 0,
          gridColumns: gridResult.data.columns?.length || 0,
          totalProcessingTime: `${totalTime}ms`,
          allStepsSuccessful: true
        })
      }
    } catch (error) {
      logger.recordTest('End-to-End Integration', false, error)
    }

    // Test 7: Performance Benchmark
    logger.test('Testing Performance...')
    try {
      const startTime = Date.now()
      
      const classification = await apiCall('/api/documents/classify', 'POST', {
        prompt: 'Create a simple profitability analysis'
      })

      const wbsResult = await apiCall('/api/wbs/generate', 'POST', {
        documentType: classification.classification.documentType,
        industry: classification.classification.industry,
        complexity: 'basic',
        context: { businessType: 'General' },
        preferences: { includeFormulas: true, maxLineItems: 8 }
      })

      const totalTime = Date.now() - startTime
      const passed = totalTime < 30000 // Should complete within 30 seconds

      logger.recordTest('Performance Benchmark', passed)
      
      logger.info('Performance Results', {
        totalTime: `${totalTime}ms`,
        benchmark: 'Under 30 seconds',
        passed: passed
      })
    } catch (error) {
      logger.recordTest('Performance Benchmark', false, error)
    }

  } catch (error) {
    logger.error('Critical test failure', { error: error.message })
  }

  // Save results and return summary
  const summary = logger.saveResults()
  return summary
}

// Run the tests
if (import.meta.url === `file://${process.argv[1]}`) {
  runTests()
    .then(summary => {
      const exitCode = summary.testSummary.failed > 0 ? 1 : 0
      console.log(`\n🏁 Tests completed with exit code: ${exitCode}`)
      process.exit(exitCode)
    })
    .catch(error => {
      console.error('❌ Test runner failed:', error)
      process.exit(1)
    })
}

export { runTests }