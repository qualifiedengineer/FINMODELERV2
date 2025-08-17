// import { TimeHierarchyCalculator, FinancialCalculationRules, INCOME_STATEMENT_RULES, BALANCE_SHEET_RULES, CASH_FLOW_RULES } from './timeHierarchyCalculator'

// Temporary simplified rules for basic testing
interface FinancialCalculationRules {
  distributionRules: Record<string, string>
  dependencies: Record<string, string[]>
}

const INCOME_STATEMENT_RULES: FinancialCalculationRules = {
  distributionRules: {},
  dependencies: {}
}

export interface FinancialRow {
  name: string
  category: string
  description?: string
  isCalculated: boolean
  isTotal: boolean
  hasChildren?: boolean
  indent?: boolean
  formula?: string
  dependencies?: string[]
  values: number[]
}

interface CalculationResult {
  updatedRows: FinancialRow[]
  affectedCells: Array<{ rowIndex: number, colIndex: number }>
}

export class FormulaCalculator {
  private rows: FinancialRow[]
  private dependencyGraph: Map<string, string[]> = new Map()
  private timeHierarchy: TimeHierarchyCalculator
  private calculationRules: FinancialCalculationRules
  private columns: string[]

  constructor(rows: FinancialRow[], columns: string[] = [], statementType: string = 'income-statement') {
    this.rows = [...rows]
    this.columns = columns
    // Temporarily disable time hierarchy for basic testing
    // this.timeHierarchy = new TimeHierarchyCalculator(columns)
    this.calculationRules = this.getCalculationRules(statementType)
    this.buildDependencyGraph()
  }

  private getCalculationRules(statementType: string): FinancialCalculationRules {
    switch (statementType) {
      case 'income-statement':
        return INCOME_STATEMENT_RULES
      case 'balance-sheet':
        return BALANCE_SHEET_RULES
      case 'cash-flow':
        return CASH_FLOW_RULES
      default:
        return INCOME_STATEMENT_RULES
    }
  }

  private buildDependencyGraph() {
    this.dependencyGraph.clear()
    
    this.rows.forEach((row, index) => {
      if (row.isCalculated && row.formula) {
        const dependencies = this.extractDependencies(row.formula)
        this.dependencyGraph.set(row.name, dependencies)
      }
    })
  }

  private extractDependencies(formula: string): string[] {
    const dependencies: string[] = []
    
    // Extract row names from formula
    // This handles formulas like "Total Revenue - Cost of Revenue"
    const rowNames = this.rows.map(row => row.name)
    
    rowNames.forEach(rowName => {
      if (formula.includes(rowName)) {
        dependencies.push(rowName)
      }
    })
    
    return dependencies
  }

  updateCell(rowIndex: number, colIndex: number, newValue: number): CalculationResult {
    const affectedCells: Array<{ rowIndex: number, colIndex: number }> = []
    
    // Don't update calculated cells directly
    if (this.rows[rowIndex].isCalculated) {
      return {
        updatedRows: [...this.rows],
        affectedCells: []
      }
    }
    
    // Update the cell value
    this.rows[rowIndex].values[colIndex] = newValue
    affectedCells.push({ rowIndex, colIndex })
    
    // Find all rows that depend on this row (formula dependencies)
    const changedRowName = this.rows[rowIndex].name
    const dependentRows = this.findDependentRows(changedRowName)
    
    // Recalculate dependent rows for this specific column only
    dependentRows.forEach(dependentRowName => {
      const dependentRowIndex = this.rows.findIndex(row => row.name === dependentRowName)
      if (dependentRowIndex !== -1) {
        this.recalculateRow(dependentRowIndex, colIndex)
        affectedCells.push({ rowIndex: dependentRowIndex, colIndex })
      }
    })

    return {
      updatedRows: [...this.rows],
      affectedCells
    }
  }



  private findDependentRows(changedRowName: string): string[] {
    const dependents: string[] = []
    
    this.dependencyGraph.forEach((dependencies, rowName) => {
      if (dependencies.includes(changedRowName)) {
        dependents.push(rowName)
      }
    })
    
    return dependents
  }

  private recalculateRow(rowIndex: number, colIndex: number) {
    const row = this.rows[rowIndex]
    if (!row.isCalculated || !row.formula) return

    const newValue = this.evaluateFormula(row.formula, colIndex)
    this.rows[rowIndex].values[colIndex] = newValue
  }

