/**
 * Simple Backend Test
 * Basic test to verify backend is working
 */

const API_BASE_URL = 'http://localhost:3001'

async function testBackendSimple() {
  console.log('🧪 Simple Backend Test')
  console.log('='.repeat(40))

  try {
    // Test 1: Basic Health
    console.log('1. Testing basic API health...')
    const healthResponse = await fetch(`${API_BASE_URL}/api/health`)
    
    if (healthResponse.ok) {
      const health = await healthResponse.json()
      console.log('✅ Basic API health:', health.status)
    } else {
      console.log('❌ Basic API health failed:', healthResponse.status)
      throw new Error('Basic API not working')
    }

    // Test 2: Ollama Health (should work now)
    console.log('\n2. Testing Ollama health endpoint...')
    const ollamaResponse = await fetch(`${API_BASE_URL}/api/analysis/ollama/health`)
    
    console.log(`📊 Status: ${ollamaResponse.status}`)
    
    if (ollamaResponse.ok) {
      const ollamaData = await ollamaResponse.json()
      console.log('✅ Ollama health endpoint working!')
      console.log(`📊 Response:`, ollamaData)
    } else {
      console.log('❌ Ollama health still failing:', ollamaResponse.status)
    }

    // Test 3: Test Endpoint
    console.log('\n3. Testing simple test endpoint...')
    try {
      const testResponse = await fetch(`${API_BASE_URL}/api/analysis/ollama/test`)
      if (testResponse.ok) {
        const testData = await testResponse.json()
        console.log('✅ Test endpoint working:', testData.message)
      } else {
        console.log('⚠️ Test endpoint not available')
      }
    } catch (error) {
      console.log('⚠️ Test endpoint error:', error.message)
    }

    // Test 4: LLM Summary
    console.log('\n4. Testing LLM summary...')
    try {
      const summaryResponse = await fetch(`${API_BASE_URL}/api/llm/summary`)
      if (summaryResponse.ok) {
        const summaryData = await summaryResponse.json()
        console.log('✅ LLM summary working')
        console.log(`📊 Total calls: ${summaryData.summary.totalCalls}`)
      } else {
        console.log('⚠️ LLM summary not available')
      }
    } catch (error) {
      console.log('⚠️ LLM summary error:', error.message)
    }

    console.log('\n🎉 Backend test complete!')
    console.log('📋 If Ollama health is working, the 500 errors should be fixed')

  } catch (error) {
    console.error('❌ Backend test failed:', error.message)
    
    if (error.message.includes('fetch failed') || error.message.includes('ECONNREFUSED')) {
      console.log('\n💡 Backend is not running. Start it with:')
      console.log('npm run dev:backend')
    }
  }
}

// Run the test
testBackendSimple()