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

export function generateBalanceSheet(industry: string, companySize: string, periodCount: number): FinancialRow[] {
  const baseAssets = getBaseAssets(companySize)
  const growthRate = getIndustryGrowthRate(industry)
  const totalColumns = periodCount + 1 // TTM + periods

  const rows: FinancialRow[] = [
    // === ASSETS ===
    
    // === CURRENT ASSETS ===
    {
      name: 'Cash And Cash Equivalents',
      category: 'current_assets',
      description: 'Cash, bank deposits, and short-term investments',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseAssets * 0.15 * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1))
      )
    },
    {
      name: 'Accounts Receivable',
      category: 'current_assets',
      description: 'Money owed by customers for goods/services delivered',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseAssets * 0.12 * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1))
      )
    },
    {
      name: 'Inventory',
      category: 'current_assets',
      description: 'Raw materials, work-in-progress, and finished goods',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseAssets * 0.08 * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1))
      )
    },
    {
      name: 'Other Current Assets',
      category: 'current_assets',
      description: 'Prepaid expenses and other short-term assets',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseAssets * 0.05 * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1))
      )
    },
    {
      name: 'Total Current Assets',
      category: 'current_assets',
      description: 'Total Current Assets = Cash + Accounts Receivable + Inventory + Other Current Assets',
      isCalculated: true,
      isTotal: true,
      hasChildren: true,
      formula: 'Cash And Cash Equivalents + Accounts Receivable + Inventory + Other Current Assets',
      dependencies: ['Cash And Cash Equivalents', 'Accounts Receivable', 'Inventory', 'Other Current Assets'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
    },

    // === NON-CURRENT ASSETS ===
    {
      name: 'Property Plant Equipment',
      category: 'non_current_assets',
      description: 'Land, buildings, equipment, and other fixed assets',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseAssets * 0.45 * Math.pow(1 + growthRate * 0.5, i === 0 ? 0 : i - 1)) // Slower growth for fixed assets
      )
    },
    {
      name: 'Other Non Current Assets',
      category: 'non_current_assets',
      description: 'Intangible assets, investments, and other long-term assets',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseAssets * 0.15 * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1))
      )
    },
    {
      name: 'Total Non Current Assets',
      category: 'non_current_assets',
      description: 'Total Non Current Assets = Property Plant Equipment + Other Non Current Assets',
      isCalculated: true,
      isTotal: true,
      hasChildren: true,
      formula: 'Property Plant Equipment + Other Non Current Assets',
      dependencies: ['Property Plant Equipment', 'Other Non Current Assets'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
    },

    // === TOTAL ASSETS ===
    {
      name: 'Total Assets',
      category: 'assets',
      description: 'Total Assets = Total Current Assets + Total Non Current Assets',
      isCalculated: true,
      isTotal: true,
      hasChildren: true,
      formula: 'Total Current Assets + Total Non Current Assets',
      dependencies: ['Total Current Assets', 'Total Non Current Assets'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
    },

    // === LIABILITIES ===

    // === CURRENT LIABILITIES ===
    {
      name: 'Accounts Payable',
      category: 'current_liabilities',
      description: 'Money owed to suppliers and vendors',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseAssets * 0.08 * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1))
      )
    },
    {
      name: 'Short Term Debt',
      category: 'current_liabilities',
      description: 'Debt obligations due within one year',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseAssets * 0.05 * Math.pow(1 + growthRate * 0.3, i === 0 ? 0 : i - 1))
      )
    },
    {
      name: 'Other Current Liabilities',
      category: 'current_liabilities',
      description: 'Accrued expenses and other short-term obligations',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseAssets * 0.07 * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1))
      )
    },
    {
      name: 'Total Current Liabilities',
      category: 'current_liabilities',
      description: 'Total Current Liabilities = Accounts Payable + Short Term Debt + Other Current Liabilities',
      isCalculated: true,
      isTotal: true,
      hasChildren: true,
      formula: 'Accounts Payable + Short Term Debt + Other Current Liabilities',
      dependencies: ['Accounts Payable', 'Short Term Debt', 'Other Current Liabilities'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
    },

    // === NON-CURRENT LIABILITIES ===
    {
      name: 'Long Term Debt',
      category: 'non_current_liabilities',
      description: 'Debt obligations due after one year',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseAssets * 0.25 * Math.pow(1 + growthRate * 0.2, i === 0 ? 0 : i - 1))
      )
    },
    {
      name: 'Other Non Current Liabilities',
      category: 'non_current_liabilities',
      description: 'Deferred tax liabilities and other long-term obligations',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseAssets * 0.05 * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1))
      )
    },
    {
      name: 'Total Non Current Liabilities',
      category: 'non_current_liabilities',
      description: 'Total Non Current Liabilities = Long Term Debt + Other Non Current Liabilities',
      isCalculated: true,
      isTotal: true,
      hasChildren: true,
      formula: 'Long Term Debt + Other Non Current Liabilities',
      dependencies: ['Long Term Debt', 'Other Non Current Liabilities'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
    },

    // === TOTAL LIABILITIES ===
    {
      name: 'Total Liabilities',
      category: 'liabilities',
      description: 'Total Liabilities = Total Current Liabilities + Total Non Current Liabilities',
      isCalculated: true,
      isTotal: true,
      hasChildren: true,
      formula: 'Total Current Liabilities + Total Non Current Liabilities',
      dependencies: ['Total Current Liabilities', 'Total Non Current Liabilities'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
    },

    // === STOCKHOLDERS' EQUITY ===
    {
      name: 'Common Stock',
      category: 'equity',
      description: 'Par value of outstanding common shares',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseAssets * 0.10 * Math.pow(1 + growthRate * 0.1, i === 0 ? 0 : i - 1))
      )
    },
    {
      name: 'Retained Earnings',
      category: 'equity',
      description: 'Accumulated earnings not distributed as dividends',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseAssets * 0.35 * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1))
      )
    },
    {
      name: 'Other Stockholders Equity',
      category: 'equity',
      description: 'Additional paid-in capital and other equity components',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseAssets * 0.05 * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1))
      )
    },
    {
      name: 'Total Stockholders Equity',
      category: 'equity',
      description: 'Total Stockholders Equity = Common Stock + Retained Earnings + Other Stockholders Equity',
      isCalculated: true,
      isTotal: true,
      hasChildren: true,
      formula: 'Common Stock + Retained Earnings + Other Stockholders Equity',
      dependencies: ['Common Stock', 'Retained Earnings', 'Other Stockholders Equity'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
    },

    // === TOTAL LIABILITIES AND STOCKHOLDERS' EQUITY ===
    {
      name: 'Total Liabilities And Stockholders Equity',
      category: 'total',
      description: 'Total Liabilities And Stockholders Equity = Total Liabilities + Total Stockholders Equity (Must equal Total Assets)',
      isCalculated: true,
      isTotal: true,
      hasChildren: true,
      formula: 'Total Liabilities + Total Stockholders Equity',
      dependencies: ['Total Liabilities', 'Total Stockholders Equity'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
    },

    // === FINANCIAL RATIOS (Additional Calculated Fields) ===
    {
      name: 'Working Capital',
      category: 'ratios',
      description: 'Working Capital = Total Current Assets - Total Current Liabilities',
      isCalculated: true,
      isTotal: false,
      formula: 'Total Current Assets - Total Current Liabilities',
      dependencies: ['Total Current Assets', 'Total Current Liabilities'],
      values: Array.from({ length: totalColumns }, () => 0) // Will be calculated
    }
  ]

  return rows
}

function getBaseAssets(companySize: string): number {
  switch (companySize) {
    case 'Startup': return 5000000 // $5M
    case 'Small Business': return 50000000 // $50M
    case 'Mid-Market': return 500000000 // $500M
    case 'Enterprise': return 5000000000 // $5B
    default: return 50000000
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