// Simple test for AI generation endpoints
async function testAPI() {
  console.log('🧪 Testing AI Document Generation API...\n')
  
  try {
    // Test health endpoint
    console.log('1️⃣ Testing health endpoint...')
    const healthResponse = await fetch('http://localhost:3001/api/health')
    
    if (healthResponse.ok) {
      const health = await healthResponse.json()
      console.log('✅ Health check passed:', health.status)
      console.log('   Ollama service:', health.services?.ollama || 'unknown')
    } else {
      console.log('❌ Health check failed:', healthResponse.status)
      return
    }
    
    // Test classification endpoint
    console.log('\n2️⃣ Testing classification...')
    const classifyResponse = await fetch('http://localhost:3001/api/ollama/classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'Create a simple income statement for a tech startup'
      })
    })
    
    if (classifyResponse.ok) {
      const result = await classifyResponse.json()
      console.log('✅ Classification successful:')
      console.log('   Document Type:', result.documentType)
      console.log('   Industry:', result.industry)
      console.log('   Confidence:', Math.round(result.confidence * 100) + '%')
    } else {
      console.log('❌ Classification failed:', classifyResponse.status)
    }
    
    // Test chat endpoint
    console.log('\n3️⃣ Testing chat...')
    const chatResponse = await fetch('http://localhost:3001/api/ollama/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{
          role: 'user',
          content: 'What are the key components of a financial model?'
        }]
      })
    })
    
    if (chatResponse.ok) {
      const result = await chatResponse.json()
      console.log('✅ Chat response received:')
      console.log('   Length:', result.response.length, 'characters')
      console.log('   Preview:', result.response.substring(0, 100) + '...')
    } else {
      console.log('❌ Chat failed:', chatResponse.status)
    }
    
    console.log('\n🎉 API tests completed!')
    
  } catch (error) {
    console.log('❌ Test failed:', error.message)
  }
}

testAPI()