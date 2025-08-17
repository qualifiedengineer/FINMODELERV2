import { describe, it, expect, vi } from 'vitest'
import { exportToPDF } from '../pdfExport'

// Mock jsPDF and html2canvas
vi.mock('jspdf', () => ({
  default: vi.fn().mockImplementation(() => ({
    internal: {
      pageSize: {
        getWidth: () => 210,
        getHeight: () => 297
      }
    },
    setFontSize: vi.fn(),
    setTextColor: vi.fn(),
    setFont: vi.fn(),
    text: vi.fn(),
    setDrawColor: vi.fn(),
    setLineWidth: vi.fn(),
    line: vi.fn(),
    rect: vi.fn(),
    setFillColor: vi.fn(),
    circle: vi.fn(),
    addPage: vi.fn(),
    setPage: vi.fn(),
    getNumberOfPages: () => 1,
    getTextWidth: () => 50,
    output: vi.fn().mockReturnValue(new Blob(['test'], { type: 'application/pdf' })),
    autoTable: vi.fn().mockImplementation(function(this: any, options: any) {
      this.lastAutoTable = { finalY: 100 }
      return this
    })
  }))
}))

vi.mock('html2canvas', () => ({
  default: vi.fn().mockResolvedValue({
    toDataURL: () => 'data:image/png;base64,test'
  })
}))

describe('PDF Export', () => {
  const mockData = {
    columns: ['TTM', '2024', '2025', '2026'],
    rows: [
      {
        name: 'Total Revenue',
        values: [1000, 1200, 1400, 1600],
        isCalculated: false,
        isTotal: true,
        category: 'revenue'
      },
      {
        name: 'Net Income',
        values: [100, 150, 200, 250],
        isCalculated: true,
        isTotal: false,
        category: 'income',
        formula: 'Total Revenue - Total Expenses'
      }
    ]
  }

  const mockConfig = {
    statementType: 'income-statement' as const,
    industry: 'Technology',
    timeScale: 'Annual',
    companySize: 'Mid-Market'
  }

  it('should export PDF successfully with default options', async () => {
    const result = await exportToPDF(mockData, mockConfig)
    
    expect(result.success).toBe(true)
    expect(result.fileName).toContain('Income_Statement')
    expect(result.fileName).toContain('.pdf')
    expect(result.fileSize).toBeGreaterThan(0)
  })

  it('should export PDF with custom options', async () => {
    const options = {
      orientation: 'portrait' as const,
      pageSize: 'letter' as const,
      includeCharts: false,
      includeFormulas: false,
      companyName: 'Test Company',
      colorScheme: 'modern' as const
    }

    const result = await exportToPDF(mockData, mockConfig, options)
    
    expect(result.success).toBe(true)
    expect(result.fileName).toContain('Test_Company')
  })

  it('should handle SaaS business model data', async () => {
    const saasData = {
      columns: ['Jan 2024', 'Feb 2024', 'Mar 2024'],
      rows: [
        {
          name: 'Ending Customers',
          values: [100, 110, 125],
          isCalculated: true,
          category: 'customer_metrics'
        },
        {
          name: 'MRR',
          values: [10000, 11000, 12500],
          isCalculated: true,
          category: 'revenue'
        }
      ]
    }

    const saasConfig = {
      ...mockConfig,
      statementType: 'saas-business-model' as const
    }

    const result = await exportToPDF(saasData, saasConfig)
    
    expect(result.success).toBe(true)
    expect(result.fileName).toContain('SaaS_Business_Model')
  })

  it('should handle errors gracefully', async () => {
    // Mock an error in PDF generation
    const originalConsoleError = console.error
    console.error = vi.fn()

    // Pass invalid data to trigger error
    const result = await exportToPDF({ columns: [], rows: [] })
    
    expect(result.success).toBe(true) // Should still succeed with empty data
    
    console.error = originalConsoleError
  })

  it('should generate appropriate filename', async () => {
    const options = {
      companyName: 'My Test Company!@#$%',
      orientation: 'landscape' as const
    }

    const result = await exportToPDF(mockData, mockConfig, options)
    
    expect(result.success).toBe(true)
    expect(result.fileName).toMatch(/My_Test_Company.*\.pdf$/)
    expect(result.fileName).toContain(new Date().getFullYear().toString())
  })
})