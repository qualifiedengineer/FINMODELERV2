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

export function generateIncomeStatement(industry: string, companySize: string, periodCount: number): FinancialRow[] {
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
      description: 'Total Revenue = Product Revenue + Service Revenue + Other Revenue',
      isCalculated: true,
      isTotal: true,
      hasChildren: true,
      formula: 'Product Revenue + Service Revenue + Other Revenue',
      dependencies: ['Product Revenue', 'Service Revenue', 'Other Revenue'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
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
      name: 'Total COGS',
      category: 'cogs',
      description: 'Total COGS = Direct Material Costs + Direct Labor Costs + Manufacturing Overhead',
      isCalculated: true,
      isTotal: true,
      hasChildren: true,
      formula: 'Direct Material Costs + Direct Labor Costs + Manufacturing Overhead',
      dependencies: ['Direct Material Costs', 'Direct Labor Costs', 'Manufacturing Overhead'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
    },

    // === 3. GROSS PROFIT ===
    {
      name: 'Gross Profit',
      category: 'gross_profit',
      description: 'Gross Profit = Total Revenue - Total COGS',
      isCalculated: true,
      isTotal: true,
      formula: 'Total Revenue - Total COGS',
      dependencies: ['Total Revenue', 'Total COGS'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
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
      name: 'SG&A',
      category: 'sga',
      description: 'SG&A = Marketing & Advertising + Salaries & Wages + Office Expenses',
      isCalculated: true,
      isTotal: false,
      indent: true,
      formula: 'Marketing & Advertising + Salaries & Wages + Office Expenses',
      dependencies: ['Marketing & Advertising', 'Salaries & Wages', 'Office Expenses'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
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
      description: 'Total Operating Expenses = SG&A + Research & Development + Depreciation & Amortization',
      isCalculated: true,
      isTotal: true,
      hasChildren: true,
      formula: 'SG&A + Research & Development + Depreciation & Amortization',
      dependencies: ['SG&A', 'Research & Development', 'Depreciation & Amortization'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
    },

    // === 5. OPERATING INCOME ===
    {
      name: 'Operating Income',
      category: 'operating_income',
      description: 'Operating Income = Gross Profit - Total Operating Expenses',
      isCalculated: true,
      isTotal: true,
      formula: 'Gross Profit - Total Operating Expenses',
      dependencies: ['Gross Profit', 'Total Operating Expenses'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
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
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.007)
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
      name: 'Net Non-Operating',
      category: 'non_operating',
      description: 'Net Non-Operating = Interest Income - Interest Expense + Investment Gains/Losses + Foreign Exchange Gains/Losses',
      isCalculated: true,
      isTotal: false,
      formula: 'Interest Income - Interest Expense + Investment Gains/Losses + Foreign Exchange Gains/Losses',
      dependencies: ['Interest Income', 'Interest Expense', 'Investment Gains/Losses', 'Foreign Exchange Gains/Losses'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
    },

    // === 7. INCOME BEFORE TAX ===
    {
      name: 'Pretax Income',
      category: 'pretax',
      description: 'Pretax Income = Operating Income + Net Non-Operating',
      isCalculated: true,
      isTotal: true,
      formula: 'Operating Income + Net Non-Operating',
      dependencies: ['Operating Income', 'Net Non-Operating'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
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
        return Math.round(revenue * 0.01) // Placeholder - will be calculated based on pretax income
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
        return Math.round(revenue * 0.005) // Placeholder
      })
    },
    {
      name: 'Total Tax Provision',
      category: 'tax',
      description: 'Total Tax Provision = Current Tax + Deferred Tax',
      isCalculated: true,
      isTotal: true,
      formula: 'Current Tax + Deferred Tax',
      dependencies: ['Current Tax', 'Deferred Tax'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
    },

    // === 9. NET INCOME ===
    {
      name: 'Net Income',
      category: 'net_income',
      description: 'Net Income = Pretax Income - Total Tax Provision',
      isCalculated: true,
      isTotal: true,
      formula: 'Pretax Income - Total Tax Provision',
      dependencies: ['Pretax Income', 'Total Tax Provision'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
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
      description: 'Net Income to Common = Net Income - Preferred Dividends',
      isCalculated: true,
      isTotal: true,
      formula: 'Net Income - Preferred Dividends',
      dependencies: ['Net Income', 'Preferred Dividends'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
    },

    // === 11. EARNINGS PER SHARE ===
    {
      name: 'Weighted Average Shares Outstanding',
      category: 'shares',
      description: 'Weighted average shares outstanding (basic)',
      isCalculated: false,
      isTotal: false,
      values: Array.from({ length: totalColumns }, () => 1000000) // 1M shares
    },
    {
      name: 'Weighted Average Diluted Shares',
      category: 'shares',
      description: 'Weighted average shares outstanding (diluted)',
      isCalculated: false,
      isTotal: false,
      values: Array.from({ length: totalColumns }, () => 1050000) // 1.05M shares
    },
    {
      name: 'Basic EPS',
      category: 'eps',
      description: 'Basic EPS = Net Income to Common Shareholders / Weighted Average Shares Outstanding',
      isCalculated: true,
      isTotal: false,
      formula: 'Net Income to Common Shareholders / Weighted Average Shares Outstanding',
      dependencies: ['Net Income to Common Shareholders', 'Weighted Average Shares Outstanding'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
    },
    {
      name: 'Diluted EPS',
      category: 'eps',
      description: 'Diluted EPS = Net Income to Common Shareholders / Weighted Average Diluted Shares',
      isCalculated: true,
      isTotal: false,
      formula: 'Net Income to Common Shareholders / Weighted Average Diluted Shares',
      dependencies: ['Net Income to Common Shareholders', 'Weighted Average Diluted Shares'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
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