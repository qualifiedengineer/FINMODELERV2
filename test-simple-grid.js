// Test the simple grid generator

async function testSimpleGrid() {
  try {
    console.log('🧪 Testing Simple Grid Generator...');
    
    const response = await fetch('http://localhost:3001/api/streamlined-grid/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        statementType: 'break-even-analysis',
        periods: ['2024-Q1', '2024-Q2', '2024-Q3', '2024-Q4'],
        industry: 'manufacturing'
      })
    });
    
    const result = await response.json();
    
    console.log('✅ Response Status:', response.status);
    console.log('✅ Success:', result.success);
    console.log('✅ Processing Time:', result.result?.processingTime + 'ms');
    console.log('✅ Rows:', result.result?.grid?.rows?.length);
    console.log('✅ Columns:', result.result?.grid?.columns?.length);
    console.log('✅ Fallback Used:', result.result?.fallbackUsed);
    
    if (result.success) {
      console.log('\n🎉 SIMPLE GRID GENERATOR WORKS!');
      console.log('📊 Sample data:');
      console.log('- Columns:', result.result.grid.columns);
      console.log('- First few rows:');
      result.result.grid.rows.slice(0, 5).forEach(row => {
        console.log(`  - ${row.label}: ${row.values}`);
      });
    } else {
      console.log('❌ Failed:', result.error);
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testSimpleGrid();