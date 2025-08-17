/**
 * AI Document Generation System Test Suite
 * Simple version that tests the system when backend is available
 */

const API_BASE_URL = 'http://localhost:3001'

// Test Logger
class TestLogger {
  constructor() {
    this.logs = []
    this.startTime = Date.now()
    this.results = { total: 0, passed: 0, failed: 0 }
  }

  log(level, message, data = null) {
    const timestamp = new Date().toISOString()
    const elapsed = Date.now() - this.startTime
    
    const prefix = {
      'info': '📋',
      'success': '✅', 
      'error': '❌',
      'warn': '⚠️'
    }[level] || '📝'
    
    const logEntry = `[${elapsed}ms] ${prefix} ${message}`
    console.log(logEntry)
    
    if (data) {
      console.log('   Data:', JSON.stringify(data, null, 2))
    }
    
    this.logs.push({ timestamp, level, message, data, elapsed })
  }

  recordTest(name, passed, error = null) {
    this.results.total++
    if (passed) {
      this.results.passed++
      this.log('success', `TEST PASSED: ${name}`)
    } else {
      this.results.failed++
      this.log('error', `TEST FAILED: ${name}`, { error: error?.message })
    }
  }

  saveResults() {
    const summary = {
      ...this.results,
      totalTime: Date.now() - this.startTime,
      timestamp: new Date().toISOString()
    }

    const logContent = [
      '='.repeat(80),
      'AI DOCUMENT GENERATION SYSTEM TEST RESULTS',
      '='.repeat(80),
      `Generated: ${summary.timestamp}`,
      `Total Time: ${summary.totalTime}ms`,
      `Tests: ${summary.total} | Passed: ${summary.passed} | Failed: ${summary.failed}`,
      '',
      ...this.logs.map(log => `[${log.elapsed}ms] ${log.level}: ${log.message}`),
      '',
      'SUMMARY:',
      JSON.stringify(summary, null, 2)
    ].join('\n')

    require('fs').writeFileSync('ai-system-test-results.log', logContent)
    
    console.log('\n' + '='.repeat(60))
    console.log('📊 TEST SUMMARY')
    console.log('='.repeat(60))
    console.log(`📋 Total Tests: ${summary.total}`)
    console.log(`✅ Passed: ${summary.passed}`)
    console.log(`❌ Failed: ${summary.failed}`)
    console.log(`⏱️  Total Time: ${summary.totalTime}ms`)
    console.log(`📝 Results saved to: ai-system-test-results.log`)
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

// Test Cases
const testCases = [
  {
    name: 'SaaS Profitability Analysis',
    prompt: 'Create a profitability analysis for my SaaS startup with MRR and customer metrics'
  },
  {
    name: 'Manufacturing Break-Even',
    prompt: 'Generate a break-even analysis for manufacturing with fixed and variable costs'
  }
]

// Main Test Function
async function runTests() {
  const logger = new TestLogger()
  
  logger.log('info', '🚀 Starting AI Document Generation System Tests')
  
  try {
    // Test API Connectivity
    logger.log('info', 'Testing API connectivity...')
    try {
      const health = await apiCall('/api/health')
      logger.recordTest('API Connectivity', health.status === 'ok')
    } catch (error) {
      logger.recordTest('API Connectivity', false, error)
      logger.log('error', 'Backend not running. Please start with: npm run dev:backend')
      return logger.saveResults()
    }

    // Test Document Classification
    logger.log('info', 'Testing Document Classification...')
    for (const testCase of testCases) {
      try {
        const result = await apiCall('/api/documents/classify', 'POST', {
          prompt: testCase.prompt
        })

        const passed = result.success && result.classification && result.classification.confidence > 0.5
        logger.recordTest(`Classification: ${testCase.name}`, passed)
        
        if (passed) {
          logger.log('info', `Classification successful for ${testCase.name}`, {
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

    // Test WBS Generation
    logger.log('info', 'Testing WBS Generation...')
    try {
      const classification = await apiCall('/api/documents/classify', 'POST', {
        prompt: testCases[0].prompt
      })

      const wbsResult = await apiCall('/api/wbs/generate', 'POST', {
        documentType: classification.classification.documentType,
        industry: classification.classification.industry,
        complexity: 'intermediate',
        context: { businessType: 'General', timeframe: 'Annual' },
        preferences: { includeIndustryStandards: true, includeFormulas: true, maxLineItems: 15 }
      })

      const passed = wbsResult.success && wbsResult.result.structure && wbsResult.result.structure.categories.length > 0
      logger.recordTest('WBS Generation', passed)
      
      if (passed) {
        logger.log('success', 'WBS Generation successful', {
          structureId: wbsResult.result.structure.id,
          title: wbsResult.result.structure.title,
          categories: wbsResult.result.structure.categories.length,
          totalLineItems: wbsResult.result.structure.metadata.totalLineItems,
          confidence: wbsResult.result.confidence
        })
      }
    } catch (error) {
      logger.recordTest('WBS Generation', false, error)
    }

    // Test End-to-End Integration
    logger.log('info', 'Testing End-to-End Integration...')
    try {
      const startTime = Date.now()
      
      // Step 1: Classification
      const classification = await apiCall('/api/documents/classify', 'POST', {
        prompt: testCases[0].prompt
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

      const totalTime = Date.now() - startTime
      
      const passed = classification.success && wbsResult.success && formulaResult.success
      logger.recordTest('End-to-End Integration', passed)
      
      if (passed) {
        logger.log('success', '🎉 COMPLETE DOCUMENT GENERATED!', {
          title: wbsResult.result.structure.title,
          type: classification.classification.documentType,
          industry: classification.classification.industry,
          confidence: Math.min(classification.classification.confidence, wbsResult.result.confidence, formulaResult.result.confidence),
          categories: wbsResult.result.structure.categories.length,
          totalLineItems: wbsResult.result.structure.metadata.totalLineItems,
          formulaCount: formulaResult.result.formulaSet?.formulas?.length || 0,
          totalProcessingTime: `${totalTime}ms`,
          allStepsSuccessful: true
        })
      }
    } catch (error) {
      logger.recordTest('End-to-End Integration', false, error)
    }

  } catch (error) {
    logger.log('error', 'Critical test failure', { error: error.message })
  }

  return logger.saveResults()
}

// Run tests
runTests()
  .then(summary => {
    const exitCode = summary.failed > 0 ? 1 : 0
    console.log(`\n🏁 Tests completed with exit code: ${exitCode}`)
    process.exit(exitCode)
  })
  .catch(error => {
    console.error('❌ Test runner failed:', error)
    process.exit(1)
  })