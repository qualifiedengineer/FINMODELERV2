import { AppConfig } from '../components/FinanceApp'
import { generateIncomeStatementWithFormulas } from './formulaCalculator'
import { generateBalanceSheetWithFormulas } from './balanceSheetFormulas'
import { generateSaasBusinessModel } from './saasBusinessModelGenerator'

export function generateFinancialData(config: AppConfig) {
  const { statementType, industry, timeScale, companySize } = config

  // Handle SaaS business model separately
  if (statementType === 'saas-business-model') {
    return generateSaasBusinessModel(config)
  }

  // Generate time periods based on timeScale
  const columns = generateTimePeriods(timeScale)
  
  // Generate rows based on statement type
  const rows = generateRows(statementType, industry, companySize, columns.length)

  return {
    columns,
    rows
  }
}

function generateTimePeriods(timeScale: string): string[] {
  const currentYear = new Date().getFullYear()
  
  switch (timeScale) {
    case 'Monthly':
      return Array.from({ length: 12 }, (_, i) => {
        const month = new Date(currentYear, i).toLocaleDateString('en-US', { month: 'short' })
        return `${month} ${currentYear}`
      })
    
    case 'Quarterly':
      return [`Q1 ${currentYear}`, `Q2 ${currentYear}`, `Q3 ${currentYear}`, `Q4 ${currentYear}`]
    
    case 'Annual':
      return [`${currentYear - 2}`, `${currentYear - 1}`, `${currentYear}`, `${currentYear + 1}`]
    
    case '3-Year Projection':
      return [`${currentYear}`, `${currentYear + 1}`, `${currentYear + 2}`]
    
    case '5-Year Projection':
      return Array.from({ length: 5 }, (_, i) => `${currentYear + i}`)
    
    default:
      return [`${currentYear}`, `${currentYear + 1}`, `${currentYear + 2}`]
  }
}

function generateRows(statementType: string, industry: string, companySize: string, periodCount: number) {
  switch (statementType) {
    case 'income-statement':
      return generateIncomeStatementWithFormulas(industry, companySize, periodCount)
    
    case 'balance-sheet':
      return generateBalanceSheetWithFormulas(industry, companySize, periodCount)
    
    case 'cash-flow-statement':
      // This will be handled by the FinancialGrid component directly
      return []
    
    case 'saas-business-model':
      // Return empty array - SaaS model has its own generator
      return []
    
    default:
      return []
  }
}

function generateIncomeStatementRows(industry: string, companySize: string, periodCount: number) {
  const baseRevenue = getBaseRevenue(companySize)
  const growthRate = getIndustryGrowthRate(industry)
  
  // Add TTM column (index 0) plus the requested periods
  const totalColumns = periodCount + 1
  
  return [
    // Revenue Section
    {
      name: 'Total Revenue',
      category: 'revenue',
      description: 'Total sales revenue',
      isCalculated: false,
      isTotal: true,
      hasChildren: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1))
      )
    },
    
    // Cost of Revenue
    {
      name: 'Cost of Revenue',
      category: 'cogs',
      description: 'Direct costs of producing goods/services',
      isCalculated: false,
      isTotal: false,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.65)
      )
    },
    
    // Gross Profit (Calculated)
    {
      name: 'Gross Profit',
      category: 'gross_profit',
      description: 'Revenue minus Cost of Revenue',
      isCalculated: true,
      isTotal: true,
      formula: 'Total Revenue - Cost of Revenue',
      values: Array.from({ length: totalColumns }, (_, i) => {
        const revenue = baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1)
        const cogs = revenue * 0.65
        return Math.round(revenue - cogs)
      })
    },
    
    // Operating Expenses
    {
      name: 'Operating Expense',
      category: 'opex',
      description: 'Total operating expenses',
      isCalculated: false,
      isTotal: true,
      hasChildren: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.25)
      )
    },
    
    // Operating Income (Calculated)
    {
      name: 'Operating Income',
      category: 'operating_income',
      description: 'Earnings before interest and taxes',
      isCalculated: true,
      isTotal: true,
      formula: 'Gross Profit - Operating Expense',
      values: Array.from({ length: totalColumns }, (_, i) => {
        const revenue = baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1)
        const grossProfit = revenue * 0.35
        const totalOpex = revenue * 0.25
        return Math.round(grossProfit - totalOpex)
      })
    },

    // Net Non Operating Interest Income
    {
      name: 'Net Non Operating Interest Income',
      category: 'interest',
      description: 'Net interest income/expense',
      isCalculated: false,
      isTotal: false,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(-baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.005)
      )
    },

    // Other Income Expense
    {
      name: 'Other Income Expense',
      category: 'other',
      description: 'Other non-operating income/expense',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.02)
      )
    },

    // Pretax Income
    {
      name: 'Pretax Income',
      category: 'pretax',
      description: 'Income before taxes',
      isCalculated: true,
      isTotal: true,
      formula: 'Operating Income + Net Non Operating Interest Income + Other Income Expense',
      values: Array.from({ length: totalColumns }, (_, i) => {
        const revenue = baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1)
        const operatingIncome = revenue * 0.1
        const interest = -revenue * 0.005
        const other = revenue * 0.02
        return Math.round(operatingIncome + interest + other)
      })
    },

    // Tax Provision
    {
      name: 'Tax Provision',
      category: 'tax',
      description: 'Income tax provision',
      isCalculated: false,
      isTotal: false,
      values: Array.from({ length: totalColumns }, (_, i) => {
        const revenue = baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1)
        const pretaxIncome = revenue * 0.115
        return Math.round(pretaxIncome * 0.21) // 21% tax rate
      })
    },
    
    // Net Income Common Stockholders
    {
      name: 'Net Income Common Stockholders',
      category: 'net_income',
      description: 'Net income available to common shareholders',
      isCalculated: true,
      isTotal: true,
      hasChildren: true,
      formula: 'Pretax Income - Tax Provision',
      values: Array.from({ length: totalColumns }, (_, i) => {
        const revenue = baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1)
        const pretaxIncome = revenue * 0.115
        const taxes = pretaxIncome * 0.21
        return Math.round(pretaxIncome - taxes)
      })
    },

    // Diluted NI Available to Com Stockholders
    {
      name: 'Diluted NI Available to Com Stockholders',
      category: 'diluted_ni',
      description: 'Diluted net income available to common stockholders',
      isCalculated: true,
      isTotal: false,
      formula: 'Net Income Common Stockholders',
      values: Array.from({ length: totalColumns }, (_, i) => {
        const revenue = baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1)
        const pretaxIncome = revenue * 0.115
        const taxes = pretaxIncome * 0.21
        return Math.round(pretaxIncome - taxes)
      })
    },

    // Basic EPS
    {
      name: 'Basic EPS',
      category: 'eps',
      description: 'Basic earnings per share',
      isCalculated: true,
      isTotal: false,
      formula: 'Net Income Common Stockholders / Basic Average Shares',
      values: Array.from({ length: totalColumns }, (_, i) => {
        const revenue = baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1)
        const netIncome = revenue * 0.091
        const shares = 1000000 // 1M shares
        return Math.round((netIncome / shares) * 100) / 100 // Round to 2 decimal places
      })
    },

    // Diluted EPS
    {
      name: 'Diluted EPS',
      category: 'eps',
      description: 'Diluted earnings per share',
      isCalculated: true,
      isTotal: false,
      formula: 'Diluted NI Available to Com Stockholders / Diluted Average Shares',
      values: Array.from({ length: totalColumns }, (_, i) => {
        const revenue = baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1)
        const netIncome = revenue * 0.091
        const shares = 1050000 // 1.05M diluted shares
        return Math.round((netIncome / shares) * 100) / 100 // Round to 2 decimal places
      })
    }
  ]
}