  private evaluateFormula(formula: string, colIndex: number): number {
    let expression = formula

    // Replace row names with their actual values
    this.rows.forEach(row => {
      if (expression.includes(row.name)) {
        const value = row.values[colIndex] || 0
        expression = expression.replace(new RegExp(row.name, 'g'), value.toString())
      }
    })

    // Evaluate the mathematical expression
    try {
      // Simple evaluation for basic arithmetic
      return this.safeEval(expression)
    } catch (error) {
      console.error('Formula evaluation error:', error)
      return 0
    }
  }

  private safeEval(expression: string): number {
    // Remove any non-mathematical characters for security
    const sanitized = expression.replace(/[^0-9+\-*/().\s]/g, '')
    
    // Use Function constructor for safe evaluation
    try {
      return new Function('return ' + sanitized)()
    } catch {
      return 0
    }
  }

  getRows(): FinancialRow[] {
    return [...this.rows]
  }
}

// Income Statement Formula Definitions
export const INCOME_STATEMENT_FORMULAS = {
  // Revenue
  'Total Revenue': 'Product Revenue + Service Revenue + Other Revenue',
  
  // Cost of Goods Sold
  'Total Cost of Goods Sold': 'Direct Material Costs + Direct Labor Costs + Manufacturing Overhead',
  
  // Gross Profit
  'Gross Profit': 'Total Revenue - Total Cost of Goods Sold',
  
  // Operating Expenses
  'Selling, General & Administrative': 'Marketing & Advertising + Salaries & Wages + Office Expenses',
  'Total Operating Expenses': 'Selling, General & Administrative + Research & Development + Depreciation & Amortization',
  
  // Operating Income
  'Operating Income': 'Gross Profit - Total Operating Expenses',
  
  // Non-Operating
  'Total Non-Operating Items': 'Interest Income + Interest Expense + Investment Gains/Losses + Foreign Exchange Gains/Losses',
  
  // Pre-tax Income
  'Income Before Tax': 'Operating Income + Total Non-Operating Items',
  
  // Tax
  'Total Income Tax Expense': 'Current Tax + Deferred Tax',
  
  // Net Income
  'Net Income': 'Income Before Tax - Total Income Tax Expense',
  
  // Earnings Allocation
  'Net Income to Common Shareholders': 'Net Income - Preferred Dividends',
  
  // EPS
  'Basic EPS': 'Net Income to Common Shareholders / Basic Average Shares',
  'Diluted EPS': 'Net Income to Common Shareholders / Diluted Average Shares'
}

