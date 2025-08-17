#!/usr/bin/env node

/**
 * Simple test runner for AI document generation
 * This script tests the basic functionality without requiring the full test suite
 */

const API_BASE = 'http://localhost:3001/api'

async function testAIGeneration() {
  console.log('🧪 Testing AI Document Generation...\n')
  
  // Test 1: Health Check
  console.log('1️⃣ Testing service health...')
  try {
    const response = await fetch(`${API_BASE}/health`)
    const health = await response.json()
    
    if (health.status === 'healthy' && health.services.ollama === 'healthy') {
      console.log('✅ Services are healthy')
    } else {
      console.log('⚠️ Some services may not be available:', health)
    }
  } catch (error) {
    console.log('❌ Health check failed:', error.message)
    return
  }
  
  // Test 2: Simple Classification
  console.log('\n2️⃣ Testing document classification...')
  try {
    const response = await fetch(`${API_BASE}/ollama/classify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'Create a simple profitability analysis for a tech startup'
      })
    })
    
    if (response.ok) {
      const result = await response.json()
      console.log('✅ Classification successful:')
      console.log(`   Document Type: ${result.documentType}`)
      console.log(`   Industry: ${result.industry}`)
      console.log(`   Complexity: ${result.complexity}`)
      console.log(`   Confidence: ${Math.round(result.confidence * 100)}%`)
    } else {
      console.log('❌ Classification failed:', response.status)
    }
  } catch (error) {
    console.log('❌ Classification error:', error.message)
  }
  
  // Test 3: Simple Chat
  console.log('\n3️⃣ Testing AI chat response...')
  try {
    const response = await fetch(`${API_BASE}/ollama/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{
          role: 'user',
          content: 'What should I include in a basic income statement?'
        }]
      })
    })
    
    if (response.ok) {
      const result = await response.json()
      console.log('✅ Chat response received:')
      console.log(`   Response length: ${result.response.length} characters`)
      console.log(`   Preview: "${result.response.substring(0, 100)}..."`)
    } else {
      console.log('❌ Chat failed:', response.status)
    }
  } catch (error) {
    console.log('❌ Chat error:', error.message)
  }
  
  // Test 4: Structure Generation
  console.log('\n4️⃣ Testing structure generation...')
  try {
    const response = await fetch(`${API_BASE}/ollama/generate-structure`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'Create a basic income statement for a small retail business',
        classification: {
          documentType: 'income-statement',
          industry: 'Retail',
          complexity: 'basic'
        }
      })
    })
    
    if (response.ok) {
      const result = await response.json()
      console.log('✅ Structure generation successful:')
      console.log(`   Categories: ${result.categories?.length || 0}`)
      console.log(`   Line Items: ${result.lineItems?.length || 0}`)
      
      if (result.categories?.length > 0) {
        console.log(`   Sample categories: ${result.categories.slice(0, 3).map(c => c.name).join(', ')}`)
      }
    } else {
      console.log('❌ Structure generation failed:', response.status)
    }
  } catch (error) {
    console.log('❌ Structure generation error:', error.message)
  }
  
  console.log('\n🎉 AI Generation test completed!')
  console.log('\n💡 If all tests passed, the AI document generation is working correctly.')
  console.log('   You can now use the "Generate with AI" button in the application.')
}

// Run the test
testAIGeneration().catch(console.error)