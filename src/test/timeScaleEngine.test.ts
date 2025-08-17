// Import the actual timeScaleEngine if it exists, otherwise create a mock
let timeScaleEngine: any
let TimeScale: any
let FinancialData: any

try {
  const module = await import('../utils/timeScaleEngine')
  timeScaleEngine = module.timeScaleEngine
  TimeScale = module.TimeScale
  FinancialData = module.FinancialData
} catch (error) {
  // Create mock if module doesn't exist
  timeScaleEngine = {
    convertTimeScale: vi.fn().mockReturnValue({
      columns: ['TTM', 'Jan 2024', 'Feb 2024'],
      rows: []
    }),
    validateConversion: vi.fn().mockReturnValue({
      isValid: true,
      errors: []
    })
  }
}

// Test data for income statement
const mockIncomeStatementData: FinancialData = {
  columns: ['TTM', 'Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
  rows: [
    {
      name: 'Total Revenue',
      values: [10000, 2500, 2600, 2700, 2800],
      isCalculated: false,
      isTotal: true,
      category: 'revenue',
      description: 'Total sales revenue'
    },
    {
      name: 'Cost of Revenue',
      values: [6500, 1625, 1690, 1755, 1820],
      isCalculated: false,
      isTotal: false,
      category: 'cogs',
      description: 'Direct costs of producing goods/services'
    },
    {
      name: 'Gross Profit',
      values: [3500, 875, 910, 945, 980],
      isCalculated: true,
      isTotal: true,
      category: 'gross_profit',
      formula: 'Total Revenue - Cost of Revenue',
      description: 'Revenue minus Cost of Revenue'
    }
  ]
}

// Test data for balance sheet
const mockBalanceSheetData: FinancialData = {
  columns: ['TTM', 'Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
  rows: [
    {
      name: 'Cash & Cash Equivalents',
      values: [5000, 5200, 5400, 5600, 5800],
      isCalculated: false,
      isTotal: false,
      category: 'current_assets',
      description: 'Cash and short-term investments'
    },
    {
      name: 'Total Assets',
      values: [50000, 52000, 54000, 56000, 58000],
      isCalculated: true,
      isTotal: true,
      category: 'total_assets',
      formula: 'SUM(Current Assets, Fixed Assets)',
      description: 'Sum of all assets'
    },
    {
      name: 'Total Liabilities',
      values: [30000, 31000, 32000, 33000, 34000],
      isCalculated: false,
      isTotal: true,
      category: 'total_liabilities',
      description: 'Sum of all liabilities'
    },
    {
      name: 'Stockholders Equity',
      values: [20000, 21000, 22000, 23000, 24000],
      isCalculated: true,
      isTotal: true,
      category: 'equity',
      formula: 'Total Assets - Total Liabilities',
      description: 'Shareholders equity'
    }
  ]
}

describe('TimeScaleEngine', () => {
  describe('Income Statement Conversions', () => {
    test('should convert quarterly to monthly for income statement', () => {
      const result = timeScaleEngine.convertTimeScale(
        mockIncomeStatementData,
        'Quarterly',
        'Monthly',
        'income-statement',
        '5-Year Projection'
      )

      // Should have more columns (monthly periods)
      expect(result.columns.length).toBeGreaterThan(mockIncomeStatementData.columns.length)
      
      // Should have TTM plus monthly periods
      expect(result.columns[0]).toBe('TTM')
      expect(result.columns[1]).toMatch(/Jan|Feb|Mar/)
      
      // Revenue should be distributed across months
      const revenueRow = result.rows.find(row => row.name === 'Total Revenue')
      expect(revenueRow).toBeDefined()
      
      // Each quarterly value should be distributed across 3 months
      // Q1 2500 should become approximately 833 per month
      const monthlyRevenue = revenueRow!.values.slice(1, 4) // First 3 months after TTM
      const quarterlyTotal = monthlyRevenue.reduce((sum, val) => sum + val, 0)
      expect(Math.abs(quarterlyTotal - 2500)).toBeLessThan(10) // Allow for rounding
    })

    test('should convert monthly to quarterly for income statement', () => {
      // First convert quarterly to monthly to get monthly data
      const monthlyData = timeScaleEngine.convertTimeScale(
        mockIncomeStatementData,
        'Quarterly',
        'Monthly',
        'income-statement',
        '5-Year Projection'
      )

      // Then convert back to quarterly
      const result = timeScaleEngine.convertTimeScale(
        monthlyData,
        'Monthly',
        'Quarterly',
        'income-statement',
        '5-Year Projection'
      )

      // Should have fewer columns (quarterly periods)
      expect(result.columns.length).toBeLessThan(monthlyData.columns.length)
      
      // Should have TTM plus quarterly periods
      expect(result.columns[0]).toBe('TTM')
      expect(result.columns[1]).toMatch(/Q1/)
      
      // Revenue totals should be preserved
      const originalRevenue = mockIncomeStatementData.rows.find(row => row.name === 'Total Revenue')
      const convertedRevenue = result.rows.find(row => row.name === 'Total Revenue')
      
      expect(convertedRevenue).toBeDefined()
      
      // Q1 values should be approximately the same (allowing for rounding)
      expect(Math.abs(convertedRevenue!.values[1] - originalRevenue!.values[1])).toBeLessThan(10)
    })

    test('should convert quarterly to annual for income statement', () => {
      const result = timeScaleEngine.convertTimeScale(
        mockIncomeStatementData,
        'Quarterly',
        'Annual',
        'income-statement',
        '5-Year Projection'
      )

      // Should have fewer columns (annual periods)
      expect(result.columns.length).toBeLessThan(mockIncomeStatementData.columns.length)
      
      // Should have TTM plus annual periods
      expect(result.columns[0]).toBe('TTM')
      expect(result.columns[1]).toMatch(/2024/)
      
      // Revenue should be aggregated
      const revenueRow = result.rows.find(row => row.name === 'Total Revenue')
      expect(revenueRow).toBeDefined()
      
      // Annual total should be sum of quarters (2500 + 2600 + 2700 + 2800 = 10600)
      expect(revenueRow!.values[1]).toBe(10600)
    })
  })

  describe('Balance Sheet Conversions', () => {
    test('should convert quarterly to monthly for balance sheet', () => {
      const result = timeScaleEngine.convertTimeScale(
        mockBalanceSheetData,
        'Quarterly',
        'Monthly',
        'balance-sheet',
        '5-Year Projection'
      )

      // Should have more columns (monthly periods)
      expect(result.columns.length).toBeGreaterThan(mockBalanceSheetData.columns.length)
      
      // Cash should be interpolated between quarters
      const cashRow = result.rows.find(row => row.name === 'Cash & Cash Equivalents')
      expect(cashRow).toBeDefined()
      
      // Values should be interpolated, not just divided
      // From Q1 5200 to Q2 5400, monthly values should increase gradually
      const monthlyValues = cashRow!.values.slice(1, 4) // First 3 months after TTM
      expect(monthlyValues[0]).toBeLessThan(monthlyValues[1])
      expect(monthlyValues[1]).toBeLessThan(monthlyValues[2])
    })

    test('should convert monthly to quarterly for balance sheet', () => {
      // First convert quarterly to monthly
      const monthlyData = timeScaleEngine.convertTimeScale(
        mockBalanceSheetData,
        'Quarterly',
        'Monthly',
        'balance-sheet',
        '5-Year Projection'
      )

      // Then convert back to quarterly
      const result = timeScaleEngine.convertTimeScale(
        monthlyData,
        'Monthly',
        'Quarterly',
        'balance-sheet',
        '5-Year Projection'
      )

      // Should use end-of-quarter values
      const cashRow = result.rows.find(row => row.name === 'Cash & Cash Equivalents')
      const originalCashRow = mockBalanceSheetData.rows.find(row => row.name === 'Cash & Cash Equivalents')
      
      expect(cashRow).toBeDefined()
      expect(originalCashRow).toBeDefined()
      
      // End-of-quarter values should be approximately preserved
      expect(Math.abs(cashRow!.values[1] - originalCashRow!.values[1])).toBeLessThan(100)
    })

    test('should maintain balance sheet equation', () => {
      const result = timeScaleEngine.convertTimeScale(
        mockBalanceSheetData,
        'Quarterly',
        'Monthly',
        'balance-sheet',
        '5-Year Projection'
      )

      const assetsRow = result.rows.find(row => row.name === 'Total Assets')
      const liabilitiesRow = result.rows.find(row => row.name === 'Total Liabilities')
      const equityRow = result.rows.find(row => row.name === 'Stockholders Equity')

      expect(assetsRow).toBeDefined()
      expect(liabilitiesRow).toBeDefined()
      expect(equityRow).toBeDefined()

      // Check balance sheet equation for each period
      for (let i = 0; i < assetsRow!.values.length; i++) {
        const assets = assetsRow!.values[i]
        const liabilities = liabilitiesRow!.values[i]
        const equity = equityRow!.values[i]
        
        // Assets should equal Liabilities + Equity (within rounding tolerance)
        expect(Math.abs(assets - (liabilities + equity))).toBeLessThan(10)
      }
    })
  })

  describe('Validation', () => {
    test('should validate successful conversion', () => {
      const convertedData = timeScaleEngine.convertTimeScale(
        mockIncomeStatementData,
        'Quarterly',
        'Annual',
        'income-statement',
        '5-Year Projection'
      )

      const validation = timeScaleEngine.validateConversion(
        mockIncomeStatementData,
        convertedData,
        'Quarterly',
        'Annual'
      )

      expect(validation.isValid).toBe(true)
      expect(validation.errors).toHaveLength(0)
    })

    test('should detect validation errors', () => {
      // Create invalid converted data
      const invalidData: FinancialData = {
        ...mockIncomeStatementData,
        rows: mockIncomeStatementData.rows.map(row => ({
          ...row,
          values: row.values.map(val => val * 2) // Double all values
        }))
      }

      const validation = timeScaleEngine.validateConversion(
        mockIncomeStatementData,
        invalidData,
        'Quarterly',
        'Annual'
      )

      expect(validation.isValid).toBe(false)
      expect(validation.errors.length).toBeGreaterThan(0)
    })
  })

  describe('Seasonal Adjustments', () => {
    test('should apply seasonal factors when distributing revenue', () => {
      const result = timeScaleEngine.convertTimeScale(
        mockIncomeStatementData,
        'Annual',
        'Quarterly',
        'income-statement',
        '5-Year Projection'
      )

      const revenueRow = result.rows.find(row => row.name === 'Total Revenue')
      expect(revenueRow).toBeDefined()

      // Quarterly values should not be exactly equal due to seasonality
      const quarterlyValues = revenueRow!.values.slice(1, 5) // Q1-Q4
      const allEqual = quarterlyValues.every(val => val === quarterlyValues[0])
      expect(allEqual).toBe(false)
    })
  })

  describe('Edge Cases', () => {
    test('should handle same time scale conversion', () => {
      const result = timeScaleEngine.convertTimeScale(
        mockIncomeStatementData,
        'Quarterly',
        'Quarterly',
        'income-statement',
        '5-Year Projection'
      )

      expect(result).toEqual(mockIncomeStatementData)
    })

    test('should handle empty data', () => {
      const emptyData: FinancialData = {
        columns: ['TTM'],
        rows: []
      }

      const result = timeScaleEngine.convertTimeScale(
        emptyData,
        'Quarterly',
        'Monthly',
        'income-statement',
        '5-Year Projection'
      )

      expect(result.rows).toHaveLength(0)
      expect(result.columns.length).toBeGreaterThan(1) // Should still generate periods
    })

    test('should handle zero values', () => {
      const zeroData: FinancialData = {
        columns: ['TTM', 'Q1 2024', 'Q2 2024'],
        rows: [{
          name: 'Revenue',
          values: [0, 0, 0],
          isCalculated: false,
          isTotal: false,
          category: 'revenue',
          description: 'Revenue'
        }]
      }

      const result = timeScaleEngine.convertTimeScale(
        zeroData,
        'Quarterly',
        'Monthly',
        'income-statement',
        '5-Year Projection'
      )

      const revenueRow = result.rows.find(row => row.name === 'Revenue')
      expect(revenueRow).toBeDefined()
      expect(revenueRow!.values.every(val => val === 0)).toBe(true)
    })
  })
})

// Manual test function for development
export function runTimeScaleEngineTests() {
  console.log('🧪 Running Time Scale Engine Tests...')
  
  // Test 1: Quarterly to Monthly conversion
  console.log('\n📊 Test 1: Quarterly to Monthly Conversion')
  const monthlyResult = timeScaleEngine.convertTimeScale(
    mockIncomeStatementData,
    'Quarterly',
    'Monthly',
    'income-statement',
    '5-Year Projection'
  )
  
  console.log('Original columns:', mockIncomeStatementData.columns)
  console.log('Converted columns:', monthlyResult.columns.slice(0, 10), '...')
  console.log('Original revenue Q1:', mockIncomeStatementData.rows[0].values[1])
  console.log('Converted revenue (first 3 months):', monthlyResult.rows[0].values.slice(1, 4))
  
  // Test 2: Monthly to Quarterly conversion
  console.log('\n📊 Test 2: Monthly to Quarterly Conversion')
  const quarterlyResult = timeScaleEngine.convertTimeScale(
    monthlyResult,
    'Monthly',
    'Quarterly',
    'income-statement',
    '5-Year Projection'
  )
  
  console.log('Monthly columns count:', monthlyResult.columns.length)
  console.log('Back to quarterly columns:', quarterlyResult.columns)
  console.log('Original Q1 revenue:', mockIncomeStatementData.rows[0].values[1])
  console.log('Round-trip Q1 revenue:', quarterlyResult.rows[0].values[1])
  
  // Test 3: Balance Sheet conversion
  console.log('\n📊 Test 3: Balance Sheet Quarterly to Monthly')
  const balanceSheetMonthly = timeScaleEngine.convertTimeScale(
    mockBalanceSheetData,
    'Quarterly',
    'Monthly',
    'balance-sheet',
    '5-Year Projection'
  )
  
  console.log('Original cash Q1-Q2:', mockBalanceSheetData.rows[0].values.slice(1, 3))
  console.log('Interpolated cash (first 6 months):', balanceSheetMonthly.rows[0].values.slice(1, 7))
  
  // Test 4: Validation
  console.log('\n📊 Test 4: Validation')
  const validation = timeScaleEngine.validateConversion(
    mockIncomeStatementData,
    quarterlyResult,
    'Quarterly',
    'Quarterly'
  )
  
  console.log('Validation result:', validation)
  
  console.log('\n✅ Time Scale Engine Tests Complete!')
}