// Enhanced Income Statement Row Generator with Proper Hierarchy
export function generateIncomeStatementWithFormulas(industry: string, companySize: string, periodCount: number) {
  const baseRevenue = getBaseRevenue(companySize)
  const growthRate = getIndustryGrowthRate(industry)
  const totalColumns = periodCount + 1 // TTM + periods

  const rows: FinancialRow[] = [
    // === 1. REVENUE ===
    {
      name: 'Product Revenue',
      category: 'revenue',
      description: 'Revenue from product sales',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.70)
      )
    },
    {
      name: 'Service Revenue',
      category: 'revenue',
      description: 'Revenue from services',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.25)
      )
    },
    {
      name: 'Other Revenue',
      category: 'revenue',
      description: 'Other miscellaneous revenue',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.05)
      )
    },
    {
      name: 'Total Revenue',
      category: 'revenue',
      description: 'Total sales revenue from all sources',
      isCalculated: true,
      isTotal: true,
      hasChildren: true,
      formula: 'Product Revenue + Service Revenue + Other Revenue',
      dependencies: ['Product Revenue', 'Service Revenue', 'Other Revenue'],
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1))
      )
    },

    // === 2. COST OF GOODS SOLD ===
    {
      name: 'Direct Material Costs',
      category: 'cogs',
      description: 'Cost of raw materials and components',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.35)
      )
    },
    {
      name: 'Direct Labor Costs',
      category: 'cogs',
      description: 'Direct labor costs for production',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.20)
      )
    },
    {
      name: 'Manufacturing Overhead',
      category: 'cogs',
      description: 'Indirect manufacturing costs',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.10)
      )
    },
    {
      name: 'Total Cost of Goods Sold',
      category: 'cogs',
      description: 'Total direct costs of producing goods or services',
      isCalculated: true,
      isTotal: true,
      hasChildren: true,
      formula: 'Direct Material Costs + Direct Labor Costs + Manufacturing Overhead',
      dependencies: ['Direct Material Costs', 'Direct Labor Costs', 'Manufacturing Overhead'],
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.65)
      )
    },

    // === 3. GROSS PROFIT ===
    {
      name: 'Gross Profit',
      category: 'gross_profit',
      description: 'Revenue minus Cost of Goods Sold',
      isCalculated: true,
      isTotal: true,
      formula: 'Total Revenue - Total Cost of Goods Sold',
      dependencies: ['Total Revenue', 'Total Cost of Goods Sold'],
      values: Array.from({ length: totalColumns }, (_, i) => {
        const revenue = baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1)
        const cogs = revenue * 0.65
        return Math.round(revenue - cogs)
      })
    },

    // === 4. OPERATING EXPENSES ===
    {
      name: 'Marketing & Advertising',
      category: 'sga',
      description: 'Marketing and advertising expenses',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.08)
      )
    },
    {
      name: 'Salaries & Wages',
      category: 'sga',
      description: 'Employee salaries and wages',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.12)
      )
    },
    {
      name: 'Office Expenses',
      category: 'sga',
      description: 'Office rent, utilities, and other expenses',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.03)
      )
    },
    {
      name: 'Selling, General & Administrative',
      category: 'sga',
      description: 'Total SG&A expenses',
      isCalculated: true,
      isTotal: false,
      indent: true,
      formula: 'Marketing & Advertising + Salaries & Wages + Office Expenses',
      dependencies: ['Marketing & Advertising', 'Salaries & Wages', 'Office Expenses'],
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.23)
      )
    },
    {
      name: 'Research & Development',
      category: 'opex',
      description: 'Research and development expenses',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.05)
      )
    },
    {
      name: 'Depreciation & Amortization',
      category: 'opex',
      description: 'Depreciation and amortization expenses',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.02)
      )
    },
    {
      name: 'Total Operating Expenses',
      category: 'opex',
      description: 'Total operating expenses',
      isCalculated: true,
      isTotal: true,
      hasChildren: true,
      formula: 'Selling, General & Administrative + Research & Development + Depreciation & Amortization',
      dependencies: ['Selling, General & Administrative', 'Research & Development', 'Depreciation & Amortization'],
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.30)
      )
    },

    // === 5. OPERATING INCOME ===
    {
      name: 'Operating Income',
      category: 'operating_income',
      description: 'Earnings before interest and taxes (EBIT)',
      isCalculated: true,
      isTotal: true,
      formula: 'Gross Profit - Total Operating Expenses',
      dependencies: ['Gross Profit', 'Total Operating Expenses'],
      values: Array.from({ length: totalColumns }, (_, i) => {
        const revenue = baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1)
        const grossProfit = revenue * 0.35
        const opex = revenue * 0.30
        return Math.round(grossProfit - opex)
      })
    },

    // === 6. NON-OPERATING ITEMS ===
    {
      name: 'Interest Income',
      category: 'non_operating',
      description: 'Income from interest-bearing investments',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.002)
      )
    },
    {
      name: 'Interest Expense',
      category: 'non_operating',
      description: 'Interest expense on debt',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(-baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.007)
      )
    },
    {
      name: 'Investment Gains/Losses',
      category: 'non_operating',
      description: 'Gains or losses on investments',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, () => 0)
    },
    {
      name: 'Foreign Exchange Gains/Losses',
      category: 'non_operating',
      description: 'Foreign exchange gains or losses',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, () => 0)
    },
    {
      name: 'Total Non-Operating Items',
      category: 'non_operating',
      description: 'Total non-operating income and expenses',
      isCalculated: true,
      isTotal: false,
      formula: 'Interest Income + Interest Expense + Investment Gains/Losses + Foreign Exchange Gains/Losses',
      dependencies: ['Interest Income', 'Interest Expense', 'Investment Gains/Losses', 'Foreign Exchange Gains/Losses'],
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(-baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.005)
      )
    },

    // === 7. INCOME BEFORE TAX ===
    {
      name: 'Income Before Tax',
      category: 'pretax',
      description: 'Earnings before taxes',
      isCalculated: true,
      isTotal: true,
      formula: 'Operating Income + Total Non-Operating Items',
      dependencies: ['Operating Income', 'Total Non-Operating Items'],
      values: Array.from({ length: totalColumns }, (_, i) => {
        const revenue = baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1)
        const operatingIncome = revenue * 0.05
        const nonOperating = -revenue * 0.005
        return Math.round(operatingIncome + nonOperating)
      })
    },

    // === 8. INCOME TAX EXPENSE ===
    {
      name: 'Current Tax',
      category: 'tax',
      description: 'Current year tax expense',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => {
        const revenue = baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1)
        const pretaxIncome = revenue * 0.045
        return Math.round(pretaxIncome * 0.21) // 21% current tax rate
      })
    },
    {
      name: 'Deferred Tax',
      category: 'tax',
      description: 'Deferred tax expense',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => {
        const revenue = baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1)
        const pretaxIncome = revenue * 0.045
        return Math.round(pretaxIncome * 0.04) // 4% deferred tax
      })
    },
    {
      name: 'Total Income Tax Expense',
      category: 'tax',
      description: 'Total income tax expense',
      isCalculated: true,
      isTotal: true,
      formula: 'Current Tax + Deferred Tax',
      dependencies: ['Current Tax', 'Deferred Tax'],
      values: Array.from({ length: totalColumns }, (_, i) => {
        const revenue = baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1)
        const pretaxIncome = revenue * 0.045
        return Math.round(pretaxIncome * 0.25) // 25% total tax rate
      })
    },

    // === 9. NET INCOME ===
    {
      name: 'Net Income',
      category: 'net_income',
      description: 'Net income after taxes',
      isCalculated: true,
      isTotal: true,
      formula: 'Income Before Tax - Total Income Tax Expense',
      dependencies: ['Income Before Tax', 'Total Income Tax Expense'],
      values: Array.from({ length: totalColumns }, (_, i) => {
        const revenue = baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1)
        const pretaxIncome = revenue * 0.045
        const tax = pretaxIncome * 0.25
        return Math.round(pretaxIncome - tax)
      })
    },

    // === 10. EARNINGS ALLOCATION ===
    {
      name: 'Preferred Dividends',
      category: 'allocation',
      description: 'Dividends paid to preferred shareholders',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, () => 0)
    },
    {
      name: 'Net Income to Common Shareholders',
      category: 'allocation',
      description: 'Net income available to common shareholders',
      isCalculated: true,
      isTotal: true,
      formula: 'Net Income - Preferred Dividends',
      dependencies: ['Net Income', 'Preferred Dividends'],
      values: Array.from({ length: totalColumns }, (_, i) => {
        const revenue = baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1)
        const netIncome = revenue * 0.03375
        return Math.round(netIncome)
      })
    },

    // === 11. EARNINGS PER SHARE ===
    {
      name: 'Basic Average Shares',
      category: 'shares',
      description: 'Weighted average shares outstanding (basic)',
      isCalculated: false,
      isTotal: false,
      values: Array.from({ length: totalColumns }, () => 1000000) // 1M shares
    },
    {
      name: 'Diluted Average Shares',
      category: 'shares',
      description: 'Weighted average shares outstanding (diluted)',
      isCalculated: false,
      isTotal: false,
      values: Array.from({ length: totalColumns }, () => 1050000) // 1.05M shares
    },
    {
      name: 'Basic EPS',
      category: 'eps',
      description: 'Basic earnings per share',
      isCalculated: true,
      isTotal: false,
      formula: 'Net Income to Common Shareholders / Basic Average Shares',
      dependencies: ['Net Income to Common Shareholders', 'Basic Average Shares'],
      values: Array.from({ length: totalColumns }, (_, i) => {
        const revenue = baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1)
        const netIncome = revenue * 0.03375
        return Math.round((netIncome / 1000000) * 100) / 100 // Round to 2 decimal places
      })
    },
    {
      name: 'Diluted EPS',
      category: 'eps',
      description: 'Diluted earnings per share',
      isCalculated: true,
      isTotal: false,
      formula: 'Net Income to Common Shareholders / Diluted Average Shares',
      dependencies: ['Net Income to Common Shareholders', 'Diluted Average Shares'],
      values: Array.from({ length: totalColumns }, (_, i) => {
        const revenue = baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1)
        const netIncome = revenue * 0.03375
        return Math.round((netIncome / 1050000) * 100) / 100 // Round to 2 decimal places
      })
    }
  ]

  return rows
}

function getBaseRevenue(companySize: string): number {
  switch (companySize) {
    case 'Startup': return 1000000 // $1M
    case 'Small Business': return 10000000 // $10M
    case 'Mid-Market': return 100000000 // $100M
    case 'Enterprise': return 1000000000 // $1B
    default: return 10000000
  }
}

function getIndustryGrowthRate(industry: string): number {
  const growthRates: Record<string, number> = {
    'Technology': 0.15,
    'Healthcare': 0.08,
    'Financial Services': 0.06,
    'Manufacturing': 0.05,
    'Retail': 0.04,
    'Real Estate': 0.07,
    'Energy': 0.03,
    'Consumer Goods': 0.05,
    'Media & Entertainment': 0.10,
    'Other': 0.06
  }
  
  return growthRates[industry] || 0.06
}