import { describe, it, expect } from 'vitest'
import { detectFieldType, convertToFieldType } from '../utils/fieldTypeDetection'
import { categorizeField } from '../utils/fieldCategorization'
import { exportToCSV, exportToJSON } from '../utils/dataExport'

describe('Import/Export Functionality', () => {
  describe('Field Type Detection', () => {
    it('should detect currency fields correctly', () => {
      const values = ['$1,000.00', '$2,500.50', '$3,000.00']
      const result = detectFieldType(values, 'Revenue')
      
      expect(result.type).toBe('currency')
      expect(result.confidence).toBeGreaterThan(0.7)
    })

    it('should detect date fields correctly', () => {
      const values = ['2024-01-01', '2024-02-01', '2024-03-01']
      const result = detectFieldType(values, 'Date')
      
      expect(result.type).toBe('date')
      expect(result.confidence).toBeGreaterThan(0.7)
    })

    it('should detect percentage fields correctly', () => {
      const values = ['25.5%', '30.0%', '15.2%']
      const result = detectFieldType(values, 'Growth Rate')
      
      expect(result.type).toBe('percentage')
      expect(result.confidence).toBeGreaterThan(0.7)
    })
  })

  describe('Field Categorization', () => {
    it('should categorize revenue fields correctly', () => {
      const result = categorizeField('Total Revenue', 'currency', [1000000, 1100000, 1200000])
      
      expect(result.category).toBe('revenue')
      expect(result.confidence).toBeGreaterThan(0.8)
    })

    it('should categorize expense fields correctly', () => {
      const result = categorizeField('Operating Expenses', 'currency', [-500000, -550000, -600000])
      
      expect(result.category).toBe('expense')
      expect(result.confidence).toBeGreaterThan(0.8)
    })

    it('should categorize asset fields correctly', () => {
      const result = categorizeField('Cash and Cash Equivalents', 'currency', [500000, 600000, 700000])
      
      expect(result.category).toBe('asset')
      expect(result.confidence).toBeGreaterThan(0.8)
    })
  })

  describe('Data Conversion', () => {
    it('should convert currency values correctly', () => {
      expect(convertToFieldType('$1,000.00', 'currency')).toBe(1000)
      expect(convertToFieldType('($500.00)', 'currency')).toBe(-500)
      expect(convertToFieldType('1,234.56 USD', 'currency')).toBe(1234.56)
    })

    it('should convert percentage values correctly', () => {
      expect(convertToFieldType('25%', 'percentage')).toBe(0.25)
      expect(convertToFieldType('0.15', 'percentage')).toBe(0.15)
      expect(convertToFieldType('150', 'percentage')).toBe(1.5)
    })

    it('should convert decimal values correctly', () => {
      expect(convertToFieldType('1,234.56', 'decimal')).toBe(1234.56)
      expect(convertToFieldType('1234', 'decimal')).toBe(1234)
      expect(convertToFieldType('-500.25', 'decimal')).toBe(-500.25)
    })
  })

  describe('Data Export', () => {
    const sampleData = {
      columns: ['Line Item', '2024', '2025', '2026'],
      rows: [
        {
          name: 'Total Revenue',
          values: [1000000, 1100000, 1200000],
          isCalculated: false,
          isTotal: true,
          category: 'revenue',
          description: 'Total company revenue'
        },
        {
          name: 'Operating Expenses',
          values: [-500000, -550000, -600000],
          isCalculated: false,
          isTotal: false,
          category: 'expense',
          description: 'Total operating expenses'
        }
      ]
    }

    it('should export to CSV format correctly', () => {
      const result = exportToCSV(sampleData)
      
      if (!result.success) {
        console.log('CSV Export Error:', result.error)
      }
      
      expect(result.success).toBe(true)
      expect(result.fileName).toMatch(/\.csv$/)
      expect(result.fileSize).toBeGreaterThan(0)
    })

    it('should export to JSON format correctly', () => {
      const result = exportToJSON(sampleData)
      
      if (!result.success) {
        console.log('JSON Export Error:', result.error)
      }
      
      expect(result.success).toBe(true)
      expect(result.fileName).toMatch(/\.json$/)
      expect(result.fileSize).toBeGreaterThan(0)
    })

    it('should include metadata when requested', () => {
      const result = exportToJSON(sampleData, { includeMetadata: true })
      
      expect(result.success).toBe(true)
      expect(result.fileSize).toBeGreaterThan(0)
    })
  })
})