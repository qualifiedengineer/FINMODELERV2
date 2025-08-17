import { describe, it, expect } from 'vitest'
import { exportToExcel } from '../utils/dataExport'

describe('Excel Export', () => {
  it('should export basic financial data to Excel', () => {
    const testData = {
      columns: ['Line Item', 'Q1 2024', 'Q2 2024', 'Q3 2024'],
      rows: [
        {
          name: 'Revenue',
          values: [1000, 1100, 1200],
          isCalculated: false,
          isTotal: false,
          category: 'revenue'
        },
        {
          name: 'Expenses',
          values: [800, 850, 900],
          isCalculated: false,
          isTotal: false,
          category: 'expenses'
        },
        {
          name: 'Net Income',
          values: [200, 250, 300],
          isCalculated: true,
          isTotal: true,
          category: 'net_income',
          formula: 'Revenue - Expenses'
        }
      ]
    }

    const config = {
      statementType: 'income-statement' as const,
      industry: 'Technology',
      timeScale: 'Quarterly',
      companySize: 'Mid-Market'
    }

    const result = exportToExcel(testData, config, {
      companyName: 'Test Company',
      multiSheet: true,
      includeFormulas: true,
      includeMetadata: true
    })

    expect(result.success).toBe(true)
    expect(result.fileName).toContain('Test_Company')
    expect(result.fileName).toContain('Income_Statement')
    expect(result.fileName.endsWith('.xlsx')).toBe(true)
    expect(result.fileSize).toBeGreaterThan(0)
  })

  it('should handle SaaS business model export', () => {
    const saasData = {
      columns: ['Line Item', 'Jan 2024', 'Feb 2024', 'Mar 2024'],
      rows: [
        {
          name: '1.4 Ending Customers',
          values: [100, 110, 120],
          isCalculated: true,
          isTotal: false,
          category: 'customer_metrics',
          formula: 'Starting Customers + New Customers - Churned Customers'
        },
        {
          name: '3.1 Monthly Recurring Revenue (MRR)',
          values: [10000, 11000, 12000],
          isCalculated: true,
          isTotal: false,
          category: 'revenue',
          formula: 'Ending Customers × Average Subscription Price'
        }
      ]
    }

    const config = {
      statementType: 'saas-business-model' as const,
      industry: 'Technology',
      timeScale: 'Monthly',
      companySize: 'Startup'
    }

    const result = exportToExcel(saasData, config, {
      companyName: 'SaaS Startup',
      multiSheet: true
    })

    expect(result.success).toBe(true)
    expect(result.fileName).toContain('SaaS_Business_Model')
  })

  it('should handle export errors gracefully', () => {
    const invalidData = {
      columns: [],
      rows: []
    }

    const result = exportToExcel(invalidData)

    // Should still succeed even with empty data
    expect(result.success).toBe(true)
  })
})