import { useState } from 'react'
import { generateIncomeStatement } from '../utils/incomeStatementGenerator'
import { generateCashFlowStatement } from '../utils/cashFlowStatementGenerator'
import { SimpleFormulaCalculator } from '../utils/simpleFormulaCalculator'

interface FormulaTestProps {
  data?: any
  config?: any
}

export function FormulaTest({ data, config }: FormulaTestProps) {
  const [testResults, setTestResults] = useState<string[]>([])

  const detectStatementType = (): 'income-statement' | 'cash-flow-statement' | 'balance-sheet' => {
    if (config?.statementType) {
      return config.statementType
    }
    
    if (data?.rows) {
      // Check for cash flow statement indicators
      const hasCashFlowItems = data.rows.some((row: any) => 
        row.name.includes('Operating Cash Flow') || 
        row.name.includes('Investing Cash Flow') ||
        row.name.includes('Financing Cash Flow') ||
        row.name.includes('Net Change in Cash')
      )
      
      if (hasCashFlowItems) {
        return 'cash-flow-statement'
      }
      
      // Check for balance sheet indicators
      const hasBalanceSheetItems = data.rows.some((row: any) => 
        row.name.includes('Total Assets') || 
        row.name.includes('Total Liabilities') ||
        row.name.includes('Stockholders Equity')
      )
      
      if (hasBalanceSheetItems) {
        return 'balance-sheet'
      }
    }
    
    // Default to income statement
    return 'income-statement'
  }

  const runIncomeStatementTest = () => {
    const results: string[] = []
    
    // Generate test data
    const rows = generateIncomeStatement('Technology', 'Mid-Market', 4)
    const calculator = new SimpleFormulaCalculator(rows)
    
    // Test case from validation spec
    const testColIndex = 1 // 2024 column
    
    // Set input values as per new hierarchy
    const updates = [
      { name: 'Product Revenue', value: 700000 },
      { name: 'Service Revenue', value: 250000 },
      { name: 'Other Revenue', value: 50000 },
      { name: 'Direct Material Costs', value: 350000 },
      { name: 'Direct Labor Costs', value: 200000 },
      { name: 'Manufacturing Overhead', value: 100000 },
      { name: 'Marketing & Advertising', value: 80000 },
      { name: 'Salaries & Wages', value: 120000 },
      { name: 'Office Expenses', value: 30000 },
      { name: 'Research & Development', value: 50000 },
      { name: 'Depreciation & Amortization', value: 20000 },
      { name: 'Interest Income', value: 2000 },
      { name: 'Interest Expense', value: -7000 },
      { name: 'Current Tax', value: 9450 },
      { name: 'Deferred Tax', value: 1800 },
      { name: 'Basic Average Shares', value: 1000000 },
      { name: 'Diluted Average Shares', value: 1050000 }
    ]
    
    let currentRows = rows
    let currentCalculator = calculator
    
    // Apply all updates
    updates.forEach(update => {
      const rowIndex = currentRows.findIndex(row => row.name === update.name)
      if (rowIndex !== -1) {
        const result = currentCalculator.updateCell(rowIndex, testColIndex, update.value)
        currentRows = result.updatedRows
        currentCalculator = new SimpleFormulaCalculator(currentRows)
      }
    })
    
    // Validate calculated values
    const validations = [
      { name: 'Total Revenue', expected: 1000000, formula: 'Product Revenue + Service Revenue + Other Revenue' },
      { name: 'Total Cost of Goods Sold', expected: 650000, formula: 'Direct Material Costs + Direct Labor Costs + Manufacturing Overhead' },
      { name: 'Gross Profit', expected: 350000, formula: 'Total Revenue - Total Cost of Goods Sold' },
      { name: 'Selling, General & Administrative', expected: 230000, formula: 'Marketing & Advertising + Salaries & Wages + Office Expenses' },
      { name: 'Total Operating Expenses', expected: 300000, formula: 'SG&A + R&D + Depreciation & Amortization' },
      { name: 'Operating Income', expected: 50000, formula: 'Gross Profit - Total Operating Expenses' },
      { name: 'Total Non-Operating Items', expected: -5000, formula: 'Interest Income + Interest Expense + Investment Gains/Losses + FX Gains/Losses' },
      { name: 'Income Before Tax', expected: 45000, formula: 'Operating Income + Total Non-Operating Items' },
      { name: 'Total Income Tax Expense', expected: 11250, formula: 'Current Tax + Deferred Tax' },
      { name: 'Net Income', expected: 33750, formula: 'Income Before Tax - Total Income Tax Expense' },
      { name: 'Net Income to Common Shareholders', expected: 33750, formula: 'Net Income - Preferred Dividends' },
      { name: 'Basic EPS', expected: 0.034, formula: 'Net Income to Common Shareholders ÷ Basic Average Shares' },
      { name: 'Diluted EPS', expected: 0.032, formula: 'Net Income to Common Shareholders ÷ Diluted Average Shares' }
    ]
    
    validations.forEach(validation => {
      const row = currentRows.find(row => row.name === validation.name)
      if (row) {
        const actualValue = row.values[testColIndex]
        const isValid = Math.abs(actualValue - validation.expected) < 0.01
        const status = isValid ? '✅ PASS' : '❌ FAIL'
        results.push(`${status} ${validation.name}: Expected ${validation.expected}, Got ${actualValue}`)
        results.push(`   Formula: ${validation.formula}`)
      } else {
        results.push(`❌ FAIL ${validation.name}: Row not found`)
      }
    })
    
    return results
  }

  const runCashFlowStatementTest = () => {
    const results: string[] = []
    
    // Generate test data
    const rows = generateCashFlowStatement('Technology', 'Mid-Market', 4)
    const calculator = new SimpleFormulaCalculator(rows)
    
    // Test case from validation spec
    const testColIndex = 1 // 2024 column
    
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
    
    // Apply all updates
    updates.forEach(update => {
      const rowIndex = currentRows.findIndex(row => row.name === update.name)
      if (rowIndex !== -1) {
        const result = currentCalculator.updateCell(rowIndex, testColIndex, update.value)
        currentRows = result.updatedRows
        currentCalculator = new SimpleFormulaCalculator(currentRows)
      }
    })
    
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
    
    validations.forEach(validation => {
      const row = currentRows.find(row => row.name === validation.name)
      if (row) {
        const actualValue = row.values[testColIndex]
        const isValid = Math.abs(actualValue - validation.expected) < 0.01
        const status = isValid ? '✅ PASS' : '❌ FAIL'
        results.push(`${status} ${validation.name}: Expected ${validation.expected}, Got ${actualValue}`)
        results.push(`   Formula: ${validation.formula}`)
      } else {
        results.push(`❌ FAIL ${validation.name}: Row not found`)
      }
    })
    
    return results
  }

  const runValidationTest = () => {
    const statementType = detectStatementType()
    let results: string[] = []
    
    results.push(`🔍 Detected Statement Type: ${statementType.replace('-', ' ').toUpperCase()}`)
    results.push('')
    
    switch (statementType) {
      case 'cash-flow-statement':
        results = results.concat(runCashFlowStatementTest())
        break
      case 'income-statement':
        results = results.concat(runIncomeStatementTest())
        break
      case 'balance-sheet':
        results.push('⚠️ Balance Sheet validation tests not yet implemented')
        break
      default:
        results.push('❌ Unknown statement type')
    }
    
    setTestResults(results)
  }

  return (
    <div className="p-6 bg-white rounded-lg border border-gray-200 m-4">
      <h2 className="text-xl font-bold mb-4">Formula Validation Test</h2>
      
      <button
        onClick={runValidationTest}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 mb-4"
      >
        Run Validation Test
      </button>
      
      {testResults.length > 0 && (
        <div className="bg-gray-50 p-4 rounded border">
          <h3 className="font-semibold mb-2">Test Results:</h3>
          <div className="font-mono text-sm space-y-1">
            {testResults.map((result, index) => (
              <div key={index} className={result.includes('✅') ? 'text-green-600' : result.includes('❌') ? 'text-red-600' : 'text-gray-600'}>
                {result}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}