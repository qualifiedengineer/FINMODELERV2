/**
 * LLM Call Tracking Test Suite
 * Tracks all AI/LLM interactions and logs detailed requests/responses
 */

const fs = require('fs')
const API_BASE_URL = 'http://localhost:3001'

class LLMTracker {
  constructor() {
    this.calls = []
    this.startTime = Date.now()
    this.callId = 0
  }

  trackCall(endpoint, request, response, error = null, processingTime = 0) {
    this.callId++
    const call = {
      id: this.callId,
      timestamp: new Date().toISOString(),
      elapsed: Date.now() - this.startTime,
      endpoint,
      request: this.sanitizeData(request),
      response: this.sanitizeData(response),
      error: error ? error.message : null,
      processingTime,
      success: !error
    }
    
    this.calls.push(call)
    
    console.log(`\n🔍 LLM CALL #${call.id} - ${endpoint}`)
    console.log(`⏱️  Time: ${call.elapsed}ms | Processing: ${processingTime}ms`)
    console.log(`📤 REQUEST:`)
    console.log(JSON.stringify(call.request, null, 2))
    
    if (error) {
      console.log(`❌ ERROR: ${error.message}`)
    } else {
      console.log(`📥 RESPONSE:`)
      console.log(JSON.stringify(call.response, null, 2))
    }
    
    console.log('─'.repeat(80))
  }

  sanitizeData(data) {
    if (!data) return null
    
    // Convert to JSON string and back to handle circular references
    try {
      return JSON.parse(JSON.stringify(data))
    } catch (error) {
      return { error: 'Could not serialize data', type: typeof data }
    }
  }

  saveDetailedLog() {
    const summary = {
      totalCalls: this.calls.length,
      successfulCalls: this.calls.filter(c => c.success).length,
      failedCalls: this.calls.filter(c => !c.success).length,
      totalTime: Date.now() - this.startTime,
      averageProcessingTime: this.calls.reduce((sum, c) => sum + c.processingTime, 0) / this.calls.length || 0
    }

    const logContent = [
      '='.repeat(100),
      'LLM CALL TRACKING - DETAILED LOG',
      '='.repeat(100),
      `Generated: ${new Date().toISOString()}`,
      `Total Execution Time: ${summary.totalTime}ms`,
      `Total LLM Calls: ${summary.totalCalls}`,
      `Successful Calls: ${summary.successfulCalls}`,
      `Failed Calls: ${summary.failedCalls}`,
      `Average Processing Time: ${Math.round(summary.averageProcessingTime)}ms`,
      '',
      'DETAILED CALL LOG:',
      '='.repeat(50),
      ...this.calls.map(call => [
        `\nCALL #${call.id} - ${call.endpoint}`,
        `Timestamp: ${call.timestamp}`,
        `Elapsed: ${call.elapsed}ms | Processing: ${call.processingTime}ms`,
        `Success: ${call.success}`,
        '',
        'REQUEST:',
        JSON.stringify(call.request, null, 2),
        '',
        call.error ? `ERROR: ${call.error}` : 'RESPONSE:',
        call.error ? '' : JSON.stringify(call.response, null, 2),
        '',
        '─'.repeat(80)
      ].join('\n')),
      '',
      'SUMMARY ANALYSIS:',
      '='.repeat(50),
      JSON.stringify(summary, null, 2),
      '',
      'LLM RESPONSE PATTERNS:',
      '='.repeat(50),
      ...this.analyzeLLMPatterns(),
      '='.repeat(100)
    ].join('\n')

    const filename = `llm-tracking-${Date.now()}.log`
    fs.writeFileSync(filename, logContent)
    
    console.log(`\n📊 LLM TRACKING SUMMARY`)
    console.log('='.repeat(50))
    console.log(`📞 Total LLM Calls: ${summary.totalCalls}`)
    console.log(`✅ Successful: ${summary.successfulCalls}`)
    console.log(`❌ Failed: ${summary.failedCalls}`)
    console.log(`⏱️  Average Processing: ${Math.round(summary.averageProcessingTime)}ms`)
    console.log(`📝 Detailed log saved to: ${filename}`)
    console.log('='.repeat(50))

    return { summary, filename }
  }

