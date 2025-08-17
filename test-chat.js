// Simple test for the multi-turn chat functionality
// Using built-in fetch (Node.js 18+)

async function testChatEndpoint() {
  try {
    const response = await fetch('http://localhost:3001/api/analysis/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: 'Hello, can you help me switch to quarterly view?',
        conversationHistory: [],
        currentData: {
          columns: ['TTM', '2024', '2025', '2026'],
          rows: [
            { name: 'Revenue', values: [1000, 1100, 1200, 1300], isCalculated: false }
          ]
        },
        config: {
          statementType: 'income-statement',
          industry: 'Technology',
          companySize: 'Medium',
          timeScale: 'Annual'
        }
      })
    });

    if (response.ok) {
      const data = await response.json();
      console.log('✅ Chat endpoint working!');
      console.log('Response:', data.response);
    } else {
      console.log('❌ Chat endpoint failed:', response.status, response.statusText);
      const errorText = await response.text();
      console.log('Error details:', errorText);
    }
  } catch (error) {
    console.log('❌ Connection error:', error.message);
  }
}

testChatEndpoint();