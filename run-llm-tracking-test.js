#!/usr/bin/env node

/**
 * Comprehensive LLM Tracking Test Runner
 * Captures all AI interactions and logs detailed request/response data
 */

const { runLLMTrackingTests } = require('./test-llm-tracking.js')

async function main() {
  console.log('🚀 Starting Comprehensive LLM Tracking Tests')
  console.log('📊 This will capture all AI/LLM interactions')
  console.log('📝 Results will be logged to detailed files')
  console.log('='.repeat(80))

  try {
    // Check if backend is running
    console.log('🔍 Checking backend status...')
    try {
      const response = await fetch('http://localhost:3001/api/health')
      if (response.ok) {
        console.log('✅ Backend is running on port 3001')
      } else {
        throw new Error('Backend not responding correctly')
      }
    } catch (error) {
      console.log('❌ Backend is not running!')
      console.log('Please start the backend first:')
      console.log('  npm run dev:backend')
      console.log('Then run this test again.')
      process.exit(1)
    }

    // Run the comprehensive LLM tracking tests
    const result = await runLLMTrackingTests()
    
    // Get LLM summary from backend
    console.log('\n📊 Fetching LLM call summary from backend...')
    try {
      const summaryResponse = await fetch('http://localhost:3001/api/llm/summary')
      if (summaryResponse.ok) {
        const summaryData = await summaryResponse.json()
        console.log('📈 Backend LLM Summary:', JSON.stringify(summaryData.summary, null, 2))
        
        if (summaryData.recentCalls && summaryData.recentCalls.length > 0) {
          console.log('\n🔍 Recent LLM Calls:')
          summaryData.recentCalls.forEach(call => {
            console.log(`  #${call.id}: ${call.service}.${call.method} - ${call.success ? '✅' : '❌'}`)
            console.log(`    Prompt: ${call.promptLength} chars | Response: ${call.responseLength} chars`)
          })
        }
      }
    } catch (error) {
      console.log('⚠️ Could not fetch backend LLM summary:', error.message)
    }

    console.log('\n🎉 LLM Tracking Tests Completed Successfully!')
    console.log('📁 Check the following files for detailed logs:')
    console.log(`  - ${result.filename} (Frontend API calls)`)
    console.log(`  - llm-calls.log (Backend LLM calls)`)
    
  } catch (error) {
    console.error('❌ LLM tracking tests failed:', error)
    process.exit(1)
  }
}

// Run if called directly
if (require.main === module) {
  main()
}

module.exports = { main }