  analyzeLLMPatterns() {
    const patterns = []
    
    // Analyze successful responses
    const successfulCalls = this.calls.filter(c => c.success)
    if (successfulCalls.length > 0) {
      patterns.push('SUCCESSFUL LLM RESPONSES:')
      successfulCalls.forEach(call => {
        if (call.response && call.response.classification) {
          patterns.push(`- Classification: ${call.response.classification.documentType} (${call.response.classification.confidence})`)
        }
        if (call.response && call.response.result && call.response.result.structure) {
          patterns.push(`- WBS Structure: "${call.response.result.structure.title}" (${call.response.result.structure.categories?.length} categories)`)
        }
      })
    }

    // Analyze errors
    const failedCalls = this.calls.filter(c => !c.success)
    if (failedCalls.length > 0) {
      patterns.push('\nFAILED LLM CALLS:')
      failedCalls.forEach(call => {
        patterns.push(`- ${call.endpoint}: ${call.error}`)
      })
    }

    return patterns
  }
}

// Enhanced API helper with LLM tracking
async function trackedApiCall(tracker, endpoint, method = 'GET', body = null) {
  const url = `${API_BASE_URL}${endpoint}`
  const startTime = Date.now()
  
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' }
  }

  if (body) {
    options.body = JSON.stringify(body)
  }

  try {
    const response = await fetch(url, options)
    const data = await response.json()
    const processingTime = Date.now() - startTime
    
    if (!response.ok) {
      const error = new Error(`API ${response.status}: ${data.error || 'Unknown error'}`)
      tracker.trackCall(endpoint, body, data, error, processingTime)
      throw error
    }

    tracker.trackCall(endpoint, body, data, null, processingTime)
    return data
  } catch (error) {
    const processingTime = Date.now() - startTime
    tracker.trackCall(endpoint, body, null, error, processingTime)
    throw error
  }
}

// Test cases with detailed prompts
const detailedTestCases = [
  {
    name: 'SaaS Startup Profitability',
    prompt: 'Create a comprehensive profitability analysis for my SaaS startup. Include MRR, ARR, customer acquisition costs, churn rates, and lifetime value calculations. Focus on monthly recurring revenue growth and unit economics.',
    expectedAI: 'Should generate SaaS-specific metrics and industry terminology'
  },
  {
    name: 'Manufacturing Break-Even',
    prompt: 'I need a detailed break-even analysis for my manufacturing business. Include fixed costs like rent and equipment, variable costs per unit, contribution margins, and break-even point calculations for different production volumes.',
    expectedAI: 'Should generate manufacturing-specific cost structures'
  },
  {
    name: 'Restaurant Cash Flow',
    prompt: 'Generate a cash flow forecast for my restaurant business. Include seasonal variations, food costs, labor costs, rent, utilities, and customer traffic patterns. Show monthly projections for the next 12 months.',
    expectedAI: 'Should generate restaurant-specific line items and seasonal patterns'
  }
]

