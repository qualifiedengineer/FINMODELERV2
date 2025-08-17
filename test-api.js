// Using built-in fetch in Node.js 18+

async function testAPI() {
  try {
    console.log('Testing document classification API...');
    
    const response = await fetch('http://localhost:3001/api/documents/classify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        prompt: 'Create a profitability analysis for my SaaS startup'
      })
    });

    const data = await response.json();
    console.log('Classification result:', JSON.stringify(data, null, 2));

    if (data.success && data.classification) {
      console.log('\n--- Testing WBS Generation ---');
      
      const wbsResponse = await fetch('http://localhost:3001/api/wbs/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          documentType: data.classification.documentType,
          industry: data.classification.industry,
          complexity: data.classification.complexity,
          context: data.classification.extractedContext || {},
          preferences: {
            includeIndustryStandards: true,
            includeBenchmarks: false,
            includeFormulas: true,
            includeValidation: true,
            maxDepth: 3,
            maxLineItems: 50,
            prioritizeSimplicity: false,
            includeExamples: true,
            currency: 'USD',
            locale: 'en-US'
          }
        })
      });

      const wbsData = await wbsResponse.json();
      console.log('WBS Generation result:', JSON.stringify(wbsData, null, 2));
    }

  } catch (error) {
    console.error('API test failed:', error);
  }
}

testAPI();