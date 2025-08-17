/**
 * Automated Testing for Formula Correctness and Dependencies
 * 
 * This test suite validates:
 * - Formula syntax correctness
 * - Dependency resolution
 * - Circular reference detection
 * - Mathematical accuracy
 * - Industry-specific formula standards
 */

import { describe, it, expect, beforeAll } from 'vitest'

interface Formula {
  id: string
  lineItemId: string
  expression: string
  dependencies: string[]
  formulaType: 'sum' | 'calculation' | 'ratio' | 'percentage' | 'lookup'
  description?: string
}

interface FormulaTestCase {
  name: string
  formula: Formula
  testInputs: Record<string, number>
  expectedOutput: number
  tolerance?: number
}

interface DependencyGraph {
  nodes: string[]
  edges: Array<{ from: string; to: string }>
}

/**
 * Formula Validation Engine
 */
class FormulaValidationEngine {
  
  /**
   * Validate formula syntax
   */
  validateSyntax(expression: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = []

    // Check for balanced parentheses
    if (!this.hasBalancedParentheses(expression)) {
      errors.push('Unbalanced parentheses')
    }

    // Check for valid characters
    const validPattern = /^[a-zA-Z0-9_\-+*/().\s]+$/
    if (!validPattern.test(expression)) {
      errors.push('Invalid characters in expression')
    }

    // Check for consecutive operators
    if (/[+\-*/]{2,}/.test(expression)) {
      errors.push('Consecutive operators not allowed')
    }

    // Check for operators at start/end
    if (/^[+\-*/]|[+\-*/]$/.test(expression.trim())) {
      errors.push('Expression cannot start or end with operator')
    }

    // Check for empty parentheses
    if (/\(\s*\)/.test(expression)) {
      errors.push('Empty parentheses not allowed')
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }

  /**
   * Extract dependencies from formula expression
   */
  extractDependencies(expression: string): string[] {
    // Match variable names (letters followed by letters, numbers, underscores, hyphens)
    const matches = expression.match(/[a-zA-Z][a-zA-Z0-9_-]*/g) || []
    
    // Filter out function names and keywords
    const keywords = ['sum', 'avg', 'max', 'min', 'count', 'if', 'and', 'or']
    const dependencies = matches.filter(match => !keywords.includes(match.toLowerCase()))
    
    // Remove duplicates
    return [...new Set(dependencies)]
  }

  /**
   * Detect circular dependencies
   */
  detectCircularDependencies(formulas: Formula[]): string[] {
    const graph = this.buildDependencyGraph(formulas)
    const circularPaths: string[] = []
    const visited = new Set<string>()
    const recursionStack = new Set<string>()

    const dfs = (node: string, path: string[]): void => {
      if (recursionStack.has(node)) {
        const cycleStart = path.indexOf(node)
        const cycle = path.slice(cycleStart).concat(node)
        circularPaths.push(cycle.join(' -> '))
        return
      }

      if (visited.has(node)) return

      visited.add(node)
      recursionStack.add(node)
      path.push(node)

      const dependencies = graph.edges
        .filter(edge => edge.from === node)
        .map(edge => edge.to)

      for (const dep of dependencies) {
        dfs(dep, [...path])
      }

      recursionStack.delete(node)
    }

    for (const node of graph.nodes) {
      if (!visited.has(node)) {
        dfs(node, [])
      }
    }

    return circularPaths
  }

  /**
   * Evaluate formula with given inputs
   */
  evaluateFormula(formula: Formula, inputs: Record<string, number>): number {
    let expression = formula.expression

    // Replace variables with values
    for (const [variable, value] of Object.entries(inputs)) {
      const regex = new RegExp(`\\b${variable}\\b`, 'g')
      expression = expression.replace(regex, value.toString())
    }

    // Handle division by zero
    expression = expression.replace(/\/\s*0(?!\d)/g, '/ 0.000001')

    try {
      // Use Function constructor for safe evaluation (in real app, use a proper expression parser)
      return new Function('return ' + expression)()
    } catch (error) {
      throw new Error(`Formula evaluation failed: ${error}`)
    }
  }

  /**
   * Validate formula against industry standards
   */
  validateIndustryStandards(formula: Formula, industry: string, documentType: string): { isValid: boolean; warnings: string[] } {
    const warnings: string[] = []
    const standards = this.getIndustryStandards(industry, documentType)

    // Check if formula follows industry conventions
    for (const standard of standards) {
      if (formula.lineItemId.toLowerCase().includes(standard.metric.toLowerCase())) {
        if (!this.formulaMatchesStandard(formula.expression, standard.expectedPattern)) {
          warnings.push(`Formula for ${formula.lineItemId} may not follow ${industry} industry standards`)
        }
      }
    }

    return {
      isValid: warnings.length === 0,
      warnings
    }
  }

  /**
   * Test formula accuracy with known test cases
   */
  testFormulaAccuracy(formula: Formula, testCases: FormulaTestCase[]): { passed: number; failed: number; results: any[] } {
    const results: any[] = []
    let passed = 0
    let failed = 0

    for (const testCase of testCases) {
      try {
        const actualOutput = this.evaluateFormula(formula, testCase.testInputs)
        const tolerance = testCase.tolerance || 0.01
        const isAccurate = Math.abs(actualOutput - testCase.expectedOutput) <= tolerance

        results.push({
          testName: testCase.name,
          inputs: testCase.testInputs,
          expected: testCase.expectedOutput,
          actual: actualOutput,
          passed: isAccurate,
          error: null
        })

        if (isAccurate) {
          passed++
        } else {
          failed++
        }
      } catch (error) {
        results.push({
          testName: testCase.name,
          inputs: testCase.testInputs,
          expected: testCase.expectedOutput,
          actual: null,
          passed: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        })
        failed++
      }
    }

    return { passed, failed, results }
  }

  // Helper methods
  private hasBalancedParentheses(expression: string): boolean {
    let balance = 0
    for (const char of expression) {
      if (char === '(') balance++
      if (char === ')') balance--
      if (balance < 0) return false
    }
    return balance === 0
  }

  private buildDependencyGraph(formulas: Formula[]): DependencyGraph {
    const nodes = formulas.map(f => f.lineItemId)
    const edges: Array<{ from: string; to: string }> = []

    for (const formula of formulas) {
      for (const dep of formula.dependencies) {
        edges.push({ from: formula.lineItemId, to: dep })
      }
    }

    return { nodes, edges }
  }

  private getIndustryStandards(industry: string, documentType: string): Array<{ metric: string; expectedPattern: string }> {
    const standards: Record<string, Array<{ metric: string; expectedPattern: string }>> = {
      'saas': [
        { metric: 'arr', expectedPattern: 'mrr.*12|monthly.*12' },
        { metric: 'churn', expectedPattern: 'churned.*starting|lost.*total' },
        { metric: 'ltv', expectedPattern: 'revenue.*churn|price.*churn' },
        { metric: 'cac', expectedPattern: 'marketing.*customers|sales.*acquired' }
      ],
      'manufacturing': [
        { metric: 'cogs', expectedPattern: 'materials.*labor|direct.*costs' },
        { metric: 'inventory_turnover', expectedPattern: 'cogs.*inventory' },
        { metric: 'gross_margin', expectedPattern: 'revenue.*cogs.*revenue' }
      ],
      'retail': [
        { metric: 'inventory_turnover', expectedPattern: 'sales.*inventory' },
        { metric: 'same_store_sales', expectedPattern: 'current.*previous' },
        { metric: 'gross_margin', expectedPattern: 'sales.*cogs.*sales' }
      ]
    }

    return standards[industry] || []
  }

  private formulaMatchesStandard(expression: string, pattern: string): boolean {
    const regex = new RegExp(pattern, 'i')
    return regex.test(expression.replace(/\s+/g, ''))
  }
}

describe('Formula Correctness and Dependencies', () => {
  let validator: FormulaValidationEngine

  beforeAll(() => {
    validator = new FormulaValidationEngine()
  })

  describe('Formula Syntax Validation', () => {
    it('should validate correct formula syntax', () => {
      const validFormulas = [
        'revenue - costs',
        '(sales + services) * 0.1',
        'total_revenue / customers',
        'mrr * 12',
        'starting_customers + new_customers - churned_customers'
      ]

      for (const formula of validFormulas) {
        const result = validator.validateSyntax(formula)
        expect(result.isValid).toBe(true)
        expect(result.errors).toHaveLength(0)
      }
    })

    it('should detect syntax errors', () => {
      const invalidFormulas = [
        { formula: 'revenue + + costs', expectedError: 'Consecutive operators' },
        { formula: 'revenue - costs)', expectedError: 'Unbalanced parentheses' },
        { formula: '(revenue - costs', expectedError: 'Unbalanced parentheses' },
        { formula: '+revenue - costs', expectedError: 'start or end with operator' },
        { formula: 'revenue - costs*', expectedError: 'start or end with operator' },
        { formula: 'revenue + ()', expectedError: 'Empty parentheses' },
        { formula: 'revenue @ costs', expectedError: 'Invalid characters' }
      ]

      for (const { formula, expectedError } of invalidFormulas) {
        const result = validator.validateSyntax(formula)
        expect(result.isValid).toBe(false)
        expect(result.errors.some(error => error.includes(expectedError.split(' ')[0]))).toBe(true)
      }
    })
  })

  describe('Dependency Extraction', () => {
    it('should extract dependencies correctly', () => {
      const testCases = [
        {
          expression: 'revenue - costs',
          expected: ['revenue', 'costs']
        },
        {
          expression: 'mrr * 12',
          expected: ['mrr']
        },
        {
          expression: '(total_sales + service_revenue) / customers',
          expected: ['total_sales', 'service_revenue', 'customers']
        },
        {
          expression: 'starting_customers + new_customers - churned_customers',
          expected: ['starting_customers', 'new_customers', 'churned_customers']
        }
      ]

      for (const { expression, expected } of testCases) {
        const dependencies = validator.extractDependencies(expression)
        expect(dependencies.sort()).toEqual(expected.sort())
      }
    })

    it('should handle complex expressions with functions', () => {
      const expression = 'sum(revenue_q1 + revenue_q2 + revenue_q3 + revenue_q4)'
      const dependencies = validator.extractDependencies(expression)
      
      expect(dependencies).toContain('revenue_q1')
      expect(dependencies).toContain('revenue_q2')
      expect(dependencies).toContain('revenue_q3')
      expect(dependencies).toContain('revenue_q4')
      expect(dependencies).not.toContain('sum') // Function names should be filtered out
    })
  })

  describe('Circular Dependency Detection', () => {
    it('should detect simple circular dependencies', () => {
      const formulas: Formula[] = [
        {
          id: 'f1',
          lineItemId: 'a',
          expression: 'b + 100',
          dependencies: ['b'],
          formulaType: 'calculation'
        },
        {
          id: 'f2',
          lineItemId: 'b',
          expression: 'a * 2',
          dependencies: ['a'],
          formulaType: 'calculation'
        }
      ]

      const circularPaths = validator.detectCircularDependencies(formulas)
      expect(circularPaths).toHaveLength(1)
      expect(circularPaths[0]).toContain('a')
      expect(circularPaths[0]).toContain('b')
    })

    it('should detect complex circular dependencies', () => {
      const formulas: Formula[] = [
        {
          id: 'f1',
          lineItemId: 'a',
          expression: 'b + c',
          dependencies: ['b', 'c'],
          formulaType: 'sum'
        },
        {
          id: 'f2',
          lineItemId: 'b',
          expression: 'd * 2',
          dependencies: ['d'],
          formulaType: 'calculation'
        },
        {
          id: 'f3',
          lineItemId: 'c',
          expression: 'e + 100',
          dependencies: ['e'],
          formulaType: 'calculation'
        },
        {
          id: 'f4',
          lineItemId: 'd',
          expression: 'a / 2',
          dependencies: ['a'],
          formulaType: 'calculation'
        },
        {
          id: 'f5',
          lineItemId: 'e',
          expression: 'f * 3',
          dependencies: ['f'],
          formulaType: 'calculation'
        }
      ]

      const circularPaths = validator.detectCircularDependencies(formulas)
      expect(circularPaths.length).toBeGreaterThan(0)
    })

    it('should not detect false positives', () => {
      const formulas: Formula[] = [
        {
          id: 'f1',
          lineItemId: 'total_revenue',
          expression: 'product_revenue + service_revenue',
          dependencies: ['product_revenue', 'service_revenue'],
          formulaType: 'sum'
        },
        {
          id: 'f2',
          lineItemId: 'gross_profit',
          expression: 'total_revenue - cogs',
          dependencies: ['total_revenue', 'cogs'],
          formulaType: 'calculation'
        },
        {
          id: 'f3',
          lineItemId: 'net_profit',
          expression: 'gross_profit - operating_expenses',
          dependencies: ['gross_profit', 'operating_expenses'],
          formulaType: 'calculation'
        }
      ]

      const circularPaths = validator.detectCircularDependencies(formulas)
      expect(circularPaths).toHaveLength(0)
    })
  })

  describe('Formula Evaluation', () => {
    it('should evaluate simple formulas correctly', () => {
      const testCases: FormulaTestCase[] = [
        {
          name: 'Simple addition',
          formula: {
            id: 'f1',
            lineItemId: 'total',
            expression: 'a + b',
            dependencies: ['a', 'b'],
            formulaType: 'sum'
          },
          testInputs: { a: 100, b: 200 },
          expectedOutput: 300
        },
        {
          name: 'Percentage calculation',
          formula: {
            id: 'f2',
            lineItemId: 'margin',
            expression: '(revenue - costs) / revenue',
            dependencies: ['revenue', 'costs'],
            formulaType: 'ratio'
          },
          testInputs: { revenue: 1000, costs: 600 },
          expectedOutput: 0.4
        },
        {
          name: 'Complex calculation',
          formula: {
            id: 'f3',
            lineItemId: 'ltv',
            expression: '(mrr * 12) / churn_rate',
            dependencies: ['mrr', 'churn_rate'],
            formulaType: 'calculation'
          },
          testInputs: { mrr: 100, churn_rate: 0.05 },
          expectedOutput: 24000
        }
      ]

      for (const testCase of testCases) {
        const result = validator.testFormulaAccuracy(testCase.formula, [testCase])
        expect(result.passed).toBe(1)
        expect(result.failed).toBe(0)
        expect(result.results[0].passed).toBe(true)
      }
    })

    it('should handle division by zero gracefully', () => {
      const formula: Formula = {
        id: 'f1',
        lineItemId: 'ratio',
        expression: 'numerator / denominator',
        dependencies: ['numerator', 'denominator'],
        formulaType: 'ratio'
      }

      const result = validator.evaluateFormula(formula, { numerator: 100, denominator: 0 })
      expect(result).toBeGreaterThan(0) // Should use small value instead of zero
      expect(isFinite(result)).toBe(true)
    })

    it('should detect formula evaluation errors', () => {
      const formula: Formula = {
        id: 'f1',
        lineItemId: 'invalid',
        expression: 'a + b + c', // Missing variable 'c'
        dependencies: ['a', 'b', 'c'],
        formulaType: 'sum'
      }

      expect(() => {
        validator.evaluateFormula(formula, { a: 100, b: 200 }) // Missing 'c'
      }).toThrow()
    })
  })

  describe('Industry Standards Validation', () => {
    it('should validate SaaS formulas against industry standards', () => {
      const saasFormulas: Formula[] = [
        {
          id: 'f1',
          lineItemId: 'arr',
          expression: 'mrr * 12',
          dependencies: ['mrr'],
          formulaType: 'calculation'
        },
        {
          id: 'f2',
          lineItemId: 'churn_rate',
          expression: 'churned_customers / starting_customers',
          dependencies: ['churned_customers', 'starting_customers'],
          formulaType: 'ratio'
        },
        {
          id: 'f3',
          lineItemId: 'ltv',
          expression: 'average_revenue / churn_rate',
          dependencies: ['average_revenue', 'churn_rate'],
          formulaType: 'calculation'
        }
      ]

      for (const formula of saasFormulas) {
        const validation = validator.validateIndustryStandards(formula, 'saas', 'profitability-analysis')
        expect(validation.isValid).toBe(true)
        expect(validation.warnings).toHaveLength(0)
      }
    })

    it('should warn about non-standard formulas', () => {
      const nonStandardFormula: Formula = {
        id: 'f1',
        lineItemId: 'arr',
        expression: 'some_random_calculation * 5', // Not standard ARR calculation
        dependencies: ['some_random_calculation'],
        formulaType: 'calculation'
      }

      const validation = validator.validateIndustryStandards(nonStandardFormula, 'saas', 'profitability-analysis')
      expect(validation.isValid).toBe(false)
      expect(validation.warnings.length).toBeGreaterThan(0)
    })

    it('should validate manufacturing formulas', () => {
      const manufacturingFormulas: Formula[] = [
        {
          id: 'f1',
          lineItemId: 'cogs',
          expression: 'direct_materials + direct_labor + overhead',
          dependencies: ['direct_materials', 'direct_labor', 'overhead'],
          formulaType: 'sum'
        },
        {
          id: 'f2',
          lineItemId: 'gross_margin',
          expression: '(revenue - cogs) / revenue',
          dependencies: ['revenue', 'cogs'],
          formulaType: 'ratio'
        }
      ]

      for (const formula of manufacturingFormulas) {
        const validation = validator.validateIndustryStandards(formula, 'manufacturing', 'profitability-analysis')
        expect(validation.isValid).toBe(true)
      }
    })
  })

  describe('Comprehensive Formula Test Suite', () => {
    it('should validate a complete SaaS financial model', () => {
      const saasModel: Formula[] = [
        {
          id: 'f1',
          lineItemId: 'ending_customers',
          expression: 'starting_customers + new_customers - churned_customers',
          dependencies: ['starting_customers', 'new_customers', 'churned_customers'],
          formulaType: 'calculation'
        },
        {
          id: 'f2',
          lineItemId: 'mrr',
          expression: 'ending_customers * average_price',
          dependencies: ['ending_customers', 'average_price'],
          formulaType: 'calculation'
        },
        {
          id: 'f3',
          lineItemId: 'arr',
          expression: 'mrr * 12',
          dependencies: ['mrr'],
          formulaType: 'calculation'
        },
        {
          id: 'f4',
          lineItemId: 'total_revenue',
          expression: 'mrr + expansion_revenue',
          dependencies: ['mrr', 'expansion_revenue'],
          formulaType: 'sum'
        },
        {
          id: 'f5',
          lineItemId: 'gross_profit',
          expression: 'total_revenue - cogs',
          dependencies: ['total_revenue', 'cogs'],
          formulaType: 'calculation'
        },
        {
          id: 'f6',
          lineItemId: 'gross_margin',
          expression: 'gross_profit / total_revenue',
          dependencies: ['gross_profit', 'total_revenue'],
          formulaType: 'ratio'
        },
        {
          id: 'f7',
          lineItemId: 'churn_rate',
          expression: 'churned_customers / starting_customers',
          dependencies: ['churned_customers', 'starting_customers'],
          formulaType: 'ratio'
        },
        {
          id: 'f8',
          lineItemId: 'ltv',
          expression: 'average_price / churn_rate',
          dependencies: ['average_price', 'churn_rate'],
          formulaType: 'calculation'
        }
      ]

      // Test syntax validation
      for (const formula of saasModel) {
        const syntaxResult = validator.validateSyntax(formula.expression)
        expect(syntaxResult.isValid).toBe(true)
      }

      // Test circular dependency detection
      const circularPaths = validator.detectCircularDependencies(saasModel)
      expect(circularPaths).toHaveLength(0)

      // Test industry standards
      for (const formula of saasModel) {
        const industryResult = validator.validateIndustryStandards(formula, 'saas', 'profitability-analysis')
        // Should have minimal warnings for a well-designed SaaS model
        expect(industryResult.warnings.length).toBeLessThan(3)
      }

      // Test with sample data
      const sampleInputs = {
        starting_customers: 1000,
        new_customers: 100,
        churned_customers: 50,
        average_price: 50,
        expansion_revenue: 5000,
        cogs: 15000
      }

      // Test key calculations
      const mrrFormula = saasModel.find(f => f.lineItemId === 'mrr')!
      const arrFormula = saasModel.find(f => f.lineItemId === 'arr')!
      const churnFormula = saasModel.find(f => f.lineItemId === 'churn_rate')!

      // Calculate intermediate values
      const endingCustomers = 1000 + 100 - 50 // 1050
      const mrr = endingCustomers * 50 // 52500
      const arr = mrr * 12 // 630000
      const churnRate = 50 / 1000 // 0.05

      const mrrResult = validator.evaluateFormula(mrrFormula, { ...sampleInputs, ending_customers: endingCustomers })
      const arrResult = validator.evaluateFormula(arrFormula, { ...sampleInputs, mrr })
      const churnResult = validator.evaluateFormula(churnFormula, sampleInputs)

      expect(mrrResult).toBe(52500)
      expect(arrResult).toBe(630000)
      expect(churnResult).toBe(0.05)
    })

    it('should validate a complete break-even analysis model', () => {
      const breakEvenModel: Formula[] = [
        {
          id: 'f1',
          lineItemId: 'total_fixed_costs',
          expression: 'rent + salaries + insurance + utilities',
          dependencies: ['rent', 'salaries', 'insurance', 'utilities'],
          formulaType: 'sum'
        },
        {
          id: 'f2',
          lineItemId: 'variable_cost_per_unit',
          expression: 'materials_per_unit + labor_per_unit',
          dependencies: ['materials_per_unit', 'labor_per_unit'],
          formulaType: 'sum'
        },
        {
          id: 'f3',
          lineItemId: 'contribution_margin_per_unit',
          expression: 'price_per_unit - variable_cost_per_unit',
          dependencies: ['price_per_unit', 'variable_cost_per_unit'],
          formulaType: 'calculation'
        },
        {
          id: 'f4',
          lineItemId: 'break_even_units',
          expression: 'total_fixed_costs / contribution_margin_per_unit',
          dependencies: ['total_fixed_costs', 'contribution_margin_per_unit'],
          formulaType: 'calculation'
        },
        {
          id: 'f5',
          lineItemId: 'break_even_revenue',
          expression: 'break_even_units * price_per_unit',
          dependencies: ['break_even_units', 'price_per_unit'],
          formulaType: 'calculation'
        }
      ]

      // Validate all formulas
      for (const formula of breakEvenModel) {
        const syntaxResult = validator.validateSyntax(formula.expression)
        expect(syntaxResult.isValid).toBe(true)
      }

      // No circular dependencies
      const circularPaths = validator.detectCircularDependencies(breakEvenModel)
      expect(circularPaths).toHaveLength(0)

      // Test with sample data
      const inputs = {
        rent: 5000,
        salaries: 15000,
        insurance: 1000,
        utilities: 2000,
        materials_per_unit: 10,
        labor_per_unit: 5,
        price_per_unit: 25
      }

      // Calculate step by step
      const totalFixedCosts = 5000 + 15000 + 1000 + 2000 // 23000
      const variableCostPerUnit = 10 + 5 // 15
      const contributionMarginPerUnit = 25 - 15 // 10
      const breakEvenUnits = 23000 / 10 // 2300
      const breakEvenRevenue = 2300 * 25 // 57500

      const results = {
        total_fixed_costs: validator.evaluateFormula(breakEvenModel[0], inputs),
        variable_cost_per_unit: validator.evaluateFormula(breakEvenModel[1], inputs),
        contribution_margin_per_unit: validator.evaluateFormula(breakEvenModel[2], { ...inputs, variable_cost_per_unit: variableCostPerUnit }),
        break_even_units: validator.evaluateFormula(breakEvenModel[3], { ...inputs, total_fixed_costs: totalFixedCosts, contribution_margin_per_unit: contributionMarginPerUnit }),
        break_even_revenue: validator.evaluateFormula(breakEvenModel[4], { ...inputs, break_even_units: breakEvenUnits })
      }

      expect(results.total_fixed_costs).toBe(23000)
      expect(results.variable_cost_per_unit).toBe(15)
      expect(results.contribution_margin_per_unit).toBe(10)
      expect(results.break_even_units).toBe(2300)
      expect(results.break_even_revenue).toBe(57500)
    })
  })
})