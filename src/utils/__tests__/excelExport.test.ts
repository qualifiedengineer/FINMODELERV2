import { describe, it, expect } from 'vitest'
import { exportToExcel } from '../dataExport'
import { AppConfig } from '../../components/FinanceApp'

describe('Excel Export', () => {
  const mockData = {
    columns: ['TTM', '2024', '2025', '2026'],
    rows: [
      {
        name: 'Total Revenue',
        values: [1000, 1100, 1200, 1300],
        isCalculated: false,
        isTotal: true,
        category: 'revenue',
        description: 'Total company revenue'
      },
      {
        name: 'Gross Profit',
        values: [600, 660, 720, 780],
        isCalculated: true,
        isTotal: false,
        category: 'profit',
        formula: 'Total Revenue - Total COGS',
        description: 'Revenue minus cost of goods sold'
      }
    ]
  }

  const mockConfig: AppConfig = {
    statementType: 'income-statement',
    industry: 'Technology',
    timeScale: 'Annual',
    companySize: 'Mid-Market'
  }

  it('should export Excel file successfully', () => {
    const result = exportToExcel(mockData, mockConfig, {
      multiSheet: true,
      preserveFormulas: true,
      autoSizeColumns: true,
      highlightCalculatedFields: true
    })

    expect(result.success).toBe(true)
    expect(result.fileName).toContain('.xlsx')
    expect(result.fileName).toContain('Income_Statement')
    expect(result.fileSize).toBeGreaterThan(0)
    // downloadUrl might be undefined in test environment, that's ok
  })

  it('should handle SaaS business model export', () => {
    const saasConfig: AppConfig = {
      statementType: 'saas-business-model',
      industry: 'Technology',
      timeScale: 'Monthly',
      companySize: 'Startup'
    }

    const saasData = {
      columns: ['Jan 2024', 'Feb 2024', 'Mar 2024'],
      rows: [
        {
          name: 'Ending Customers',
          values: [100, 110, 120],
          isCalculated: true,
          isTotal: false,
          category: 'customer_metrics',
          formula: 'Starting Customers + New Customers - Churned Customers'
        },
        {
          name: 'MRR',
          values: [10000, 11000, 12000],
          isCalculated: true,
          isTotal: false,
          category: 'revenue',
          formula: 'Ending Customers × Average Subscription Price'
        }
      ]
    }

    const result = exportToExcel(saasData, saasConfig)

    expect(result.success).toBe(true)
    expect(result.fileName).toContain('SaaS_Business_Model')
  })

  it('should handle export errors gracefully', () => {
    const invalidData = {
      columns: [],
      rows: []
    }

    const result = exportToExcel(invalidData, mockConfig)

    // Should still succeed even with empty data
    expect(result.success).toBe(true)
  })
})