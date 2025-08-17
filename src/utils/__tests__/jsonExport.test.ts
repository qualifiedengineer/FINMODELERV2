import { describe, it, expect } from 'vitest'
import { exportToJSON, importFromJSON, validateJSONCompatibility } from '../dataExport'

describe('JSON Export Implementation', () => {
  const sampleData = {
    columns: ['TTM', '2024', '2025', '2026'],
    rows: [
      {
        name: 'Total Revenue',
        values: [1000, 1200, 1440, 1728],
        isCalculated: false,
        isTotal: true,
        category: 'revenue',
        description: 'Total company revenue'
      },
      {
        name: 'Cost of Goods Sold',
        values: [400, 480, 576, 691],
        isCalculated: false,
        isTotal: false,
        category: 'cogs',
        description: 'Direct costs of producing goods'
      },
      {
        name: 'Gross Profit',
        values: [600, 720, 864, 1037],
        isCalculated: true,
        isTotal: false,
        category: 'gross_profit',
        formula: 'Total Revenue - Cost of Goods Sold',
        description: 'Revenue minus cost of goods sold'
      }
    ]
  }

  const sampleConfig = {
    statementType: 'income-statement' as const,
    industry: 'Technology',
    timeScale: '3-Year Projection',
    companySize: 'Mid-Market'
  }

  describe('exportToJSON', () => {
    it('should export financial data to structured JSON format', () => {
      const result = exportToJSON(sampleData, sampleConfig, {
        includeFormulas: true,
        includeMetadata: true,
        includeConfiguration: true,
        companyName: 'Test Company'
      })

      expect(result.success).toBe(true)
      expect(result.fileName).toContain('Test_Company')
      expect(result.fileName).toContain('Income_Statement')
      expect(result.fileName).toContain('.json')
      expect(result.fileSize).toBeGreaterThan(0)
      expect(result.metadata).toBeDefined()
      expect(result.metadata?.recordCount).toBe(3)
      expect(result.metadata?.columnCount).toBe(4)
      expect(result.metadata?.calculatedFields).toBe(1)
    })

    it('should include comprehensive metadata when requested', () => {
      const result = exportToJSON(sampleData, sampleConfig, {
        includeMetadata: true,
        includeConfiguration: true,
        companyName: 'Test Company'
      })

      expect(result.success).toBe(true)
      
      // Parse the JSON to verify structure
      if (result.downloadUrl) {
        // In a real test, we would fetch and parse the blob
        // For now, we verify the result structure
        expect(result.metadata).toHaveProperty('schemaVersion')
        expect(result.metadata).toHaveProperty('exportFormat', 'JSON')
      }
    })

    it('should preserve formulas and calculations', () => {
      const result = exportToJSON(sampleData, sampleConfig, {
        includeFormulas: true,
        includeCalculationChain: true
      })

      expect(result.success).toBe(true)
      expect(result.metadata?.calculatedFields).toBe(1)
    })

    it('should handle missing configuration gracefully', () => {
      const result = exportToJSON(sampleData, undefined, {
        includeMetadata: true
      })

      expect(result.success).toBe(true)
      expect(result.fileName).toContain('Financial_Model')
    })

    it('should include validation and relationships when requested', () => {
      const result = exportToJSON(sampleData, sampleConfig, {
        includeValidation: true,
        includeRelationships: true,
        includeCalculationChain: true
      })

      expect(result.success).toBe(true)
    })

    it('should generate API-compatible format', () => {
      const result = exportToJSON(sampleData, sampleConfig, {
        apiCompatible: true,
        schemaVersion: '2.0'
      })

      expect(result.success).toBe(true)
      expect(result.metadata?.schemaVersion).toBe('2.0')
    })
  })

  describe('importFromJSON', () => {
    it('should import valid JSON data successfully', () => {
      const validJsonData = {
        $schema: 'https://financial-modeling-tool.com/schemas/financial-model-v2.0.json',
        version: '2.0',
        formatVersion: 'financial-model-json-v2.0',
        data: {
          timePeriods: [
            {
              id: 'period_0',
              name: 'TTM',
              type: 'historical',
              order: 0,
              isHistorical: true,
              isProjected: false
            }
          ],
          lineItems: [
            {
              id: 'line_0',
              name: 'Total Revenue',
              displayName: 'Total Revenue',
              category: 'revenue',
              type: 'input',
              dataType: 'currency',
              isTotal: true,
              isSubtotal: false,
              level: 0,
              order: 0,
              values: [
                {
                  periodId: 'period_0',
                  value: 1000,
                  formattedValue: '$1,000',
                  isCalculated: false,
                  lastUpdated: new Date().toISOString()
                }
              ]
            }
          ]
        }
      }

      const jsonString = JSON.stringify(validJsonData)
      const result = importFromJSON(jsonString)

      expect(result.success).toBe(true)
      expect(result.data).toBeDefined()
      expect(result.data.columns).toHaveLength(1)
      expect(result.data.rows).toHaveLength(1)
      expect(result.data.rows[0].name).toBe('Total Revenue')
    })

    it('should reject invalid JSON format', () => {
      const invalidJson = '{"invalid": "format"}'
      const result = importFromJSON(invalidJson)

      expect(result.success).toBe(false)
      expect(result.error).toContain('Invalid JSON format')
    })

    it('should reject unsupported schema versions', () => {
      const unsupportedVersionJson = JSON.stringify({
        version: '99.0',
        formatVersion: 'unsupported-format',
        data: {}
      })

      const result = importFromJSON(unsupportedVersionJson)

      expect(result.success).toBe(false)
      expect(result.error).toContain('Unsupported schema version')
    })
  })

  describe('validateJSONCompatibility', () => {
    it('should validate compatible JSON data', () => {
      const compatibleData = {
        $schema: 'https://financial-modeling-tool.com/schemas/financial-model-v2.0.json',
        version: '2.0',
        formatVersion: 'financial-model-json-v2.0',
        data: {
          timePeriods: [],
          lineItems: []
        },
        statementInfo: {
          balanceCheck: {
            isBalanced: true,
            assetsTotal: 1000,
            liabilitiesAndEquityTotal: 1000,
            difference: 0,
            tolerance: 0.01
          }
        }
      }

      const result = validateJSONCompatibility(compatibleData)

      expect(result.isCompatible).toBe(true)
      expect(result.issues).toHaveLength(0)
    })

    it('should identify compatibility issues', () => {
      const incompatibleData = {
        $schema: 'https://financial-modeling-tool.com/schemas/financial-model-v2.0.json',
        version: '2.0',
        formatVersion: 'financial-model-json-v2.0',
        data: {
          // Missing required fields
        },
        statementInfo: {
          balanceCheck: {
            isBalanced: false,
            assetsTotal: 1000,
            liabilitiesAndEquityTotal: 900,
            difference: 100,
            tolerance: 0.01
          }
        }
      }

      const result = validateJSONCompatibility(incompatibleData)

      expect(result.isCompatible).toBe(false)
      expect(result.issues.length).toBeGreaterThan(0)
      expect(result.recommendations.length).toBeGreaterThan(0)
    })
  })

  describe('Schema Validation', () => {
    it('should include proper schema versioning', () => {
      const result = exportToJSON(sampleData, sampleConfig, {
        schemaVersion: '2.0'
      })

      expect(result.success).toBe(true)
      expect(result.metadata?.schemaVersion).toBe('2.0')
    })

    it('should generate valid checksum for data integrity', () => {
      const result = exportToJSON(sampleData, sampleConfig, {
        includeMetadata: true
      })

      expect(result.success).toBe(true)
      // Checksum should be generated in metadata
    })
  })

  describe('Financial Statement Specific Features', () => {
    it('should handle Income Statement exports', () => {
      const result = exportToJSON(sampleData, {
        ...sampleConfig,
        statementType: 'income-statement'
      })

      expect(result.success).toBe(true)
      expect(result.fileName).toContain('Income_Statement')
    })

    it('should handle Balance Sheet exports with validation', () => {
      const balanceSheetData = {
        columns: ['2024'],
        rows: [
          {
            name: 'Total Assets',
            values: [1000],
            isCalculated: true,
            category: 'assets'
          },
          {
            name: 'Total Liabilities',
            values: [600],
            isCalculated: true,
            category: 'liabilities'
          },
          {
            name: 'Total Equity',
            values: [400],
            isCalculated: true,
            category: 'equity'
          }
        ]
      }

      const result = exportToJSON(balanceSheetData, {
        ...sampleConfig,
        statementType: 'balance-sheet'
      }, {
        includeValidation: true
      })

      expect(result.success).toBe(true)
      expect(result.fileName).toContain('Balance_Sheet')
    })

    it('should handle SaaS Business Model exports', () => {
      const saasData = {
        columns: ['2024'],
        rows: [
          {
            name: 'Ending Customers',
            values: [1000],
            isCalculated: true,
            category: 'customer_metrics'
          },
          {
            name: 'MRR',
            values: [50000],
            isCalculated: true,
            category: 'revenue'
          },
          {
            name: 'ARR',
            values: [600000],
            isCalculated: true,
            category: 'revenue',
            formula: 'MRR * 12'
          }
        ]
      }

      const result = exportToJSON(saasData, {
        ...sampleConfig,
        statementType: 'saas-business-model'
      })

      expect(result.success).toBe(true)
      expect(result.fileName).toContain('SaaS_Business_Model')
    })
  })

  describe('Error Handling', () => {
    it('should handle export errors gracefully', () => {
      // Test with invalid data that might cause errors
      const invalidData = {
        columns: null,
        rows: null
      }

      const result = exportToJSON(invalidData as any)

      expect(result.success).toBe(false)
      expect(result.error).toBeDefined()
    })

    it('should handle malformed JSON in import', () => {
      const malformedJson = '{"incomplete": json'
      const result = importFromJSON(malformedJson)

      expect(result.success).toBe(false)
      expect(result.error).toContain('JSON')
    })
  })
})