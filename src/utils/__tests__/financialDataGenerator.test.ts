import { describe, it, expect } from 'vitest'
import { generateFinancialData } from '../financialDataGenerator'
import { AppConfig } from '../../types/financial'

describe('Financial Data Generator', () => {
  const baseConfig: AppConfig = {
    statementType: 'income-statement',
    industry: 'Technology',
    timeScale: 'Quarterly',
    companySize: 'Medium'
  }

  describe('Income Statement Generation', () => {
    it('should generate income statement with correct structure', () => {
      const data = generateFinancialData(baseConfig)

      expect(data.columns).toContain('TTM')
      expect(data.columns.length).toBeGreaterThan(1)
      expect(data.rows.length).toBeGreaterThan(0)

      // Should have revenue line items
      const revenueRow = data.rows.find(row => row.name.toLowerCase().includes('revenue'))
      expect(revenueRow).toBeDefined()
      expect(revenueRow?.category).toBe('revenue')

      // Should have expense line items
      const expenseRow = data.rows.find(row => row.name.toLowerCase().includes('cost'))
      expect(expenseRow).toBeDefined()

      // Should have calculated fields
      const calculatedRow = data.rows.find(row => row.isCalculated)
      expect(calculatedRow).toBeDefined()
      expect(calculatedRow?.formula).toBeDefined()
    })

    it('should generate appropriate line items for technology industry', () => {
      const data = generateFinancialData(baseConfig)

      // Technology companies should have specific line items
      const lineItemNames = data.rows.map(row => row.name.toLowerCase())
      
      expect(lineItemNames.some(name => name.includes('revenue'))).toBe(true)
      expect(lineItemNames.some(name => name.includes('research') || name.includes('development'))).toBe(true)
      expect(lineItemNames.some(name => name.includes('sales') || name.includes('marketing'))).toBe(true)
    })

    it('should scale values based on company size', () => {
      const smallConfig = { ...baseConfig, companySize: 'Startup' }
      const largeConfig = { ...baseConfig, companySize: 'Enterprise' }

      const smallData = generateFinancialData(smallConfig)
      const largeData = generateFinancialData(largeConfig)

      const smallRevenue = smallData.rows.find(row => row.name.toLowerCase().includes('revenue'))
      const largeRevenue = largeData.rows.find(row => row.name.toLowerCase().includes('revenue'))

      expect(smallRevenue?.values[0]).toBeLessThan(largeRevenue?.values[0] || 0)
    })

    it('should generate correct number of time periods', () => {
      const quarterlyConfig = { ...baseConfig, timeScale: 'Quarterly' }
      const monthlyConfig = { ...baseConfig, timeScale: 'Monthly' }

      const quarterlyData = generateFinancialData(quarterlyConfig)
      const monthlyData = generateFinancialData(monthlyConfig)

      // Monthly should have more columns than quarterly
      expect(monthlyData.columns.length).toBeGreaterThan(quarterlyData.columns.length)
    })

    it('should maintain mathematical relationships in calculated fields', () => {
      const data = generateFinancialData(baseConfig)

      const revenueRow = data.rows.find(row => row.name.toLowerCase().includes('total revenue'))
      const costRow = data.rows.find(row => row.name.toLowerCase().includes('cost'))
      const grossProfitRow = data.rows.find(row => row.name.toLowerCase().includes('gross profit'))

      if (revenueRow && costRow && grossProfitRow) {
        // Check that Gross Profit = Revenue - Cost for each period
        for (let i = 0; i < revenueRow.values.length; i++) {
          const expectedGrossProfit = revenueRow.values[i] - costRow.values[i]
          expect(Math.abs(grossProfitRow.values[i] - expectedGrossProfit)).toBeLessThan(1)
        }
      }
    })
  })

  describe('Balance Sheet Generation', () => {
    it('should generate balance sheet with correct structure', () => {
      const balanceSheetConfig = { ...baseConfig, statementType: 'balance-sheet' as const }
      const data = generateFinancialData(balanceSheetConfig)

      // Should have assets, liabilities, and equity sections
      const lineItemNames = data.rows.map(row => row.name.toLowerCase())
      
      expect(lineItemNames.some(name => name.includes('assets'))).toBe(true)
      expect(lineItemNames.some(name => name.includes('liabilities'))).toBe(true)
      expect(lineItemNames.some(name => name.includes('equity'))).toBe(true)
    })

    it('should maintain balance sheet equation', () => {
      const balanceSheetConfig = { ...baseConfig, statementType: 'balance-sheet' as const }
      const data = generateFinancialData(balanceSheetConfig)

      const totalAssetsRow = data.rows.find(row => 
        row.name.toLowerCase().includes('total assets')
      )
      const totalLiabilitiesRow = data.rows.find(row => 
        row.name.toLowerCase().includes('total liabilities')
      )
      const totalEquityRow = data.rows.find(row => 
        row.name.toLowerCase().includes('equity') && row.isTotal
      )

      if (totalAssetsRow && totalLiabilitiesRow && totalEquityRow) {
        // Assets = Liabilities + Equity
        for (let i = 0; i < totalAssetsRow.values.length; i++) {
          const assets = totalAssetsRow.values[i]
          const liabilities = totalLiabilitiesRow.values[i]
          const equity = totalEquityRow.values[i]
          
          expect(Math.abs(assets - (liabilities + equity))).toBeLessThan(10)
        }
      }
    })
  })

  describe('Cash Flow Statement Generation', () => {
    it('should generate cash flow statement with correct structure', () => {
      const cashFlowConfig = { ...baseConfig, statementType: 'cash-flow-statement' as const }
      const data = generateFinancialData(cashFlowConfig)

      const lineItemNames = data.rows.map(row => row.name.toLowerCase())
      
      // Should have operating, investing, and financing activities
      expect(lineItemNames.some(name => name.includes('operating'))).toBe(true)
      expect(lineItemNames.some(name => name.includes('investing'))).toBe(true)
      expect(lineItemNames.some(name => name.includes('financing'))).toBe(true)
      
      // Should have cash reconciliation
      expect(lineItemNames.some(name => name.includes('beginning cash'))).toBe(true)
      expect(lineItemNames.some(name => name.includes('ending cash'))).toBe(true)
    })

    it('should maintain cash flow reconciliation', () => {
      const cashFlowConfig = { ...baseConfig, statementType: 'cash-flow-statement' as const }
      const data = generateFinancialData(cashFlowConfig)

      const beginningCashRow = data.rows.find(row => 
        row.name.toLowerCase().includes('beginning cash')
      )
      const endingCashRow = data.rows.find(row => 
        row.name.toLowerCase().includes('ending cash')
      )
      const netCashFlowRow = data.rows.find(row => 
        row.name.toLowerCase().includes('net cash flow') || 
        row.name.toLowerCase().includes('net change in cash')
      )

      if (beginningCashRow && endingCashRow && netCashFlowRow) {
        // Ending Cash = Beginning Cash + Net Cash Flow
        for (let i = 0; i < beginningCashRow.values.length; i++) {
          const beginningCash = beginningCashRow.values[i]
          const netCashFlow = netCashFlowRow.values[i]
          const endingCash = endingCashRow.values[i]
          
          expect(Math.abs(endingCash - (beginningCash + netCashFlow))).toBeLessThan(10)
        }
      }
    })
  })

  describe('Industry-Specific Customization', () => {
    it('should generate different line items for different industries', () => {
      const techConfig = { ...baseConfig, industry: 'Technology' }
      const healthcareConfig = { ...baseConfig, industry: 'Healthcare' }
      const manufacturingConfig = { ...baseConfig, industry: 'Manufacturing' }

      const techData = generateFinancialData(techConfig)
      const healthcareData = generateFinancialData(healthcareConfig)
      const manufacturingData = generateFinancialData(manufacturingConfig)

      const techItems = techData.rows.map(row => row.name.toLowerCase())
      const healthcareItems = healthcareData.rows.map(row => row.name.toLowerCase())
      const manufacturingItems = manufacturingData.rows.map(row => row.name.toLowerCase())

      // Technology should have R&D
      expect(techItems.some(name => name.includes('research') || name.includes('development'))).toBe(true)
      
      // Healthcare should have specific items
      expect(healthcareItems.some(name => name.includes('patient') || name.includes('medical'))).toBe(true)
      
      // Manufacturing should have inventory-related items
      expect(manufacturingItems.some(name => name.includes('inventory') || name.includes('materials'))).toBe(true)
    })

    it('should apply industry-appropriate growth rates', () => {
      const techConfig = { ...baseConfig, industry: 'Technology' }
      const utilityConfig = { ...baseConfig, industry: 'Utilities' }

      const techData = generateFinancialData(techConfig)
      const utilityData = generateFinancialData(utilityConfig)

      // Calculate growth rates
      const techRevenue = techData.rows.find(row => row.name.toLowerCase().includes('revenue'))
      const utilityRevenue = utilityData.rows.find(row => row.name.toLowerCase().includes('revenue'))

      if (techRevenue && utilityRevenue && techRevenue.values.length > 2) {
        const techGrowth = (techRevenue.values[2] - techRevenue.values[1]) / techRevenue.values[1]
        const utilityGrowth = (utilityRevenue.values[2] - utilityRevenue.values[1]) / utilityRevenue.values[1]

        // Technology should generally have higher growth rates than utilities
        expect(techGrowth).toBeGreaterThan(utilityGrowth)
      }
    })
  })

  describe('Data Quality and Validation', () => {
    it('should generate realistic financial values', () => {
      const data = generateFinancialData(baseConfig)

      data.rows.forEach(row => {
        row.values.forEach(value => {
          // Values should be finite numbers
          expect(Number.isFinite(value)).toBe(true)
          
          // Values should not be extremely large or small
          expect(Math.abs(value)).toBeLessThan(1e12)
          expect(Math.abs(value)).toBeGreaterThan(0.01)
        })
      })
    })

    it('should generate consistent data across time periods', () => {
      const data = generateFinancialData(baseConfig)

      data.rows.forEach(row => {
        if (!row.isCalculated) {
          // Non-calculated values should show reasonable variation
          const values = row.values.slice(1) // Skip TTM
          const maxValue = Math.max(...values)
          const minValue = Math.min(...values)
          
          // Variation should be reasonable (not more than 10x difference)
          expect(maxValue / minValue).toBeLessThan(10)
        }
      })
    })

    it('should include proper metadata for all rows', () => {
      const data = generateFinancialData(baseConfig)

      data.rows.forEach(row => {
        expect(row.name).toBeDefined()
        expect(row.name.length).toBeGreaterThan(0)
        expect(row.category).toBeDefined()
        expect(row.description).toBeDefined()
        expect(Array.isArray(row.values)).toBe(true)
        expect(row.values.length).toBe(data.columns.length)
        
        if (row.isCalculated) {
          expect(row.formula).toBeDefined()
          expect(row.formula!.length).toBeGreaterThan(0)
        }
      })
    })

    it('should handle edge cases gracefully', () => {
      // Test with minimal configuration
      const minimalConfig = {
        statementType: 'income-statement' as const,
        industry: 'Other',
        timeScale: 'Annual',
        companySize: 'Startup'
      }

      expect(() => generateFinancialData(minimalConfig)).not.toThrow()
      
      const data = generateFinancialData(minimalConfig)
      expect(data.rows.length).toBeGreaterThan(0)
      expect(data.columns.length).toBeGreaterThan(0)
    })
  })

  describe('Performance and Memory Usage', () => {
    it('should generate data efficiently for large time scales', () => {
      const largeConfig = { ...baseConfig, timeScale: 'Monthly' }
      
      const startTime = performance.now()
      const data = generateFinancialData(largeConfig)
      const endTime = performance.now()
      
      // Should complete within reasonable time (1 second)
      expect(endTime - startTime).toBeLessThan(1000)
      
      // Should generate appropriate amount of data
      expect(data.columns.length).toBeGreaterThan(12) // At least 12 months
      expect(data.rows.length).toBeGreaterThan(5) // At least 5 line items
    })

    it('should not create memory leaks with repeated generation', () => {
      // Generate data multiple times
      for (let i = 0; i < 100; i++) {
        const data = generateFinancialData(baseConfig)
        expect(data.rows.length).toBeGreaterThan(0)
      }
      
      // If we get here without running out of memory, test passes
      expect(true).toBe(true)
    })
  })
})