function generateBalanceSheetRows(industry: string, companySize: string, periodCount: number) {
  const baseAssets = getBaseRevenue(companySize) * 2
  
  return [
    // Assets
    {
      name: 'Cash & Cash Equivalents',
      category: 'current_assets',
      description: 'Cash and short-term investments',
      isCalculated: false,
      isTotal: false,
      values: Array.from({ length: periodCount }, (_, i) => 
        Math.round(baseAssets * 0.2 * (1 + i * 0.1))
      )
    },
    {
      name: 'Accounts Receivable',
      category: 'current_assets',
      description: 'Money owed by customers',
      isCalculated: false,
      isTotal: false,
      values: Array.from({ length: periodCount }, (_, i) => 
        Math.round(baseAssets * 0.15 * (1 + i * 0.05))
      )
    },
    {
      name: 'Inventory',
      category: 'current_assets',
      description: 'Goods held for sale',
      isCalculated: false,
      isTotal: false,
      values: Array.from({ length: periodCount }, (_, i) => 
        Math.round(baseAssets * 0.1 * (1 + i * 0.03))
      )
    },
    {
      name: 'Total Current Assets',
      category: 'total_current_assets',
      description: 'Sum of all current assets',
      isCalculated: true,
      isTotal: true,
      formula: 'SUM(Cash, Accounts Receivable, Inventory)',
      values: Array.from({ length: periodCount }, (_, i) => 
        Math.round(baseAssets * 0.45 * (1 + i * 0.06))
      )
    },
    {
      name: 'Property, Plant & Equipment',
      category: 'fixed_assets',
      description: 'Long-term physical assets',
      isCalculated: false,
      isTotal: false,
      values: Array.from({ length: periodCount }, (_, i) => 
        Math.round(baseAssets * 0.55 * (1 + i * 0.02))
      )
    },
    {
      name: 'Total Assets',
      category: 'total_assets',
      description: 'Sum of all assets',
      isCalculated: true,
      isTotal: true,
      formula: 'Total Current Assets + Property, Plant & Equipment',
      values: Array.from({ length: periodCount }, (_, i) => 
        Math.round(baseAssets * (1 + i * 0.04))
      )
    }
  ]
}



function getBaseRevenue(companySize: string): number {
  switch (companySize) {
    case 'Startup (< $1M revenue)':
      return 500000
    case 'Small Business ($1M - $10M)':
      return 5000000
    case 'Mid-Market ($10M - $100M)':
      return 50000000
    case 'Enterprise ($100M+)':
      return 200000000
    default:
      return 5000000
  }
}

function getIndustryGrowthRate(industry: string): number {
  const growthRates: Record<string, number> = {
    'Technology': 0.15,
    'Healthcare': 0.08,
    'Financial Services': 0.06,
    'Manufacturing': 0.04,
    'Retail': 0.03,
    'Real Estate': 0.05,
    'Energy': 0.02,
    'Consumer Goods': 0.04,
    'Media & Entertainment': 0.07,
    'Other': 0.05
  }
  
  return growthRates[industry] || 0.05
}