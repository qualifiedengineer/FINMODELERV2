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

export function generateCashFlowStatement(industry: string, companySize: string, periodCount: number): FinancialRow[] {
  const baseRevenue = getBaseRevenue(companySize)
  const growthRate = getIndustryGrowthRate(industry)
  const totalColumns = periodCount + 1 // TTM + periods

  const rows: FinancialRow[] = [
    // === OPERATING ACTIVITIES SECTION ===
    {
      name: 'OPERATING ACTIVITIES',
      category: 'section_header',
      description: 'Cash flows from operating activities',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array.from({ length: totalColumns }, () => 0)
    },
    {
      name: 'Net Income',
      category: 'operating',
      description: 'Net income from income statement',
      isCalculated: false,
      isTotal: false,
      // Net Income should not be indented as it's the starting point
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.08)
      )
    },
    {
      name: 'Depreciation & Amortization',
      category: 'operating',
      description: 'Non-cash depreciation and amortization expense',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.025)
      )
    },
    {
      name: 'Stock-Based Compensation',
      category: 'operating',
      description: 'Non-cash stock-based compensation expense',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.01)
      )
    },
    {
      name: 'Changes in Accounts Receivable',
      category: 'working_capital',
      description: 'Change in accounts receivable (increase is negative)',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * -0.015)
      )
    },
    {
      name: 'Changes in Inventory',
      category: 'working_capital',
      description: 'Change in inventory (increase is negative)',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * -0.01)
      )
    },
    {
      name: 'Changes in Accounts Payable',
      category: 'working_capital',
      description: 'Change in accounts payable (increase is positive)',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.01)
      )
    },
    {
      name: 'Changes in Working Capital',
      category: 'working_capital',
      description: 'Net change in working capital (increase is negative)',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * -0.015)
      )
    },
    {
      name: 'Other Operating Activities',
      category: 'operating',
      description: 'Other operating cash flow adjustments',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.005)
      )
    },
    {
      name: 'Operating Cash Flow',
      category: 'operating',
      description: 'Total cash flow from operating activities',
      isCalculated: true,
      isTotal: true,
      hasChildren: true,
      // Section totals should not be indented
      formula: 'Net Income + Depreciation & Amortization + Stock-Based Compensation + Changes in Accounts Receivable + Changes in Inventory + Changes in Accounts Payable + Changes in Working Capital + Other Operating Activities',
      dependencies: ['Net Income', 'Depreciation & Amortization', 'Stock-Based Compensation', 'Changes in Accounts Receivable', 'Changes in Inventory', 'Changes in Accounts Payable', 'Changes in Working Capital', 'Other Operating Activities'],
      values: Array.from({ length: totalColumns }, (_, i) => {
        const netIncome = Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.08)
        const da = Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.025)
        const stockComp = Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.01)
        const arChange = Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * -0.015)
        const invChange = Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * -0.01)
        const apChange = Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.01)
        const wcChange = Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * -0.015)
        const other = Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.005)
        return netIncome + da + stockComp + arChange + invChange + apChange + wcChange + other
      })
    },

    // === INVESTING ACTIVITIES SECTION ===
    {
      name: 'INVESTING ACTIVITIES',
      category: 'section_header',
      description: 'Cash flows from investing activities',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array.from({ length: totalColumns }, () => 0)
    },
    {
      name: 'Capital Expenditures',
      category: 'investing',
      description: 'Cash spent on property, plant, and equipment',
      isCalculated: false,
      isTotal: false,
      indent: true, // Detail items should be indented
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * -0.03)
      )
    },
    {
      name: 'Acquisitions',
      category: 'investing',
      description: 'Cash spent on business acquisitions',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, () => 0)
    },
    {
      name: 'Asset Sales',
      category: 'investing',
      description: 'Cash received from asset sales',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, () => 0)
    },
    {
      name: 'Investments in Securities',
      category: 'investing',
      description: 'Cash invested in marketable securities',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * -0.005)
      )
    },
    {
      name: 'Other Investing Activities',
      category: 'investing',
      description: 'Other investing cash flow activities',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, () => 0)
    },
    {
      name: 'Investing Cash Flow',
      category: 'investing',
      description: 'Total cash flow from investing activities',
      isCalculated: true,
      isTotal: true,
      hasChildren: true,
      // Section totals should not be indented
      formula: 'Capital Expenditures + Acquisitions + Asset Sales + Investments in Securities + Other Investing Activities',
      dependencies: ['Capital Expenditures', 'Acquisitions', 'Asset Sales', 'Investments in Securities', 'Other Investing Activities'],
      values: Array.from({ length: totalColumns }, (_, i) => {
        const capex = Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * -0.03)
        const acquisitions = 0
        const assetSales = 0
        const investments = Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * -0.005)
        const other = 0
        return capex + acquisitions + assetSales + investments + other
      })
    },

    // === FINANCING ACTIVITIES SECTION ===
    {
      name: 'FINANCING ACTIVITIES',
      category: 'section_header',
      description: 'Cash flows from financing activities',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array.from({ length: totalColumns }, () => 0)
    },
    {
      name: 'Debt Issuance',
      category: 'financing',
      description: 'Cash received from issuing debt',
      isCalculated: false,
      isTotal: false,
      indent: true, // Detail items should be indented
      values: Array.from({ length: totalColumns }, () => 0)
    },
    {
      name: 'Debt Repayment',
      category: 'financing',
      description: 'Cash paid to repay debt',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * -0.01)
      )
    },
    {
      name: 'Dividend Payments',
      category: 'financing',
      description: 'Cash paid as dividends to shareholders',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, (_, i) => 
        Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * -0.02)
      )
    },
    {
      name: 'Share Repurchases',
      category: 'financing',
      description: 'Cash spent on share buybacks',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, () => 0)
    },
    {
      name: 'Share Issuance',
      category: 'financing',
      description: 'Cash received from issuing shares',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, () => 0)
    },
    {
      name: 'Other Financing Activities',
      category: 'financing',
      description: 'Other financing cash flow activities',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array.from({ length: totalColumns }, () => 0)
    },
    {
      name: 'Financing Cash Flow',
      category: 'financing',
      description: 'Total cash flow from financing activities',
      isCalculated: true,
      isTotal: true,
      hasChildren: true,
      // Section totals should not be indented
      formula: 'Debt Issuance + Debt Repayment + Dividend Payments',
      dependencies: ['Debt Issuance', 'Debt Repayment', 'Dividend Payments'],
      values: Array.from({ length: totalColumns }, (_, i) => {
        const debtIssuance = 0
        const debtRepayment = Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * -0.01)
        const dividends = Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * -0.02)
        return debtIssuance + debtRepayment + dividends
      })
    },

    // === NET CHANGE IN CASH SECTION ===
    {
      name: 'Net Change in Cash',
      category: 'net_change',
      description: 'Total net change in cash and cash equivalents',
      isCalculated: true,
      isTotal: true,
      // Net change should not be indented as it's a main total
      formula: 'Operating Cash Flow + Investing Cash Flow + Financing Cash Flow',
      dependencies: ['Operating Cash Flow', 'Investing Cash Flow', 'Financing Cash Flow'],
      values: Array.from({ length: totalColumns }, (_, i) => {
        const operatingCF = Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.105)
        const investingCF = Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * -0.035)
        const financingCF = Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * -0.03)
        return operatingCF + investingCF + financingCF
      })
    },

    // === CASH RECONCILIATION SECTION ===
    {
      name: 'CASH RECONCILIATION',
      category: 'section_header',
      description: 'Beginning and ending cash balances',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array.from({ length: totalColumns }, () => 0)
    },
    {
      name: 'Beginning Cash Balance',
      category: 'reconciliation',
      description: 'Cash and cash equivalents at beginning of period',
      isCalculated: false,
      isTotal: false,
      // Cash reconciliation items should not be indented
      values: Array.from({ length: totalColumns }, (_, i) => {
        // Starting cash balance, grows modestly
        const baseCash = Math.round(baseRevenue * 0.15) // 15% of revenue as starting cash
        return Math.round(baseCash * Math.pow(1 + growthRate * 0.5, i === 0 ? 0 : i - 1))
      })
    },
    {
      name: 'Ending Cash Balance',
      category: 'reconciliation',
      description: 'Cash and cash equivalents at end of period',
      isCalculated: true,
      isTotal: true,
      // Cash reconciliation items should not be indented
      formula: 'Beginning Cash Balance + Net Change in Cash',
      dependencies: ['Beginning Cash Balance', 'Net Change in Cash'],
      values: Array.from({ length: totalColumns }, (_, i) => {
        const baseCash = Math.round(baseRevenue * 0.15)
        const beginningCash = Math.round(baseCash * Math.pow(1 + growthRate * 0.5, i === 0 ? 0 : i - 1))
        const netChange = Math.round(baseRevenue * Math.pow(1 + growthRate, i === 0 ? 0 : i - 1) * 0.04)
        return beginningCash + netChange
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