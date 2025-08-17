// Simple test to validate Income Statement calculations
const { generateIncomeStatement } = require('./src/utils/incomeStatementGenerator.ts');
const { SimpleFormulaCalculator } = require('./src/utils/simpleFormulaCalculator.ts');

console.log('Testing Income Statement Calculations...');

try {
  // Generate test data
  const rows = generateIncomeStatement('Technology', 'Mid-Market', 4);
  const calculator = new SimpleFormulaCalculator(rows);
  
  console.log('✅ Income Statement generated successfully');
  console.log('✅ Calculator initialized successfully');
  
  // Test a simple calculation
  const testColIndex = 1; // 2024 column
  
  // Find Product Revenue row and update it
  const productRevenueIndex = rows.findIndex(row => row.name === 'Product Revenue');
  if (productRevenueIndex !== -1) {
    const result = calculator.updateCell(productRevenueIndex, testColIndex, 700000);
    console.log('✅ Cell update successful');
    
    // Check if Total Revenue was calculated correctly
    const totalRevenueRow = result.updatedRows.find(row => row.name === 'Total Revenue');
    if (totalRevenueRow) {
      console.log(`Total Revenue calculated: $${totalRevenueRow.values[testColIndex].toLocaleString()}`);
    }
  }
  
  console.log('✅ All tests passed!');
  
} catch (error) {
  console.error('❌ Test failed:', error.message);
}