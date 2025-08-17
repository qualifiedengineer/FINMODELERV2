import { generateCashFlowStatement } from '../utils/cashFlowStatementGenerator'
import { SimpleFormulaCalculator } from '../utils/simpleFormulaCalculator'

function runCashFlowValidationTest() {
  console.log('🧪 Running Cash Flow Statement Validation Test...')
  
  // Generate test data
  const rows = generateCashFlowStatement('Technology', 'Mid-Market', 4)
  const calculator = new SimpleFormulaCalculator(rows)
  
  // Test case from validation spec
  const testColIndex = 1 // 2024 column
  
  console.log('\n📊 Initial Generated Values:')
  rows.forEach(row => {
    if (row.isCalculated) {
      console.log(`${row.name}: ${row.values[testColIndex]}`)
    }
  })
  
  // Set input values as per new cash flow calculation structure
  const updates = [
    // 1.1 to 1.8 - Operating Activities
    { name: 'Net Income', value: 71250 },
    { name: 'Depreciation & Amortization', value: 25000 },
    { name: 'Stock-Based Compensation', value: 10000 },
    { name: 'Changes in Accounts Receivable', value: -15000 },
    { name: 'Changes in Inventory', value: -10000 },
    { name: 'Changes in Accounts Payable', value: 10000 },
    { name: 'Changes in Working Capital', value: -5000 },
    { name: 'Other Operating Activities', value: 5000 },
    
    // 2.1 to 2.5 - Investing Activities
    { name: 'Capital Expenditures', value: -30000 },
    { name: 'Acquisitions', value: 0 },
    { name: 'Asset Sales', value: 0 },
    { name: 'Investments in Securities', value: 0 },
    { name: 'Other Investing Activities', value: 0 },
    
    // 3.1 to 3.3 - Financing Activities (only first 3)
    { name: 'Debt Issuance', value: 0 },
    { name: 'Debt Repayment', value: -10000 },
    { name: 'Dividend Payments', value: -20000 },
    
    // 4.2 - Cash Balance
    { name: 'Beginning Cash Balance', value: 123750 }
  ]
  
  let currentRows = rows
  let currentCalculator = calculator
  
  console.log('\n📝 Applying Updates:')
  // Apply all updates
  updates.forEach(update => {
    const rowIndex = currentRows.findIndex(row => row.name === update.name)
    if (rowIndex !== -1) {
      console.log(`Setting ${update.name} = ${update.value}`)
      const result = currentCalculator.updateCell(rowIndex, testColIndex, update.value)
      currentRows = result.updatedRows
      currentCalculator = new SimpleFormulaCalculator(currentRows)
    } else {
      console.log(`❌ Row not found: ${update.name}`)
    }
  })
  
  console.log('\n🧮 Validation Results:')
  
  // Validate calculated values for cash flow statement
  // Expected values based on new calculation structure:
  // Operating CF = 71250 + 25000 + 10000 + (-15000) + (-10000) + 10000 + (-5000) + 5000 = 91250
  // Investing CF = -30000 + 0 + 0 + 0 + 0 = -30000
  // Financing CF = 0 + (-10000) + (-20000) = -30000
  // Net Change = 91250 + (-30000) + (-30000) = 31250
  // Ending Cash = 123750 + 31250 = 155000
  const validations = [
    { name: 'Operating Cash Flow', expected: 91250, formula: 'SUM(1.1 to 1.8): Net Income + D&A + Stock Comp + AR + Inventory + AP + WC + Other Operating' },
    { name: 'Investing Cash Flow', expected: -30000, formula: 'SUM(2.1 to 2.5): CapEx + Acquisitions + Asset Sales + Investments + Other Investing' },
    { name: 'Financing Cash Flow', expected: -30000, formula: 'SUM(3.1 to 3.3): Debt Issuance + Debt Repayment + Dividends' },
    { name: 'Net Change in Cash', expected: 31250, formula: '1.9 + 2.6 + 3.4: Operating CF + Investing CF + Financing CF' },
    { name: 'Ending Cash Balance', expected: 155000, formula: '4.2 + 4.1: Beginning Cash + Net Change in Cash' }
  ]
  
  let passCount = 0
  let totalCount = validations.length
  
  validations.forEach(validation => {
    const row = currentRows.find(row => row.name === validation.name)
    if (row) {
      const actualValue = row.values[testColIndex]
      const isValid = Math.abs(actualValue - validation.expected) < 0.01
      const status = isValid ? '✅ PASS' : '❌ FAIL'
      
      if (isValid) passCount++
      
      console.log(`${status} ${validation.name}: Expected ${validation.expected}, Got ${actualValue}`)
      console.log(`   Formula: ${validation.formula}`)
      
      if (!isValid) {
        console.log(`   Difference: ${Math.abs(actualValue - validation.expected)}`)
      }
    } else {
      console.log(`❌ FAIL ${validation.name}: Row not found`)
    }
  })
  
  console.log(`\n📈 Summary: ${passCount}/${totalCount} tests passed`)
  
  if (passCount === totalCount) {
    console.log('🎉 All cash flow statement validation tests passed!')
  } else {
    console.log('⚠️ Some tests failed. Check the formulas and calculations.')
  }
  
  // Show final calculated values
  console.log('\n📊 Final Calculated Values:')
  currentRows.forEach(row => {
    if (row.isCalculated) {
      console.log(`${row.name}: ${row.values[testColIndex]} (Formula: ${row.formula})`)
    }
  })
}

// Run the test
runCashFlowValidationTest()