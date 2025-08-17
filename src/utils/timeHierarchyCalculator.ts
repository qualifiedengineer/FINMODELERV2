interface TimeHierarchy {
  year: number
  quarter?: number  // 1-4
  month?: number    // 1-12
}

interface TimeMapping {
  period: string
  hierarchy: TimeHierarchy
  level: 'year' | 'quarter' | 'month'
}

export class TimeHierarchyCalculator {
  private timeMappings: TimeMapping[] = []
  
  constructor(columns: string[]) {
    this.buildTimeMappings(columns)
  }

  private buildTimeMappings(columns: string[]) {
    this.timeMappings = []
    
    columns.forEach((column, index) => {
      if (column === 'TTM') return // Skip TTM
      
      const mapping = this.parseTimeColumn(column)
      if (mapping) {
        this.timeMappings.push({
          period: column,
          hierarchy: mapping,
          level: this.determineLevel(mapping)
        })
      }
    })
  }

  private parseTimeColumn(column: string): TimeHierarchy | null {
    // Parse year format: "2024", "2025"
    const yearMatch = column.match(/^(\d{4})$/)
    if (yearMatch) {
      return { year: parseInt(yearMatch[1]) }
    }

    // Parse quarter format: "Q1 2024", "Q2 2024"
    const quarterMatch = column.match(/^Q([1-4])\s+(\d{4})$/)
    if (quarterMatch) {
      return { 
        year: parseInt(quarterMatch[2]), 
        quarter: parseInt(quarterMatch[1]) 
      }
    }

    // Parse month format: "Jan 2024", "Feb 2024"
    const monthMatch = column.match(/^(\w{3})\s+(\d{4})$/)
    if (monthMatch) {
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                         'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      const monthIndex = monthNames.indexOf(monthMatch[1])
      if (monthIndex !== -1) {
        return { 
          year: parseInt(monthMatch[2]), 
          month: monthIndex + 1,
          quarter: Math.ceil((monthIndex + 1) / 3)
        }
      }
    }

    return null
  }

  private determineLevel(hierarchy: TimeHierarchy): 'year' | 'quarter' | 'month' {
    if (hierarchy.month) return 'month'
    if (hierarchy.quarter) return 'quarter'
    return 'year'
  }

  // Find all periods that should be updated when a specific period changes
  getAffectedPeriods(changedPeriod: string): {
    distribute: string[],  // Periods to distribute value to
    aggregate: string[]    // Periods to aggregate value to
  } {
    const changedMapping = this.timeMappings.find(m => m.period === changedPeriod)
    if (!changedMapping) return { distribute: [], aggregate: [] }

    const distribute: string[] = []
    const aggregate: string[] = []

    this.timeMappings.forEach(mapping => {
      if (mapping.period === changedPeriod) return

      // Downward distribution (higher level affects lower levels)
      if (this.shouldDistribute(changedMapping, mapping)) {
        distribute.push(mapping.period)
      }

      // Upward aggregation (lower level affects higher levels)
      if (this.shouldAggregate(changedMapping, mapping)) {
        aggregate.push(mapping.period)
      }
    })

    return { distribute, aggregate }
  }

  private shouldDistribute(from: TimeMapping, to: TimeMapping): boolean {
    // Year → Quarters in that year
    if (from.level === 'year' && to.level === 'quarter') {
      return from.hierarchy.year === to.hierarchy.year
    }

    // Year → Months in that year
    if (from.level === 'year' && to.level === 'month') {
      return from.hierarchy.year === to.hierarchy.year
    }

    // Quarter → Months in that quarter
    if (from.level === 'quarter' && to.level === 'month') {
      return from.hierarchy.year === to.hierarchy.year && 
             from.hierarchy.quarter === to.hierarchy.quarter
    }

    return false
  }

  private shouldAggregate(from: TimeMapping, to: TimeMapping): boolean {
    // Months → Quarter containing those months
    if (from.level === 'month' && to.level === 'quarter') {
      return from.hierarchy.year === to.hierarchy.year && 
             from.hierarchy.quarter === to.hierarchy.quarter
    }

    // Months → Year containing those months
    if (from.level === 'month' && to.level === 'year') {
      return from.hierarchy.year === to.hierarchy.year
    }

    // Quarters → Year containing those quarters
    if (from.level === 'quarter' && to.level === 'year') {
      return from.hierarchy.year === to.hierarchy.year
    }

    return false
  }

  // Get the number of child periods for distribution
  getDistributionCount(fromPeriod: string, toPeriods: string[]): number {
    const fromMapping = this.timeMappings.find(m => m.period === fromPeriod)
    if (!fromMapping) return 1

    // Count how many periods we're distributing to
    return toPeriods.length
  }

  // Get all sibling periods for aggregation
  getSiblingPeriods(period: string): string[] {
    const mapping = this.timeMappings.find(m => m.period === period)
    if (!mapping) return []

    return this.timeMappings
      .filter(m => {
        if (m.period === period) return false
        
        // Same level siblings
        if (mapping.level === 'quarter' && m.level === 'quarter') {
          return mapping.hierarchy.year === m.hierarchy.year
        }
        
        if (mapping.level === 'month' && m.level === 'month') {
          return mapping.hierarchy.year === m.hierarchy.year &&
                 mapping.hierarchy.quarter === m.hierarchy.quarter
        }
        
        return false
      })
      .map(m => m.period)
  }
}

