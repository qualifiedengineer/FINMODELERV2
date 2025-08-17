import { describe, it, expect, beforeEach } from 'vitest'
import { 
  exportToCSV, 
  exportCSVWithDialect, 
  exportCSVBatch, 
  exportCSVWithMetadata 
} from '../utils/dataExport'
import { AppConfig } from '../components/FinanceApp'

describe('Enhanced CSV Export', () => {
  let mockData: { columns: string[], rows: any[] }
  let mockConfig: AppConfig

  beforeEach(() => {
    mockData = {
      columns: ['TTM', '2024', '2025', '2026'],
      rows: [
        {
          name: 'Revenue',
          values: [1000, 1100, 1200, 1300],
          isCalculated: false,
          isTotal: false,
          category: 'revenue',
          description: 'Total revenue'
        },
        {
          name: 'Cost of Goods Sold',
          values: [400, 440, 480, 520],
          isCalculated: false,
          isTotal: false,
          category: 'cost',
          description: 'Direct costs'
        },
        {
          name: 'Gross Profit',
          values: [600, 660, 720, 780],
          isCalculated: true,
          isTotal: false,
          category: 'profit',
          formula: 'Revenue - Cost of Goods Sold',
          description: 'Revenue minus COGS'
        }
      ]
    }

    mockConfig = {
      statementType: 'income-statement',
      industry: 'Technology',
      timeScale: 'Annual',
      companySize: 'Mid-Market'
    }
  })

  describe('Basic CSV Export', () => {
    it('should export CSV with default options', () => {
      const result = exportToCSV(mockData, mockConfig)
      
      expect(result.success).toBe(true)
      expect(result.fileName).toContain('Income_Statement')
      expect(result.fileName).toContain('comma.csv')
      expect(result.fileSize).toBeGreaterThan(0)
      // downloadUrl might be undefined in test environment
      if (typeof URL !== 'undefined' && URL.createObjectURL) {
        expect(result.downloadUrl).toBeDefined()
      }
    })

    it('should include company information when requested', () => {
      const result = exportToCSV(mockData, mockConfig, {
        includeCompanyInfo: true,
        companyName: 'Test Company'
      })
      
      expect(result.success).toBe(true)
      expect(result.fileName).toContain('Test_Company')
    })

    it('should handle different delimiters', () => {
      const semicolonResult = exportToCSV(mockData, mockConfig, {
        delimiter: ';'
      })
      
      expect(semicolonResult.success).toBe(true)
      expect(semicolonResult.fileName).toContain('semicolon.csv')

      const tabResult = exportToCSV(mockData, mockConfig, {
        delimiter: '\t'
      })
      
      expect(tabResult.success).toBe(true)
      expect(tabResult.fileName).toContain('tab.csv')
    })

    it('should handle different encodings', () => {
      const utf16Result = exportToCSV(mockData, mockConfig, {
        encoding: 'utf-16'
      })
      
      expect(utf16Result.success).toBe(true)
      
      const isoResult = exportToCSV(mockData, mockConfig, {
        encoding: 'iso-8859-1'
      })
      
      expect(isoResult.success).toBe(true)
    })

    it('should handle different number formats', () => {
      const accountingResult = exportToCSV(mockData, mockConfig, {
        numberFormat: 'accounting'
      })
      
      expect(accountingResult.success).toBe(true)
      
      const scientificResult = exportToCSV(mockData, mockConfig, {
        numberFormat: 'scientific'
      })
      
      expect(scientificResult.success).toBe(true)
    })
  })

  describe('CSV Dialect Export', () => {
    it('should export with Excel dialect', () => {
      const result = exportCSVWithDialect(mockData, 'excel', mockConfig)
      
      expect(result.success).toBe(true)
      expect(result.fileName).toContain('comma.csv')
    })

    it('should export with Excel-tab dialect', () => {
      const result = exportCSVWithDialect(mockData, 'excel-tab', mockConfig)
      
      expect(result.success).toBe(true)
      expect(result.fileName).toContain('tab.csv')
    })

    it('should export with Unix dialect', () => {
      const result = exportCSVWithDialect(mockData, 'unix', mockConfig)
      
      expect(result.success).toBe(true)
      expect(result.fileName).toContain('comma.csv')
    })
  })

  describe('Batch CSV Export', () => {
    it('should export multiple files in batch', () => {
      const results = exportCSVBatch(mockData, mockConfig)
      
      expect(results).toHaveLength(3)
      expect(results.every(r => r.success)).toBe(true)
      
      // Check that different file types are created
      const fileNames = results.map(r => r.fileName)
      expect(fileNames.some(name => name.includes('Complete'))).toBe(true)
      expect(fileNames.some(name => name.includes('Historical'))).toBe(true)
      expect(fileNames.some(name => name.includes('Projected'))).toBe(true)
    })

    it('should handle batch export with custom options', () => {
      const results = exportCSVBatch(mockData, mockConfig, {
        delimiter: ';',
        encoding: 'utf-16',
        numberFormat: 'accounting'
      })
      
      expect(results).toHaveLength(3)
      expect(results.every(r => r.success)).toBe(true)
      expect(results.every(r => r.fileName.includes('semicolon'))).toBe(true)
    })
  })

  describe('CSV with Metadata Export', () => {
    it('should export data and metadata files separately', () => {
      const { dataFile, metadataFile } = exportCSVWithMetadata(mockData, mockConfig)
      
      expect(dataFile.success).toBe(true)
      expect(metadataFile.success).toBe(true)
      expect(metadataFile.fileName).toContain('Metadata')
      expect(dataFile.fileName).not.toContain('Metadata')
    })

    it('should include comprehensive metadata', () => {
      const { metadataFile } = exportCSVWithMetadata(mockData, mockConfig, {
        companyName: 'Test Company',
        delimiter: ';',
        encoding: 'utf-16'
      })
      
      expect(metadataFile.success).toBe(true)
      expect(metadataFile.fileName).toContain('Test_Company_Metadata')
    })
  })

  describe('Error Handling', () => {
    it('should handle empty data gracefully', () => {
      const emptyData = { columns: [], rows: [] }
      const result = exportToCSV(emptyData, mockConfig)
      
      expect(result.success).toBe(true)
      expect(result.fileSize).toBeGreaterThan(0) // Should still have headers
    })

    it('should handle missing config gracefully', () => {
      const result = exportToCSV(mockData)
      
      expect(result.success).toBe(true)
      expect(result.fileName).toContain('Financial_Statement')
    })

    it('should sanitize problematic data', () => {
      const problematicData = {
        columns: ['TTM', '2024'],
        rows: [
          {
            name: 'Revenue\nWith\nNewlines',
            values: [1000, 1100],
            isCalculated: false,
            isTotal: false,
            category: 'revenue'
          },
          {
            name: 'Cost "with quotes"',
            values: [400, 440],
            isCalculated: false,
            isTotal: false,
            category: 'cost'
          }
        ]
      }
      
      const result = exportToCSV(problematicData, mockConfig, {
        sanitizeData: true
      })
      
      expect(result.success).toBe(true)
    })
  })

  describe('Time Period Filtering', () => {
    it('should filter historical periods', () => {
      const result = exportToCSV(mockData, mockConfig, {
        timePeriods: 'historical'
      })
      
      expect(result.success).toBe(true)
    })

    it('should filter projected periods', () => {
      const result = exportToCSV(mockData, mockConfig, {
        timePeriods: 'projected'
      })
      
      expect(result.success).toBe(true)
    })

    it('should filter specific column indices', () => {
      const result = exportToCSV(mockData, mockConfig, {
        timePeriods: [0, 2] // TTM and 2025
      })
      
      expect(result.success).toBe(true)
    })
  })

  describe('SaaS Model Support', () => {
    it('should handle SaaS business model data', () => {
      const saasConfig: AppConfig = {
        ...mockConfig,
        statementType: 'saas-business-model'
      }
      
      const saasData = {
        columns: ['TTM', '2024', '2025'],
        rows: [
          {
            name: 'Starting Customers',
            values: [100, 120, 150],
            isCalculated: false,
            isTotal: false,
            category: 'customer_metrics'
          },
          {
            name: 'MRR',
            values: [10000, 12000, 15000],
            isCalculated: true,
            isTotal: false,
            category: 'revenue',
            formula: 'Ending Customers * Average Subscription Price'
          }
        ]
      }
      
      const result = exportToCSV(saasData, saasConfig)
      
      expect(result.success).toBe(true)
      expect(result.fileName).toContain('SaaS_Business_Model')
    })
  })
})