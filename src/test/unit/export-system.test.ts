import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ExportService } from '../../services/ExportService'
import { ExcelExporter } from '../../services/exporters/ExcelExporter'
import { CSVExporter } from '../../services/exporters/CSVExporter'
import { PDFExporter } from '../../services/exporters/PDFExporter'
import { JSONExporter } from '../../services/exporters/JSONExporter'
import { ExportData, ExportOptions } from '../../types/export'

// Mock the exporters
vi.mock('../../services/exporters/ExcelExporter')
vi.mock('../../services/exporters/CSVExporter')
vi.mock('../../services/exporters/PDFExporter')
vi.mock('../../services/exporters/JSONExporter')

describe('Export System', () => {
  let exportService: ExportService
  let mockExportData: ExportData

  beforeEach(() => {
    exportService = new ExportService()
    
    mockExportData = {
      statementType: 'income-statement',
      columns: ['Jan 2024', 'Feb 2024', 'Mar 2024'],
      rows: [
        {
          name: 'Revenue',
          values: [100000, 110000, 120000],
          isCalculated: false,
          isTotal: false,
          category: 'Revenue',
          description: 'Total revenue'
        },
        {
          name: 'Cost of Goods Sold',
          values: [40000, 44000, 48000],
          isCalculated: false,
          isTotal: false,
          category: 'COGS',
          description: 'Direct costs'
        },
        {
          name: 'Gross Profit',
          values: [60000, 66000, 72000],
          isCalculated: true,
          isTotal: true,
          category: 'Profit',
          formula: 'Revenue - Cost of Goods Sold',
          description: 'Revenue minus COGS'
        }
      ],
      metadata: {
        generatedAt: '2024-01-15T10:00:00Z',
        generatedBy: 'Financial Modeling Tool',
        version: '1.0.0',
        statementType: 'income-statement',
        timeScale: 'Monthly',
        industry: 'Technology',
        companySize: 'Medium',
        periodCount: 3,
        currency: 'USD'
      },
      config: {
        timeScale: 'Monthly',
        industry: 'Technology'
      }
    }
  })

  describe('ExportService', () => {
    it('should create an instance with all exporters', () => {
      expect(exportService).toBeInstanceOf(ExportService)
      expect(exportService.getSupportedFormats()).toEqual(['excel', 'csv', 'pdf', 'json'])
    })

    it('should validate export data', async () => {
      const invalidData = { ...mockExportData, rows: [] }
      const options: ExportOptions = { format: 'excel' }
      
      const result = await exportService.export(invalidData, options)
      
      expect(result.success).toBe(false)
      expect(result.error).toContain('Export data must have rows')
    })

    it('should generate filename when not provided', async () => {
      const mockExcelExporter = vi.mocked(ExcelExporter)
      mockExcelExporter.prototype.export = vi.fn().mockResolvedValue({
        success: true,
        filename: 'test.xlsx'
      })

      const options: ExportOptions = { format: 'excel' }
      await exportService.export(mockExportData, options)

      expect(options.filename).toBeDefined()
      expect(options.filename).toMatch(/income_statement_.*\\.xlsx/)
    })

    it('should route to correct exporter based on format', async () => {
      const mockExcelExporter = vi.mocked(ExcelExporter)
      const mockCSVExporter = vi.mocked(CSVExporter)
      const mockPDFExporter = vi.mocked(PDFExporter)
      const mockJSONExporter = vi.mocked(JSONExporter)

      mockExcelExporter.prototype.export = vi.fn().mockResolvedValue({ success: true })
      mockCSVExporter.prototype.export = vi.fn().mockResolvedValue({ success: true })
      mockPDFExporter.prototype.export = vi.fn().mockResolvedValue({ success: true })
      mockJSONExporter.prototype.export = vi.fn().mockResolvedValue({ success: true })

      await exportService.export(mockExportData, { format: 'excel' })
      expect(mockExcelExporter.prototype.export).toHaveBeenCalled()

      await exportService.export(mockExportData, { format: 'csv' })
      expect(mockCSVExporter.prototype.export).toHaveBeenCalled()

      await exportService.export(mockExportData, { format: 'pdf' })
      expect(mockPDFExporter.prototype.export).toHaveBeenCalled()

      await exportService.export(mockExportData, { format: 'json' })
      expect(mockJSONExporter.prototype.export).toHaveBeenCalled()
    })

    it('should handle unsupported format', async () => {
      const options: ExportOptions = { format: 'xml' as any }
      
      const result = await exportService.export(mockExportData, options)
      
      expect(result.success).toBe(false)
      expect(result.error).toContain('Unsupported export format: xml')
    })

    it('should export multiple formats', async () => {
      const mockExcelExporter = vi.mocked(ExcelExporter)
      const mockCSVExporter = vi.mocked(CSVExporter)

      mockExcelExporter.prototype.export = vi.fn().mockResolvedValue({ 
        success: true, 
        filename: 'test.xlsx' 
      })
      mockCSVExporter.prototype.export = vi.fn().mockResolvedValue({ 
        success: true, 
        filename: 'test.csv' 
      })

      const formats: ExportOptions[] = [
        { format: 'excel' },
        { format: 'csv' }
      ]

      const results = await exportService.exportMultiple(mockExportData, formats)

      expect(results).toHaveLength(2)
      expect(results[0].success).toBe(true)
      expect(results[1].success).toBe(true)
    })

    it('should provide default options for each format', () => {
      const excelDefaults = exportService.getDefaultOptions('excel')
      expect(excelDefaults.includeCharts).toBe(true)
      expect(excelDefaults.orientation).toBe('landscape')

      const csvDefaults = exportService.getDefaultOptions('csv')
      expect(csvDefaults.delimiter).toBe(',')
      expect(csvDefaults.encoding).toBe('utf-8')

      const pdfDefaults = exportService.getDefaultOptions('pdf')
      expect(pdfDefaults.orientation).toBe('landscape')
      expect(pdfDefaults.includeCharts).toBe(true)

      const jsonDefaults = exportService.getDefaultOptions('json')
      expect(jsonDefaults.includeMetadata).toBe(true)
    })
  })

  describe('ExportService.prepareExportData', () => {
    it('should prepare export data correctly', () => {
      const statementType = 'balance-sheet'
      const columns = ['Q1 2024', 'Q2 2024']
      const rows = [
        { name: 'Cash', values: [50000, 60000], isCalculated: false }
      ]
      const config = { timeScale: 'Quarterly' }

      const exportData = ExportService.prepareExportData(
        statementType,
        columns,
        rows,
        config
      )

      expect(exportData.statementType).toBe(statementType)
      expect(exportData.columns).toEqual(columns)
      expect(exportData.rows).toHaveLength(1)
      expect(exportData.rows[0].name).toBe('Cash')
      expect(exportData.metadata.statementType).toBe(statementType)
      expect(exportData.metadata.timeScale).toBe('Quarterly')
      expect(exportData.metadata.periodCount).toBe(2)
      expect(exportData.config).toEqual(config)
    })

    it('should handle missing optional fields', () => {
      const exportData = ExportService.prepareExportData(
        'income-statement',
        ['Jan'],
        [{ name: 'Revenue', values: [1000] }],
        {}
      )

      expect(exportData.rows[0].isCalculated).toBe(false)
      expect(exportData.rows[0].isTotal).toBe(false)
      expect(exportData.rows[0].category).toBe('')
      expect(exportData.metadata.timeScale).toBe('Monthly')
      expect(exportData.metadata.industry).toBe('General')
    })
  })

  describe('Data Validation', () => {
    it('should validate required fields', async () => {
      const invalidData = {
        ...mockExportData,
        statementType: ''
      }

      const result = await exportService.export(invalidData, { format: 'excel' })
      
      expect(result.success).toBe(false)
      expect(result.error).toContain('Statement type is required')
    })

    it('should validate columns', async () => {
      const invalidData = {
        ...mockExportData,
        columns: []
      }

      const result = await exportService.export(invalidData, { format: 'excel' })
      
      expect(result.success).toBe(false)
      expect(result.error).toContain('Export data must have columns')
    })

    it('should validate rows', async () => {
      const invalidData = {
        ...mockExportData,
        rows: []
      }

      const result = await exportService.export(invalidData, { format: 'excel' })
      
      expect(result.success).toBe(false)
      expect(result.error).toContain('Export data must have rows')
    })
  })

  describe('Error Handling', () => {
    it('should handle exporter errors gracefully', async () => {
      const mockExcelExporter = vi.mocked(ExcelExporter)
      mockExcelExporter.prototype.export = vi.fn().mockRejectedValue(
        new Error('Excel export failed')
      )

      const result = await exportService.export(mockExportData, { format: 'excel' })

      expect(result.success).toBe(false)
      expect(result.error).toBe('Excel export failed')
    })

    it('should handle unknown errors', async () => {
      const mockExcelExporter = vi.mocked(ExcelExporter)
      mockExcelExporter.prototype.export = vi.fn().mockRejectedValue('Unknown error')

      const result = await exportService.export(mockExportData, { format: 'excel' })

      expect(result.success).toBe(false)
      expect(result.error).toBe('Unknown export error')
    })
  })

  describe('File Extensions', () => {
    it('should generate correct file extensions', async () => {
      const mockExcelExporter = vi.mocked(ExcelExporter)
      mockExcelExporter.prototype.export = vi.fn().mockResolvedValue({
        success: true,
        filename: 'test.xlsx'
      })

      const options: ExportOptions = { format: 'excel' }
      await exportService.export(mockExportData, options)

      expect(options.filename).toMatch(/\\.xlsx$/)
    })
  })

  describe('Metadata Generation', () => {
    it('should include generation timestamp', () => {
      const exportData = ExportService.prepareExportData(
        'income-statement',
        ['Jan'],
        [{ name: 'Revenue', values: [1000] }],
        {}
      )

      expect(exportData.metadata.generatedAt).toBeDefined()
      expect(new Date(exportData.metadata.generatedAt)).toBeInstanceOf(Date)
    })

    it('should include tool information', () => {
      const exportData = ExportService.prepareExportData(
        'income-statement',
        ['Jan'],
        [{ name: 'Revenue', values: [1000] }],
        {}
      )

      expect(exportData.metadata.generatedBy).toBe('Financial Modeling Tool')
      expect(exportData.metadata.version).toBe('1.0.0')
      expect(exportData.metadata.currency).toBe('USD')
    })
  })
})