// Financial Statement Specific Calculation Rules
export interface FinancialCalculationRules {
  // Rules for how different line items should be distributed/aggregated
  distributionRules: Record<string, 'even' | 'seasonal' | 'weighted'>
  seasonalityFactors?: Record<string, number[]> // Monthly factors for seasonal items
  dependencies: Record<string, string[]> // Which items depend on others
}

export const INCOME_STATEMENT_RULES: FinancialCalculationRules = {
  distributionRules: {
    'Total Revenue': 'seasonal',
    'Cost of Revenue': 'seasonal', 
    'Operating Expense': 'even',
    'Tax Provision': 'even',
    'Basic Average Shares': 'even',
    'Diluted Average Shares': 'even'
  },
  seasonalityFactors: {
    'Total Revenue': [0.08, 0.07, 0.09, 0.08, 0.08, 0.09, 0.07, 0.08, 0.09, 0.10, 0.11, 0.12], // Higher in Q4
    'Cost of Revenue': [0.08, 0.07, 0.09, 0.08, 0.08, 0.09, 0.07, 0.08, 0.09, 0.10, 0.11, 0.12]
  },
  dependencies: {
    'Gross Profit': ['Total Revenue', 'Cost of Revenue'],
    'Operating Income': ['Gross Profit', 'Operating Expense'],
    'Pretax Income': ['Operating Income', 'Net Non Operating Interest Income', 'Other Income Expense'],
    'Net Income Common Stockholders': ['Pretax Income', 'Tax Provision'],
    'Diluted NI Available to Com Stockholders': ['Net Income Common Stockholders'],
    'Basic EPS': ['Net Income Common Stockholders', 'Basic Average Shares'],
    'Diluted EPS': ['Diluted NI Available to Com Stockholders', 'Diluted Average Shares']
  }
}

export const BALANCE_SHEET_RULES: FinancialCalculationRules = {
  distributionRules: {
    'Cash And Cash Equivalents': 'even',
    'Accounts Receivable': 'seasonal',
    'Inventory': 'seasonal',
    'Property Plant Equipment': 'even',
    'Accounts Payable': 'seasonal',
    'Short Term Debt': 'even',
    'Long Term Debt': 'even',
    'Common Stock': 'even',
    'Retained Earnings': 'even'
  },
  seasonalityFactors: {
    'Accounts Receivable': [0.08, 0.07, 0.09, 0.08, 0.08, 0.09, 0.07, 0.08, 0.09, 0.10, 0.11, 0.12],
    'Inventory': [0.10, 0.08, 0.08, 0.08, 0.08, 0.08, 0.08, 0.08, 0.08, 0.09, 0.10, 0.11],
    'Accounts Payable': [0.08, 0.07, 0.09, 0.08, 0.08, 0.09, 0.07, 0.08, 0.09, 0.10, 0.11, 0.12]
  },
  dependencies: {
    'Total Current Assets': ['Cash And Cash Equivalents', 'Accounts Receivable', 'Inventory', 'Other Current Assets'],
    'Total Assets': ['Total Current Assets', 'Property Plant Equipment', 'Other Non Current Assets'],
    'Total Current Liabilities': ['Accounts Payable', 'Short Term Debt', 'Other Current Liabilities'],
    'Total Liabilities': ['Total Current Liabilities', 'Long Term Debt', 'Other Non Current Liabilities'],
    'Total Stockholders Equity': ['Common Stock', 'Retained Earnings', 'Other Stockholders Equity'],
    'Total Liabilities And Stockholders Equity': ['Total Liabilities', 'Total Stockholders Equity']
  }
}

export const CASH_FLOW_RULES: FinancialCalculationRules = {
  distributionRules: {
    'Net Income': 'seasonal',
    'Depreciation And Amortization': 'even',
    'Changes In Working Capital': 'seasonal',
    'Capital Expenditures': 'even',
    'Debt Issuance': 'even',
    'Dividend Payments': 'quarterly' // Typically paid quarterly
  },
  seasonalityFactors: {
    'Net Income': [0.08, 0.07, 0.09, 0.08, 0.08, 0.09, 0.07, 0.08, 0.09, 0.10, 0.11, 0.12],
    'Changes In Working Capital': [0.12, 0.08, 0.08, 0.08, 0.08, 0.08, 0.08, 0.08, 0.08, 0.08, 0.08, 0.12]
  },
  dependencies: {
    'Operating Cash Flow': ['Net Income', 'Depreciation And Amortization', 'Changes In Working Capital'],
    'Investing Cash Flow': ['Capital Expenditures', 'Acquisitions', 'Asset Sales'],
    'Financing Cash Flow': ['Debt Issuance', 'Debt Repayment', 'Dividend Payments', 'Share Repurchases'],
    'Net Change In Cash': ['Operating Cash Flow', 'Investing Cash Flow', 'Financing Cash Flow']
  }
}