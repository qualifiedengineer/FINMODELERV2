import { FinancialRow } from './incomeStatementGenerator'

interface CalculationResult {
  updatedRows: FinancialRow[]
  affectedCells: Array<{ rowIndex: number, colIndex: number }>
}

export class SimpleFormulaCalculator {
  private rows: FinancialRow[]

  constructor(rows: FinancialRow[]) {
    this.rows = [...rows]
    this.calculateAllFormulas()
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
    
    // Recalculate all formulas
    this.calculateAllFormulas()
    
    // Find all calculated rows for affected cells
    this.rows.forEach((row, idx) => {
      if (row.isCalculated) {
        affectedCells.push({ rowIndex: idx, colIndex })
      }
    })

    return {
      updatedRows: [...this.rows],
      affectedCells
    }
  }

  private calculateAllFormulas() {
    // Calculate formulas in the correct order based on dependencies
    const incomeStatementOrder = [
      'Total Revenue',
      'Total COGS', 
      'Gross Profit',
      'SG&A',
      'Total Operating Expenses',
      'Operating Income',
      'Net Non-Operating',
      'Pretax Income',
      'Total Tax Provision',
      'Net Income',
      'Net Income to Common Shareholders',
      'Basic EPS',
      'Diluted EPS'
    ]

    const cashFlowOrder = [
      'Operating Cash Flow',
      'Investing Cash Flow', 
      'Financing Cash Flow',
      'Net Change in Cash',
      'Ending Cash Balance'
    ]

    // Determine which calculation order to use based on the rows present
    const hasCashFlowRows = this.rows.some(row => row.name === 'Operating Cash Flow')
    const calculationOrder = hasCashFlowRows ? cashFlowOrder : incomeStatementOrder

    calculationOrder.forEach(rowName => {
      const rowIndex = this.rows.findIndex(row => row.name === rowName)
      if (rowIndex !== -1) {
        this.calculateRow(rowIndex)
      }
    })

    // Also calculate any other calculated rows that weren't in the predefined order
    this.rows.forEach((row, index) => {
      if (row.isCalculated && !calculationOrder.includes(row.name)) {
        this.calculateRow(index)
      }
    })
  }

  private calculateRow(rowIndex: number) {
    const row = this.rows[rowIndex]
    if (!row.isCalculated || !row.formula || !row.dependencies) return

    // Calculate for each column
    for (let colIndex = 0; colIndex < row.values.length; colIndex++) {
      row.values[colIndex] = this.evaluateFormula(row.formula, colIndex)
    }
  }

  private evaluateFormula(formula: string, colIndex: number): number {
    let expression = formula

    // Sort rows by name length (descending) to avoid partial matches
    const sortedRows = [...this.rows].sort((a, b) => b.name.length - a.name.length)

    // Replace row names with their actual values
    sortedRows.forEach(row => {
      if (expression.includes(row.name)) {
        const value = row.values[colIndex] || 0
        // Escape special regex characters and use word boundaries
        const escapedName = row.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const regex = new RegExp('\\b' + escapedName + '\\b', 'g')
        expression = expression.replace(regex, `(${value})`)
      }
    })

    // Evaluate the mathematical expression
    try {
      // Clean up the expression
      expression = expression.replace(/\s+/g, ' ').trim()
      
      // Simple evaluation for basic arithmetic
      return this.safeEval(expression)
    } catch (error) {
      console.error('Formula evaluation error:', error, 'Original formula:', formula, 'Expression:', expression)
      return 0
    }
  }

  private safeEval(expression: string): number {
    // Remove any non-mathematical characters for security
    const sanitized = expression.replace(/[^0-9+\-*/().\s]/g, '')
    
    // Handle empty or invalid expressions
    if (!sanitized.trim() || sanitized.trim() === '()') {
      return 0
    }
    
    // Use Function constructor for safe evaluation
    try {
      const result = new Function('return ' + sanitized)()
      return isNaN(result) ? 0 : Number(result)
    } catch (error) {
      console.error('Safe eval error:', error, 'Original:', expression, 'Sanitized:', sanitized)
      return 0
    }
  }

  recalculateAll(): CalculationResult {
    this.calculateAllFormulas()
    return {
      updatedRows: [...this.rows],
      affectedCells: this.rows.map((_, rowIndex) => ({ rowIndex, colIndex: 0 }))
    }
  }

  getRows(): FinancialRow[] {
    return [...this.rows]
  }
}