import { describe, it, expect, vi, beforeEach } from 'vitest'
import { FormulaGeneratorService } from '../../services/FormulaGeneratorService'
import { OllamaService } from '../../services/OllamaService'
import {
  FormulaGenerationRequest,
  FormulaGenerationResult,
  GeneratedFormula,
  FormulaSet
} from '../../types/formula'
import { WBSStructure } from '../../types/wbs'

// Mock OllamaService
vi.mock('../../services/OllamaService')

describe('Formula Generation System', () => {
  let formulaService: FormulaGeneratorService
  let mockOllamaService: vi.Mocked<OllamaService>

  beforeEach(() => {
    mockOllamaService = new OllamaService() as vi.Mocked<OllamaService>
    formulaService = new FormulaGeneratorService(mockOllamaService)
  })

  describe('FormulaGeneratorService', () => {
    it('should initialize with default libraries and standards', () => {
      expect(formulaService).toBeDefined()
    })

    it('should generate formulas for a WBS structure', async () => {
      // Mock WBS structure
      const mockWBS: WBSStructure = {
        id: 'test_wbs',
        documentType: 'profitability-analysis',
        title: 'Test Profitability Analysis',
        description: 'Test structure',
        industry: 'technology',
        complexity: 'intermediate',
        categories: [
          {
            id: 'revenue_cat',
            name: 'revenue',
            displayName: 'Revenue',
            description: 'Revenue items',
            level: 1,
            children: [],
            lineItems: [
              {
                id: 'total_revenue',
                name: 'total_revenue',
                displayName: 'Total Revenue',
                description: 'Sum of all revenue streams',
                dataType: 'currency',
                isCalculated: true,
                isRequired: true,
                category: 'revenue',
                order: 1,
                level: 1,
                dependencies: ['product_revenue', 'service_revenue'],
                validationRules: [],
                formatting: [],
                industryRelevance: 1.0,
                complexityLevel: 'basic'
              },
              {
                id: 'product_revenue',
                name: 'product_revenue',
                displayName: 'Product Revenue',
                description: 'Revenue from product sales',
                dataType: 'currency',
                isCalculated: false,
                isRequired: true,
                category: 'revenue',
                order: 2,
                level: 1,
                dependencies: [],
                validationRules: [],
                formatting: [],
                industryRelevance: 1.0,
                complexityLevel: 'basic'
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
          generatedBy: 'test',
          industry: 'technology',
          documentType: 'profitability-analysis',
          complexity: 'intermediate',
          estimatedCompletionTime: 30,
          totalLineItems: 2,
          calculatedFields: 1,
          requiredFields: 2,
          confidence: 0.8,
          customizations: []
        },
        validation: {
          isValid: true,
          errors: [],
          warnings: [],
          suggestions: [],
          completeness: 1.0,
          consistency: 1.0,
          industryAlignment: 1.0
        },
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date()
      }

      // Mock AI response
      const mockAIResponse = `{
        "formulas": [
          {
            "lineItemId": "total_revenue",
            "name": "total_revenue_formula",
            "displayName": "Total Revenue Formula",
            "expression": "product_revenue + service_revenue",
            "description": "Sum of product and service revenue",
            "dependencies": ["product_revenue", "service_revenue"],
            "formulaType": "sum",
            "dataType": "currency",
            "confidence": 0.9,
            "source": "standard"
          }
        ],
        "calculationOrder": ["total_revenue"]
      }`

      mockOllamaService.generateResponse.mockResolvedValue(mockAIResponse)

      const request: FormulaGenerationRequest = {
        wbsStructure: mockWBS,
        industry: 'technology',
        complexity: 'intermediate',
        context: {
          documentType: 'profitability-analysis',
          businessType: 'Startup',
          timeframe: 'Annual',
          analysisGoals: ['Calculate profitability']
        },
        preferences: {
          includeIndustryStandards: true,
          prioritizeSimplicity: false,
          allowComplexFormulas: true,
          includeValidation: true,
          includeExplanations: true,
          maxComplexity: 'advanced',
          preferredFormulaTypes: ['calculation', 'sum'],
          customFormulaLibrary: []
        }
      }

      const result = await formulaService.generateFormulas(request)

      expect(result).toBeDefined()
      expect(result.formulaSet).toBeDefined()
      expect(result.formulaSet.formulas).toHaveLength(1)
      expect(result.formulaSet.formulas[0].expression).toBe('product_revenue + service_revenue')
      expect(result.confidence).toBeGreaterThan(0.5)
    })

    it('should validate formulas correctly', async () => {
      const mockFormula: GeneratedFormula = {
        id: 'test_formula',
        lineItemId: 'total_revenue',
        name: 'total_revenue',
        displayName: 'Total Revenue',
        expression: 'product_revenue + service_revenue',
        description: 'Sum of revenue streams',
        dependencies: ['product_revenue', 'service_revenue'],
        formulaType: 'sum',
        dataType: 'currency',
        confidence: 0.9,
        source: 'standard',
        alternatives: [],
        validation: {
          isValid: true,
          errors: [],
          warnings: [],
          suggestions: [],
          circularReferences: [],
          missingDependencies: []
        },
        metadata: {
          createdAt: new Date(),
          updatedAt: new Date(),
          createdBy: 'test',
          industry: 'technology',
          complexity: 'basic',
          version: 1,
          tags: [],
          category: 'revenue',
          industryRelevance: 1.0,
          usageCount: 0,
          successRate: 0.9,
          customizations: []
        }
      }

      const validation = await formulaService.validateFormula(mockFormula)

      expect(validation.isValid).toBe(true)
      expect(validation.errors).toHaveLength(0)
      expect(validation.score).toBeGreaterThan(0.8)
    })

    it('should detect circular references', () => {
      const mockFormulaSet: FormulaSet = {
        id: 'test_set',
        name: 'Test Set',
        description: 'Test formula set',
        formulas: [
          {
            id: 'formula_a',
            lineItemId: 'item_a',
            name: 'item_a',
            displayName: 'Item A',
            expression: 'item_b + 100',
            description: 'Depends on B',
            dependencies: ['item_b'],
            formulaType: 'calculation',
            dataType: 'currency',
            confidence: 0.8,
            source: 'standard',
            alternatives: [],
            validation: {
              isValid: true,
              errors: [],
              warnings: [],
              suggestions: [],
              circularReferences: [],
              missingDependencies: []
            },
            metadata: {
              createdAt: new Date(),
              updatedAt: new Date(),
              createdBy: 'test',
              industry: 'general',
              complexity: 'basic',
              version: 1,
              tags: [],
              category: 'test',
              industryRelevance: 1.0,
              usageCount: 0,
              successRate: 0.8,
              customizations: []
            }
          },
          {
            id: 'formula_b',
            lineItemId: 'item_b',
            name: 'item_b',
            displayName: 'Item B',
            expression: 'item_a + 200',
            description: 'Depends on A (circular)',
            dependencies: ['item_a'],
            formulaType: 'calculation',
            dataType: 'currency',
            confidence: 0.8,
            source: 'standard',
            alternatives: [],
            validation: {
              isValid: true,
              errors: [],
              warnings: [],
              suggestions: [],
              circularReferences: [],
              missingDependencies: []
            },
            metadata: {
              createdAt: new Date(),
              updatedAt: new Date(),
              createdBy: 'test',
              industry: 'general',
              complexity: 'basic',
              version: 1,
              tags: [],
              category: 'test',
              industryRelevance: 1.0,
              usageCount: 0,
              successRate: 0.8,
              customizations: []
            }
          }
        ],
        dependencies: [],
        calculationOrder: ['item_a', 'item_b'],
        validationRules: [],
        metadata: {
          industry: 'general',
          documentType: 'test',
          complexity: 'basic',
          totalFormulas: 2,
          calculatedFields: 2,
          dependencyCount: 2,
          circularReferences: 0,
          validationScore: 0.8,
          completenessScore: 0.8,
          consistencyScore: 0.8,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      }

      const circularRefs = formulaService.detectCircularReferences(mockFormulaSet)

      expect(circularRefs).toHaveLength(1)
      expect(circularRefs[0].path).toContain('item_a')
      expect(circularRefs[0].path).toContain('item_b')
    })

    it('should handle empty expressions', async () => {
      const invalidFormula: GeneratedFormula = {
        id: 'invalid_formula',
        lineItemId: 'test_item',
        name: 'test_item',
        displayName: 'Test Item',
        expression: '', // Empty expression
        description: 'Invalid formula',
        dependencies: [],
        formulaType: 'calculation',
        dataType: 'currency',
        confidence: 0.5,
        source: 'inferred',
        alternatives: [],
        validation: {
          isValid: false,
          errors: [],
          warnings: [],
          suggestions: [],
          circularReferences: [],
          missingDependencies: []
        },
        metadata: {
          createdAt: new Date(),
          updatedAt: new Date(),
          createdBy: 'test',
          industry: 'general',
          complexity: 'basic',
          version: 1,
          tags: [],
          category: 'test',
          industryRelevance: 0.5,
          usageCount: 0,
          successRate: 0.5,
          customizations: []
        }
      }

      const validation = await formulaService.validateFormula(invalidFormula)

      expect(validation.isValid).toBe(false)
      expect(validation.errors).toHaveLength(1)
      expect(validation.errors[0].message).toContain('empty')
    })

    it('should generate fallback formulas when AI fails', async () => {
      // Mock AI failure
      mockOllamaService.generateResponse.mockRejectedValue(new Error('AI service unavailable'))

      const mockWBS: WBSStructure = {
        id: 'test_wbs',
        documentType: 'profitability-analysis',
        title: 'Test Analysis',
        description: 'Test',
        industry: 'general',
        complexity: 'basic',
        categories: [
          {
            id: 'test_cat',
            name: 'test',
            displayName: 'Test Category',
            description: 'Test category',
            level: 1,
            children: [],
            lineItems: [
              {
                id: 'test_item',
                name: 'test_item',
                displayName: 'Test Item',
                description: 'Test calculated item',
                dataType: 'currency',
                isCalculated: true,
                isRequired: true,
                category: 'test',
                order: 1,
                level: 1,
                dependencies: [],
                validationRules: [],
                formatting: [],
                industryRelevance: 1.0,
                complexityLevel: 'basic'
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
          generatedBy: 'test',
          industry: 'general',
          documentType: 'profitability-analysis',
          complexity: 'basic',
          estimatedCompletionTime: 15,
          totalLineItems: 1,
          calculatedFields: 1,
          requiredFields: 1,
          confidence: 0.8,
          customizations: []
        },
        validation: {
          isValid: true,
          errors: [],
          warnings: [],
          suggestions: [],
          completeness: 1.0,
          consistency: 1.0,
          industryAlignment: 1.0
        },
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date()
      }

      const request: FormulaGenerationRequest = {
        wbsStructure: mockWBS,
        industry: 'general',
        complexity: 'basic',
        context: {
          documentType: 'profitability-analysis',
          businessType: 'General',
          timeframe: 'Annual',
          analysisGoals: []
        },
        preferences: {
          includeIndustryStandards: false,
          prioritizeSimplicity: true,
          allowComplexFormulas: false,
          includeValidation: true,
          includeExplanations: false,
          maxComplexity: 'basic',
          preferredFormulaTypes: ['calculation'],
          customFormulaLibrary: []
        }
      }

      const result = await formulaService.generateFormulas(request)

      expect(result).toBeDefined()
      expect(result.formulaSet).toBeDefined()
      expect(result.confidence).toBe(0.5) // Fallback confidence
      expect(result.warnings).toContain('AI generation failed, using fallback formulas')
    })
  })

  describe('Formula Validation', () => {
    it('should validate expression syntax', async () => {
      const formulaWithSyntaxError: GeneratedFormula = {
        id: 'syntax_error_formula',
        lineItemId: 'test_item',
        name: 'test_item',
        displayName: 'Test Item',
        expression: '(revenue + costs', // Missing closing parenthesis
        description: 'Formula with syntax error',
        dependencies: ['revenue', 'costs'],
        formulaType: 'calculation',
        dataType: 'currency',
        confidence: 0.7,
        source: 'inferred',
        alternatives: [],
        validation: {
          isValid: false,
          errors: [],
          warnings: [],
          suggestions: [],
          circularReferences: [],
          missingDependencies: []
        },
        metadata: {
          createdAt: new Date(),
          updatedAt: new Date(),
          createdBy: 'test',
          industry: 'general',
          complexity: 'basic',
          version: 1,
          tags: [],
          category: 'test',
          industryRelevance: 0.7,
          usageCount: 0,
          successRate: 0.7,
          customizations: []
        }
      }

      const validation = await formulaService.validateFormula(formulaWithSyntaxError)

      expect(validation.isValid).toBe(false)
      expect(validation.errors.length).toBeGreaterThan(0)
      expect(validation.errors.some(e => e.message.includes('parentheses'))).toBe(true)
    })

    it('should warn about formulas with no dependencies', async () => {
      const formulaWithNoDeps: GeneratedFormula = {
        id: 'no_deps_formula',
        lineItemId: 'test_item',
        name: 'test_item',
        displayName: 'Test Item',
        expression: '1000',
        description: 'Constant value formula',
        dependencies: [], // No dependencies
        formulaType: 'calculation',
        dataType: 'currency',
        confidence: 0.8,
        source: 'inferred',
        alternatives: [],
        validation: {
          isValid: true,
          errors: [],
          warnings: [],
          suggestions: [],
          circularReferences: [],
          missingDependencies: []
        },
        metadata: {
          createdAt: new Date(),
          updatedAt: new Date(),
          createdBy: 'test',
          industry: 'general',
          complexity: 'basic',
          version: 1,
          tags: [],
          category: 'test',
          industryRelevance: 0.8,
          usageCount: 0,
          successRate: 0.8,
          customizations: []
        }
      }

      const validation = await formulaService.validateFormula(formulaWithNoDeps)

      expect(validation.isValid).toBe(true)
      expect(validation.warnings.length).toBeGreaterThan(0)
      expect(validation.warnings.some(w => w.message.includes('no dependencies'))).toBe(true)
    })
  })

  describe('Formula Optimization', () => {
    it('should optimize formula expressions', async () => {
      const unoptimizedFormulaSet: FormulaSet = {
        id: 'unoptimized_set',
        name: 'Unoptimized Set',
        description: 'Set with unoptimized formulas',
        formulas: [
          {
            id: 'unoptimized_formula',
            lineItemId: 'test_item',
            name: 'test_item',
            displayName: 'Test Item',
            expression: '(revenue) + (costs)', // Unnecessary parentheses
            description: 'Unoptimized formula',
            dependencies: ['revenue', 'costs'],
            formulaType: 'calculation',
            dataType: 'currency',
            confidence: 0.8,
            source: 'inferred',
            alternatives: [],
            validation: {
              isValid: true,
              errors: [],
              warnings: [],
              suggestions: [],
              circularReferences: [],
              missingDependencies: []
            },
            metadata: {
              createdAt: new Date(),
              updatedAt: new Date(),
              createdBy: 'test',
              industry: 'general',
              complexity: 'basic',
              version: 1,
              tags: [],
              category: 'test',
              industryRelevance: 0.8,
              usageCount: 0,
              successRate: 0.8,
              customizations: []
            }
          }
        ],
        dependencies: [],
        calculationOrder: ['test_item'],
        validationRules: [],
        metadata: {
          industry: 'general',
          documentType: 'test',
          complexity: 'basic',
          totalFormulas: 1,
          calculatedFields: 1,
          dependencyCount: 0,
          circularReferences: 0,
          validationScore: 0.8,
          completenessScore: 0.8,
          consistencyScore: 0.8,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      }

      const optimized = await formulaService.optimizeFormulas(unoptimizedFormulaSet)

      expect(optimized).toBeDefined()
      expect(optimized.formulas[0].expression).toBe('revenue + costs') // Parentheses removed
    })
  })
})