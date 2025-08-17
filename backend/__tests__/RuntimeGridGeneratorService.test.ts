import { describe, it, expect, beforeEach, vi } from 'vitest'
import { RuntimeGridGeneratorService } from '../services/RuntimeGridGeneratorService'
import { DatabaseService } from '../services/DatabaseService'
import { OllamaService } from '../services/OllamaService'
import { WBSStructure } from '../types/wbs'
import { FormulaSet } from '../types/formula'
import { GridGenerationOptions } from '../types/grid'

// Mock dependencies
vi.mock('../services/DatabaseService')
vi.mock('../services/OllamaService')

describe('RuntimeGridGeneratorService', () => {
  let service: RuntimeGridGeneratorService
  let mockDatabaseService: any
  let mockOllamaService: any

  beforeEach(() => {
    mockDatabaseService = {
      initialize: vi.fn(),
      saveModel: vi.fn(),
      getModels: vi.fn(),
      getModel: vi.fn(),
      deleteModel: vi.fn(),
      close: vi.fn()
    }
    mockOllamaService = {
      generateResponse: vi.fn(),
      isAvailable: vi.fn().mockResolvedValue(true),
      getModelInfo: vi.fn()
    }
    service = new RuntimeGridGeneratorService(mockDatabaseService, mockOllamaService)
  })

  describe('createGrid', () => {
    it('should create a basic financial grid', async () => {
      // Mock WBS structure
      const mockStructure: WBSStructure = {
        id: 'test-wbs-1',
        documentType: 'profitability-analysis',
        title: 'Test Profitability Analysis',
        description: 'Test description',
        industry: 'technology',
        complexity: 'basic',
        categories: [
          {
            id: 'cat-revenue',
            name: 'revenue',
            displayName: 'Revenue',
            description: 'Revenue streams',
            level: 1,
            parentId: undefined,
            children: [],
            lineItems: [
              {
                id: 'li-total-revenue',
                name: 'total_revenue',
                displayName: 'Total Revenue',
                description: 'Total revenue from all sources',
                dataType: 'currency',
                isCalculated: false,
                isRequired: true,
                category: 'cat-revenue',
                subcategory: undefined,
                order: 1,
                level: 1,
                formula: undefined,
                dependencies: [],
                validationRules: [],
                formatting: [],
                industryRelevance: 1.0,
                complexityLevel: 'basic',
                examples: undefined,
                benchmarks: undefined
              }
            ],
            order: 1,
            isCollapsible: true,
            isExpanded: true,
            categoryType: 'section',
            industrySpecific: false,
            required: true
          }
        ],
        metadata: {
          generatedAt: new Date(),
          generatedBy: 'ai',
          industry: 'technology',
          documentType: 'profitability-analysis',
          complexity: 'basic',
          estimatedCompletionTime: 30,
          totalLineItems: 1,
          calculatedFields: 0,
          requiredFields: 1,
          confidence: 0.8,
          templateUsed: undefined,
          customizations: []
        },
        validation: {
          isValid: true,
          errors: [],
          warnings: [],
          suggestions: [],
          completeness: 0.8,
          consistency: 0.8,
          industryAlignment: 0.8
        },
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date()
      }

      // Mock formula set
      const mockFormulas: FormulaSet = {
        id: 'test-formulas-1',
        name: 'Test Formulas',
        description: 'Test formula set',
        formulas: [],
        dependencies: [],
        calculationOrder: [],
        validationRules: [],
        industryApplications: [],
        validationNotes: [],
        metadata: {
          industry: 'technology',
          documentType: 'profitability-analysis',
          complexity: 'basic',
          totalFormulas: 0,
          calculatedFields: 0,
          dependencyCount: 0,
          circularReferences: 0,
          validationScore: 1.0,
          completenessScore: 1.0,
          consistencyScore: 1.0,
          industryStandardsApplied: 0,
          enhancedFeatures: false,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      }

      // Mock generation options
      const mockOptions: GridGenerationOptions = {
        timeConfiguration: {
          scale: 'annual',
          periods: 5,
          startDate: new Date(),
          endDate: new Date(Date.now() + 5 * 365 * 24 * 60 * 60 * 1000),
          labels: ['TTM', '2024', '2025', '2026', '2027', '2028'],
          fiscalYearStart: 1
        },
        includeMetadata: true,
        enableRealTimeCalculation: true,
        enableValidation: true,
        applyIndustryStandards: true,
        optimizeForPerformance: false,
        includeExampleData: true,
        customizations: []
      }

      // Execute the test
      const result = await service.createGrid(mockStructure, mockFormulas, mockOptions)

      // Assertions
      expect(result).toBeDefined()
      expect(result.grid).toBeDefined()
      expect(result.grid.id).toBeDefined()
      expect(result.grid.title).toBe('Test Profitability Analysis')
      expect(result.grid.industry).toBe('technology')
      expect(result.grid.documentType).toBe('profitability-analysis')
      expect(result.grid.columns).toHaveLength(7) // 1 line item column + 6 time periods
      expect(result.grid.rows).toHaveLength(2) // 1 category header + 1 line item
      expect(result.performance.generationTime).toBeGreaterThan(0)
      expect(result.warnings).toBeDefined()
      expect(result.suggestions).toBeDefined()
    })

    it('should handle empty WBS structure gracefully', async () => {
      const emptyStructure: WBSStructure = {
        id: 'empty-wbs',
        documentType: 'test',
        title: 'Empty Structure',
        description: 'Empty test structure',
        industry: 'general',
        complexity: 'basic',
        categories: [],
        metadata: {
          generatedAt: new Date(),
          generatedBy: 'ai',
          industry: 'general',
          documentType: 'test',
          complexity: 'basic',
          estimatedCompletionTime: 0,
          totalLineItems: 0,
          calculatedFields: 0,
          requiredFields: 0,
          confidence: 0.5,
          customizations: []
        },
        validation: {
          isValid: true,
          errors: [],
          warnings: [],
          suggestions: [],
          completeness: 0,
          consistency: 0,
          industryAlignment: 0
        },
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date()
      }

      const emptyFormulas: FormulaSet = {
        id: 'empty-formulas',
        name: 'Empty Formulas',
        description: 'Empty formula set',
        formulas: [],
        dependencies: [],
        calculationOrder: [],
        validationRules: [],
        metadata: {
          industry: 'general',
          documentType: 'test',
          complexity: 'basic',
          totalFormulas: 0,
          calculatedFields: 0,
          dependencyCount: 0,
          circularReferences: 0,
          validationScore: 1.0,
          completenessScore: 0,
          consistencyScore: 1.0,
          industryStandardsApplied: 0,
          enhancedFeatures: false,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      }

      const options: GridGenerationOptions = {
        timeConfiguration: {
          scale: 'annual',
          periods: 3,
          startDate: new Date(),
          endDate: new Date(Date.now() + 3 * 365 * 24 * 60 * 60 * 1000),
          labels: ['TTM', '2024', '2025', '2026'],
          fiscalYearStart: 1
        },
        includeMetadata: false,
        enableRealTimeCalculation: false,
        enableValidation: false,
        applyIndustryStandards: false,
        optimizeForPerformance: true,
        includeExampleData: false
      }

      const result = await service.createGrid(emptyStructure, emptyFormulas, options)

      expect(result).toBeDefined()
      expect(result.grid.columns).toHaveLength(5) // 1 line item column + 4 time periods
      expect(result.grid.rows).toHaveLength(0) // No categories or line items
      expect(result.grid.metadata.totalRows).toBe(0)
      expect(result.grid.metadata.totalColumns).toBe(5)
    })

    it('should validate time configuration', async () => {
      const structure: WBSStructure = {
        id: 'test-wbs',
        documentType: 'test',
        title: 'Test',
        description: 'Test',
        industry: 'general',
        complexity: 'basic',
        categories: [],
        metadata: {
          generatedAt: new Date(),
          generatedBy: 'ai',
          industry: 'general',
          documentType: 'test',
          complexity: 'basic',
          estimatedCompletionTime: 0,
          totalLineItems: 0,
          calculatedFields: 0,
          requiredFields: 0,
          confidence: 0.5,
          customizations: []
        },
        validation: {
          isValid: true,
          errors: [],
          warnings: [],
          suggestions: [],
          completeness: 0,
          consistency: 0,
          industryAlignment: 0
        },
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date()
      }

      const formulas: FormulaSet = {
        id: 'test-formulas',
        name: 'Test',
        description: 'Test',
        formulas: [],
        dependencies: [],
        calculationOrder: [],
        validationRules: [],
        metadata: {
          industry: 'general',
          documentType: 'test',
          complexity: 'basic',
          totalFormulas: 0,
          calculatedFields: 0,
          dependencyCount: 0,
          circularReferences: 0,
          validationScore: 1.0,
          completenessScore: 0,
          consistencyScore: 1.0,
          industryStandardsApplied: 0,
          enhancedFeatures: false,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      }

      // Test monthly time configuration
      const monthlyOptions: GridGenerationOptions = {
        timeConfiguration: {
          scale: 'monthly',
          periods: 12,
          startDate: new Date(),
          endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          labels: ['TTM', 'Jan 2024', 'Feb 2024', 'Mar 2024', 'Apr 2024', 'May 2024', 'Jun 2024', 'Jul 2024', 'Aug 2024', 'Sep 2024', 'Oct 2024', 'Nov 2024', 'Dec 2024'],
          fiscalYearStart: 1
        },
        includeMetadata: true,
        enableRealTimeCalculation: true,
        enableValidation: true,
        applyIndustryStandards: true,
        optimizeForPerformance: false,
        includeExampleData: false
      }

      const result = await service.createGrid(structure, formulas, monthlyOptions)

      expect(result.grid.metadata.timeConfiguration.scale).toBe('monthly')
      expect(result.grid.metadata.timeConfiguration.periods).toBe(12)
      expect(result.grid.columns).toHaveLength(14) // 1 line item + 13 time periods (TTM + 12 months)
    })
  })

  describe('formatCellValue', () => {
    it('should format currency values correctly', () => {
      const service = new RuntimeGridGeneratorService(mockDatabaseService, mockOllamaService)
      
      // Access the private method through any casting for testing
      const formatCellValue = (service as any).formatCellValue
      
      const column = {
        id: 'test',
        dataType: 'currency',
        format: { type: 'currency', decimals: 0, thousandsSeparator: true }
      }
      
      const lineItem = { dataType: 'currency' }
      
      const result = formatCellValue.call(service, 1234567, column, lineItem)
      expect(result).toBe('1,234,567')
    })

    it('should format percentage values correctly', () => {
      const service = new RuntimeGridGeneratorService(mockDatabaseService, mockOllamaService)
      const formatCellValue = (service as any).formatCellValue
      
      const column = {
        id: 'test',
        dataType: 'percentage',
        format: { type: 'percentage', decimals: 1, showPercentage: true }
      }
      
      const lineItem = { dataType: 'percentage' }
      
      const result = formatCellValue.call(service, 15.5, column, lineItem)
      expect(result).toBe('15.5%')
    })

    it('should handle null values', () => {
      const service = new RuntimeGridGeneratorService(mockDatabaseService, mockOllamaService)
      const formatCellValue = (service as any).formatCellValue
      
      const column = { id: 'test', dataType: 'currency' }
      const lineItem = { dataType: 'currency' }
      
      const result = formatCellValue.call(service, null, column, lineItem)
      expect(result).toBe('')
    })
  })
})