// Main test function
async function runLLMTrackingTests() {
  const tracker = new LLMTracker()
  
  console.log('🚀 Starting LLM Call Tracking Tests')
  console.log('🎯 Goal: Track all AI interactions and responses')
  console.log('📊 Will log detailed request/response data')
  console.log('='.repeat(80))

  try {
    // Test 1: API Health Check
    console.log('\n🏥 Testing API Health...')
    try {
      await trackedApiCall(tracker, '/api/health')
      console.log('✅ API is healthy and responding')
    } catch (error) {
      console.log('❌ API health check failed:', error.message)
      console.log('Please ensure backend is running: npm run dev:backend')
      return tracker.saveDetailedLog()
    }

    // Test 2: Ollama Health Check
    console.log('\n🤖 Testing Ollama Integration...')
    try {
      await trackedApiCall(tracker, '/api/ollama/health')
      console.log('✅ Ollama integration is working')
    } catch (error) {
      console.log('⚠️ Ollama health check failed (may use fallback):', error.message)
    }

    // Test 3: Document Classification with LLM Tracking
    console.log('\n📋 Testing Document Classification (LLM Calls)...')
    for (const testCase of detailedTestCases) {
      console.log(`\n🧪 Testing: ${testCase.name}`)
      console.log(`📝 Prompt: "${testCase.prompt}"`)
      console.log(`🎯 Expected: ${testCase.expectedAI}`)
      
      try {
        const result = await trackedApiCall(tracker, '/api/documents/classify', 'POST', {
          prompt: testCase.prompt,
          context: {
            requestId: `test_${Date.now()}`,
            testCase: testCase.name
          }
        })

        if (result.success && result.classification) {
          console.log(`✅ Classification successful for ${testCase.name}`)
          console.log(`📊 Result: ${result.classification.documentType} | ${result.classification.industry} | ${result.classification.confidence}`)
        }
      } catch (error) {
        console.log(`❌ Classification failed for ${testCase.name}:`, error.message)
      }
    }

    // Test 4: WBS Generation with LLM Tracking
    console.log('\n🏗️ Testing WBS Generation (LLM Calls)...')
    try {
      // Use the first test case for WBS generation
      const testCase = detailedTestCases[0]
      
      // First get classification
      const classification = await trackedApiCall(tracker, '/api/documents/classify', 'POST', {
        prompt: testCase.prompt
      })

      if (classification.success) {
        // Then generate WBS
        const wbsResult = await trackedApiCall(tracker, '/api/wbs/generate', 'POST', {
          documentType: classification.classification.documentType,
          industry: classification.classification.industry,
          complexity: 'intermediate',
          context: {
            businessType: 'Startup',
            timeframe: 'Annual',
            analysisGoals: ['profitability', 'growth', 'unit economics'],
            keyMetrics: ['MRR', 'ARR', 'CAC', 'LTV', 'churn'],
            requestId: `wbs_test_${Date.now()}`
          },
          preferences: {
            includeIndustryStandards: true,
            includeBenchmarks: true,
            includeFormulas: true,
            includeValidation: true,
            maxDepth: 3,
            maxLineItems: 25,
            prioritizeSimplicity: false,
            includeExamples: true,
            currency: 'USD',
            locale: 'en-US'
          }
        })

        if (wbsResult.success && wbsResult.result.structure) {
          console.log(`✅ WBS Generation successful`)
          console.log(`📊 Generated: "${wbsResult.result.structure.title}"`)
          console.log(`📈 Categories: ${wbsResult.result.structure.categories.length}`)
          console.log(`📋 Line Items: ${wbsResult.result.structure.metadata.totalLineItems}`)
          console.log(`🎯 Confidence: ${wbsResult.result.confidence}`)
        }
      }
    } catch (error) {
      console.log(`❌ WBS Generation failed:`, error.message)
    }

    // Test 5: Formula Generation with LLM Tracking
    console.log('\n🧮 Testing Formula Generation (LLM Calls)...')
    try {
      // Get a sample structure first
      const classification = await trackedApiCall(tracker, '/api/documents/classify', 'POST', {
        prompt: detailedTestCases[0].prompt
      })

      const wbsResult = await trackedApiCall(tracker, '/api/wbs/generate', 'POST', {
        documentType: classification.classification.documentType,
        industry: classification.classification.industry,
        complexity: 'basic',
        context: { businessType: 'Startup' },
        preferences: { includeFormulas: true, maxLineItems: 10 }
      })

      if (wbsResult.success) {
        const formulaResult = await trackedApiCall(tracker, '/api/formulas/generate', 'POST', {
          wbsStructure: wbsResult.result.structure,
          industry: classification.classification.industry,
          documentType: classification.classification.documentType,
          complexity: 'basic',
          preferences: {
            includeValidation: true,
            optimizePerformance: true,
            includeExplanations: true
          }
        })

        if (formulaResult.success) {
          console.log(`✅ Formula Generation successful`)
          console.log(`🧮 Formulas: ${formulaResult.result.formulaSet?.formulas?.length || 0}`)
        }
      }
    } catch (error) {
      console.log(`❌ Formula Generation failed:`, error.message)
    }

    // Test 6: Direct Ollama Call
    console.log('\n🤖 Testing Direct Ollama Call...')
    try {
      const directOllamaResult = await trackedApiCall(tracker, '/api/ollama/chat', 'POST', {
        userInput: 'Explain the key components of a SaaS profitability analysis',
        conversationHistory: [],
        currentData: null,
        config: {
          documentType: 'profitability-analysis',
          industry: 'saas'
        }
      })

      if (directOllamaResult) {
        console.log(`✅ Direct Ollama call successful`)
        console.log(`💬 Response type: ${directOllamaResult.intent || 'general'}`)
      }
    } catch (error) {
      console.log(`❌ Direct Ollama call failed:`, error.message)
    }

  } catch (error) {
    console.log('❌ Critical test failure:', error.message)
  }

  // Save detailed log
  const logResult = tracker.saveDetailedLog()
  
  console.log('\n🎉 LLM Tracking Tests Completed!')
  console.log(`📁 Detailed log with all LLM calls saved to: ${logResult.filename}`)
  
  return logResult
}

// Run the tests
if (require.main === module) {
  runLLMTrackingTests()
    .then(result => {
      console.log('\n✅ LLM tracking completed successfully')
      process.exit(0)
    })
    .catch(error => {
      console.error('❌ LLM tracking failed:', error)
      process.exit(1)
    })
}

module.exports = { runLLMTrackingTests, LLMTracker }