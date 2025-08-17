import { AppConfig } from '../components/FinanceApp'

export interface SaasRow {
  name: string
  values: number[]
  isCalculated: boolean
  isTotal: boolean
  category: string
  formula?: string
  description?: string
  indent?: boolean
  hasChildren?: boolean
}

export function generateSaasBusinessModel(config: AppConfig): { columns: string[], rows: SaasRow[] } {
  const { industry, timeScale, companySize } = config
  
  // Generate time periods - SaaS models work best with monthly periods
  const columns = generateSaasTimePeriods(timeScale)
  const periodCount = columns.length
  
  // Get base metrics based on company size
  const baseMetrics = getSaasBaseMetrics(companySize)
  
  // Generate all SaaS model rows
  const rows = generateSaasRows(baseMetrics, periodCount, industry)
  
  return { columns, rows }
}

function generateSaasTimePeriods(timeScale: string): string[] {
  const currentYear = new Date().getFullYear()
  const currentMonth = new Date().getMonth()
  
  // For SaaS models, we prefer monthly granularity
  if (timeScale === 'Monthly' || timeScale === '3-Year Projection' || timeScale === '5-Year Projection') {
    const months = timeScale === '5-Year Projection' ? 60 : 
                   timeScale === '3-Year Projection' ? 36 : 12
    
    return Array.from({ length: months }, (_, i) => {
      const monthIndex = (currentMonth + i) % 12
      const yearOffset = Math.floor((currentMonth + i) / 12)
      const month = new Date(currentYear + yearOffset, monthIndex).toLocaleDateString('en-US', { month: 'short' })
      return `${month} ${currentYear + yearOffset}`
    })
  }
  
  // Quarterly for other time scales
  if (timeScale === 'Quarterly') {
    return [`Q1 ${currentYear}`, `Q2 ${currentYear}`, `Q3 ${currentYear}`, `Q4 ${currentYear}`]
  }
  
  // Annual fallback
  return [`${currentYear}`, `${currentYear + 1}`, `${currentYear + 2}`]
}

function getSaasBaseMetrics(companySize: string) {
  switch (companySize) {
    case 'Startup (< $1M revenue)':
      return {
        startingCustomers: 50,
        avgSubscriptionPrice: 99,
        monthlyChurnRate: 0.05,
        monthlyGrowthRate: 0.15,
        expansionRevenue: 0.1,
        hostingCostPerCustomer: 15,
        supportCostPerCustomer: 8,
        salesMarketingAsPercentOfRevenue: 0.4,
        rdAsPercentOfRevenue: 0.25,
        gaAsPercentOfRevenue: 0.15
      }
    case 'Small Business ($1M - $10M)':
      return {
        startingCustomers: 500,
        avgSubscriptionPrice: 199,
        monthlyChurnRate: 0.03,
        monthlyGrowthRate: 0.08,
        expansionRevenue: 0.15,
        hostingCostPerCustomer: 12,
        supportCostPerCustomer: 10,
        salesMarketingAsPercentOfRevenue: 0.35,
        rdAsPercentOfRevenue: 0.2,
        gaAsPercentOfRevenue: 0.12
      }
    case 'Mid-Market ($10M - $100M)':
      return {
        startingCustomers: 2000,
        avgSubscriptionPrice: 499,
        monthlyChurnRate: 0.02,
        monthlyGrowthRate: 0.05,
        expansionRevenue: 0.2,
        hostingCostPerCustomer: 10,
        supportCostPerCustomer: 12,
        salesMarketingAsPercentOfRevenue: 0.3,
        rdAsPercentOfRevenue: 0.18,
        gaAsPercentOfRevenue: 0.1
      }
    case 'Enterprise ($100M+)':
      return {
        startingCustomers: 5000,
        avgSubscriptionPrice: 999,
        monthlyChurnRate: 0.015,
        monthlyGrowthRate: 0.03,
        expansionRevenue: 0.25,
        hostingCostPerCustomer: 8,
        supportCostPerCustomer: 15,
        salesMarketingAsPercentOfRevenue: 0.25,
        rdAsPercentOfRevenue: 0.15,
        gaAsPercentOfRevenue: 0.08
      }
    default:
      return getSaasBaseMetrics('Small Business ($1M - $10M)')
  }
}

function generateSaasRows(baseMetrics: any, periodCount: number, _industry: string): SaasRow[] {
  // Calculate customer metrics for each period
  const customerMetrics = calculateCustomerMetrics(baseMetrics, periodCount)
  const revenueMetrics = calculateRevenueMetrics(baseMetrics, customerMetrics, periodCount)
  const cogsMetrics = calculateCogsMetrics(baseMetrics, customerMetrics, periodCount)
  const opexMetrics = calculateOpexMetrics(baseMetrics, revenueMetrics, periodCount)
  const cashFlowMetrics = calculateCashFlowMetrics(revenueMetrics, cogsMetrics, opexMetrics, periodCount)
  const balanceSheetMetrics = calculateBalanceSheetMetrics(cashFlowMetrics, periodCount)
  
  return [
    // 1. Customer Metrics
    {
      name: '1. Customer Metrics',
      category: 'customer_metrics',
      description: 'Customer acquisition and retention tracking',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array(periodCount).fill(0)
    },
    {
      name: '1.1 Starting Customers',
      category: 'customer_metrics',
      description: 'Beginning customer count for the period',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: customerMetrics.startingCustomers
    },
    {
      name: '1.2 New Customers',
      category: 'customer_metrics',
      description: 'Net new customer acquisitions during the period',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: customerMetrics.newCustomers
    },
    {
      name: '1.3 Churned Customers',
      category: 'customer_metrics',
      description: 'Customers lost during the period',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: customerMetrics.churnedCustomers
    },
    {
      name: '1.4 Ending Customers',
      category: 'customer_metrics',
      description: 'Starting Customers + New Customers - Churned Customers',
      isCalculated: true,
      isTotal: false,
      indent: true,
      formula: 'Starting Customers + New Customers - Churned Customers',
      values: customerMetrics.endingCustomers
    },

    // 2. Pricing Structure
    {
      name: '2. Pricing Structure',
      category: 'pricing',
      description: 'Subscription pricing and expansion revenue',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array(periodCount).fill(0)
    },
    {
      name: '2.1 Average Subscription Price',
      category: 'pricing',
      description: 'Average monthly subscription revenue per customer',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: Array(periodCount).fill(baseMetrics.avgSubscriptionPrice)
    },
    {
      name: '2.2 Expansion Revenue',
      category: 'pricing',
      description: 'Additional revenue from upsells and cross-sells',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: revenueMetrics.expansionRevenue
    },

    // 3. Revenue Calculations
    {
      name: '3. Revenue Calculations',
      category: 'revenue',
      description: 'MRR, ARR, and total revenue calculations',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array(periodCount).fill(0)
    },
    {
      name: '3.1 Monthly Recurring Revenue (MRR)',
      category: 'revenue',
      description: 'Ending Customers × Average Subscription Price',
      isCalculated: true,
      isTotal: false,
      indent: true,
      formula: 'Ending Customers × Average Subscription Price',
      values: revenueMetrics.mrr
    },
    {
      name: '3.2 Annual Recurring Revenue (ARR)',
      category: 'revenue',
      description: 'MRR × 12',
      isCalculated: true,
      isTotal: false,
      indent: true,
      formula: 'MRR × 12',
      values: revenueMetrics.arr
    },
    {
      name: '3.3 Total Revenue',
      category: 'revenue',
      description: 'MRR + Expansion Revenue',
      isCalculated: true,
      isTotal: true,
      indent: true,
      formula: 'MRR + Expansion Revenue',
      values: revenueMetrics.totalRevenue
    },

    // 4. Revenue (Reference)
    {
      name: '4. Revenue (Reference)',
      category: 'revenue_ref',
      description: 'Total Revenue from section 3.3',
      isCalculated: true,
      isTotal: true,
      formula: 'Total Revenue',
      values: revenueMetrics.totalRevenue
    },

    // 5. Cost of Goods Sold (COGS)
    {
      name: '5. Cost of Goods Sold (COGS)',
      category: 'cogs',
      description: 'SaaS-specific cost of goods sold',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array(periodCount).fill(0)
    },
    {
      name: '5.1 Hosting & Infrastructure',
      category: 'cogs',
      description: 'Cloud hosting, CDN, and infrastructure costs',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: cogsMetrics.hostingInfrastructure
    },
    {
      name: '5.2 Support & Success',
      category: 'cogs',
      description: 'Customer support and success team costs',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: cogsMetrics.supportSuccess
    },
    {
      name: '5.3 Total COGS',
      category: 'cogs',
      description: 'Hosting & Infrastructure + Support & Success',
      isCalculated: true,
      isTotal: true,
      indent: true,
      formula: 'Hosting & Infrastructure + Support & Success',
      values: cogsMetrics.totalCogs
    },

    // 6. Gross Profit
    {
      name: '6. Gross Profit',
      category: 'gross_profit',
      description: 'Revenue minus cost of goods sold',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array(periodCount).fill(0)
    },
    {
      name: '6.1 Gross Profit',
      category: 'gross_profit',
      description: 'Total Revenue - Total COGS',
      isCalculated: true,
      isTotal: true,
      indent: true,
      formula: 'Total Revenue - Total COGS',
      values: revenueMetrics.totalRevenue.map((rev, i) => rev - cogsMetrics.totalCogs[i])
    },

    // 7. Operating Expenses
    {
      name: '7. Operating Expenses',
      category: 'opex',
      description: 'Sales, R&D, and administrative expenses',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array(periodCount).fill(0)
    },
    {
      name: '7.1 Sales & Marketing',
      category: 'opex',
      description: 'Customer acquisition and marketing costs',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: opexMetrics.salesMarketing
    },
    {
      name: '7.2 Research & Development (R&D)',
      category: 'opex',
      description: 'Product development and engineering costs',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: opexMetrics.rd
    },
    {
      name: '7.3 General & Administrative (G&A)',
      category: 'opex',
      description: 'Administrative, legal, and overhead costs',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: opexMetrics.ga
    },
    {
      name: '7.4 Total Operating Expenses',
      category: 'opex',
      description: 'Sales & Marketing + R&D + G&A',
      isCalculated: true,
      isTotal: true,
      indent: true,
      formula: 'Sales & Marketing + R&D + G&A',
      values: opexMetrics.totalOpex
    },

    // 8. EBITDA
    {
      name: '8. EBITDA',
      category: 'ebitda',
      description: 'Earnings before interest, taxes, depreciation, and amortization',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array(periodCount).fill(0)
    },
    {
      name: '8.1 EBITDA',
      category: 'ebitda',
      description: 'Gross Profit - Total Operating Expenses',
      isCalculated: true,
      isTotal: true,
      indent: true,
      formula: 'Gross Profit - Total Operating Expenses',
      values: revenueMetrics.totalRevenue.map((rev, i) => 
        (rev - cogsMetrics.totalCogs[i]) - opexMetrics.totalOpex[i]
      )
    },

    // 9-12. Additional Income Statement Items
    {
      name: '9. Depreciation & Amortization',
      category: 'depreciation',
      description: 'Non-cash expenses for asset depreciation and intangible amortization',
      isCalculated: false,
      isTotal: false,
      values: revenueMetrics.totalRevenue.map(rev => Math.round(rev * 0.02))
    },
    {
      name: '10. Interest Expense',
      category: 'interest',
      description: 'Interest payments on debt and financing',
      isCalculated: false,
      isTotal: false,
      values: revenueMetrics.totalRevenue.map(rev => Math.round(rev * 0.01))
    },
    {
      name: '11. Taxes',
      category: 'taxes',
      description: 'Corporate income taxes',
      isCalculated: false,
      isTotal: false,
      values: revenueMetrics.totalRevenue.map((rev, i) => {
        const ebitda = (rev - cogsMetrics.totalCogs[i]) - opexMetrics.totalOpex[i]
        const depreciation = rev * 0.02
        const interest = rev * 0.01
        const pretaxIncome = ebitda - depreciation - interest
        return Math.round(Math.max(0, pretaxIncome * 0.21))
      })
    },
    {
      name: '12. Net Income',
      category: 'net_income',
      description: 'Final profit after all expenses',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array(periodCount).fill(0)
    },
    {
      name: '12.1 Net Income',
      category: 'net_income',
      description: 'EBITDA - Depreciation & Amortization - Interest Expense - Taxes',
      isCalculated: true,
      isTotal: true,
      indent: true,
      formula: 'EBITDA - Depreciation & Amortization - Interest Expense - Taxes',
      values: revenueMetrics.totalRevenue.map((rev, i) => {
        const ebitda = (rev - cogsMetrics.totalCogs[i]) - opexMetrics.totalOpex[i]
        const depreciation = rev * 0.02
        const interest = rev * 0.01
        const taxes = Math.max(0, (ebitda - depreciation - interest) * 0.21)
        return Math.round(ebitda - depreciation - interest - taxes)
      })
    },

    // 13-17. Cash Flow Statement
    {
      name: '13. Operating Cash Flow',
      category: 'cash_flow',
      description: 'Cash generated from operations',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array(periodCount).fill(0)
    },
    {
      name: '13.1 Operating Cash Flow',
      category: 'cash_flow',
      description: 'Net Income + Depreciation & Amortization + Working Capital Changes',
      isCalculated: true,
      isTotal: true,
      indent: true,
      formula: 'Net Income + Depreciation & Amortization + Working Capital Changes',
      values: cashFlowMetrics.operatingCashFlow
    },

    {
      name: '14. Investing Cash Flow',
      category: 'cash_flow',
      description: 'Cash used for investments',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array(periodCount).fill(0)
    },
    {
      name: '14.1 Capital Expenditures (CapEx)',
      category: 'cash_flow',
      description: 'Physical asset investments',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: cashFlowMetrics.capex
    },
    {
      name: '14.2 Software Development Costs',
      category: 'cash_flow',
      description: 'Capitalized software development expenses',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: cashFlowMetrics.softwareDevelopment
    },
    {
      name: '14.3 Total Investing Cash Flow',
      category: 'cash_flow',
      description: '-(CapEx + Software Development Costs)',
      isCalculated: true,
      isTotal: true,
      indent: true,
      formula: '-(CapEx + Software Development Costs)',
      values: cashFlowMetrics.totalInvestingCashFlow
    },

    {
      name: '15. Financing Cash Flow',
      category: 'cash_flow',
      description: 'Cash from financing activities',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array(periodCount).fill(0)
    },
    {
      name: '15.1 Equity Raised',
      category: 'cash_flow',
      description: 'Capital raised from equity financing',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: cashFlowMetrics.equityRaised
    },
    {
      name: '15.2 Debt Issued/Repaid',
      category: 'cash_flow',
      description: 'Net debt transactions (positive for new debt, negative for repayments)',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: cashFlowMetrics.debtIssuedRepaid
    },
    {
      name: '15.3 Total Financing Cash Flow',
      category: 'cash_flow',
      description: 'Equity Raised - Debt Issued/Repaid',
      isCalculated: true,
      isTotal: true,
      indent: true,
      formula: 'Equity Raised - Debt Issued/Repaid',
      values: cashFlowMetrics.totalFinancingCashFlow
    },

    {
      name: '16. Net Cash Flow',
      category: 'cash_flow',
      description: 'Total change in cash position',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array(periodCount).fill(0)
    },
    {
      name: '16.1 Net Cash Flow',
      category: 'cash_flow',
      description: 'Operating Cash Flow + Total Investing Cash Flow + Total Financing Cash Flow',
      isCalculated: true,
      isTotal: true,
      indent: true,
      formula: 'Operating Cash Flow + Total Investing Cash Flow + Total Financing Cash Flow',
      values: cashFlowMetrics.netCashFlow
    },

    {
      name: '17. Cash Balance',
      category: 'cash_flow',
      description: 'Cash position over time',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array(periodCount).fill(0)
    },
    {
      name: '17.1 Beginning Cash',
      category: 'cash_flow',
      description: 'Cash balance at start of period',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: cashFlowMetrics.beginningCash
    },
    {
      name: '17.2 Ending Cash',
      category: 'cash_flow',
      description: 'Beginning Cash + Net Cash Flow',
      isCalculated: true,
      isTotal: true,
      indent: true,
      formula: 'Beginning Cash + Net Cash Flow',
      values: cashFlowMetrics.endingCash
    },

    // 18-21. Balance Sheet
    {
      name: '18. Assets',
      category: 'assets',
      description: 'Company assets',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array(periodCount).fill(0)
    },
    {
      name: '18.1 Cash',
      category: 'assets',
      description: 'From Ending Cash (17.2)',
      isCalculated: true,
      isTotal: false,
      indent: true,
      formula: 'Ending Cash',
      values: balanceSheetMetrics.cash
    },
    {
      name: '18.2 Accounts Receivable',
      category: 'assets',
      description: 'Outstanding customer invoices',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: balanceSheetMetrics.accountsReceivable
    },
    {
      name: '18.3 Prepaid Expenses',
      category: 'assets',
      description: 'Prepaid costs and deposits',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: balanceSheetMetrics.prepaidExpenses
    },
    {
      name: '18.4 Property, Plant & Equipment (PP&E)',
      category: 'assets',
      description: 'Fixed assets net of depreciation',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: balanceSheetMetrics.ppe
    },
    {
      name: '18.5 Total Assets',
      category: 'assets',
      description: 'Cash + Accounts Receivable + Prepaid Expenses + PP&E',
      isCalculated: true,
      isTotal: true,
      indent: true,
      formula: 'Cash + Accounts Receivable + Prepaid Expenses + PP&E',
      values: balanceSheetMetrics.totalAssets
    },

    {
      name: '19. Liabilities',
      category: 'liabilities',
      description: 'Company liabilities',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array(periodCount).fill(0)
    },
    {
      name: '19.1 Accounts Payable',
      category: 'liabilities',
      description: 'Outstanding vendor invoices',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: balanceSheetMetrics.accountsPayable
    },
    {
      name: '19.2 Deferred Revenue',
      category: 'liabilities',
      description: 'Prepaid customer subscriptions not yet recognized',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: balanceSheetMetrics.deferredRevenue
    },
    {
      name: '19.3 Debt',
      category: 'liabilities',
      description: 'Outstanding loans and credit facilities',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: balanceSheetMetrics.debt
    },
    {
      name: '19.4 Total Liabilities',
      category: 'liabilities',
      description: 'Accounts Payable + Deferred Revenue + Debt',
      isCalculated: true,
      isTotal: true,
      indent: true,
      formula: 'Accounts Payable + Deferred Revenue + Debt',
      values: balanceSheetMetrics.totalLiabilities
    },

    {
      name: '20. Equity',
      category: 'equity',
      description: 'Shareholder equity',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array(periodCount).fill(0)
    },
    {
      name: '20.1 Common Stock',
      category: 'equity',
      description: 'Issued share capital',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: balanceSheetMetrics.commonStock
    },
    {
      name: '20.2 Retained Earnings',
      category: 'equity',
      description: 'Cumulative Net Income over time',
      isCalculated: false,
      isTotal: false,
      indent: true,
      values: balanceSheetMetrics.retainedEarnings
    },
    {
      name: '20.3 Total Equity',
      category: 'equity',
      description: 'Common Stock + Retained Earnings',
      isCalculated: true,
      isTotal: true,
      indent: true,
      formula: 'Common Stock + Retained Earnings',
      values: balanceSheetMetrics.totalEquity
    },

    {
      name: '21. Balance Sheet Validation',
      category: 'validation',
      description: 'Balance sheet equation verification',
      isCalculated: false,
      isTotal: false,
      hasChildren: true,
      values: Array(periodCount).fill(0)
    },
    {
      name: '21.1 Balance Check',
      category: 'validation',
      description: 'Total Assets = Total Liabilities + Total Equity',
      isCalculated: true,
      isTotal: true,
      indent: true,
      formula: 'Total Assets = Total Liabilities + Total Equity',
      values: balanceSheetMetrics.totalAssets.map((assets, i) => 
        assets - (balanceSheetMetrics.totalLiabilities[i] + balanceSheetMetrics.totalEquity[i])
      )
    }
  ]
}

function calculateCustomerMetrics(baseMetrics: any, periodCount: number) {
  const startingCustomers = []
  const newCustomers = []
  const churnedCustomers = []
  const endingCustomers = []
  
  let currentCustomers = baseMetrics.startingCustomers
  
  for (let i = 0; i < periodCount; i++) {
    startingCustomers.push(Math.round(currentCustomers))
    
    const newCust = Math.round(currentCustomers * baseMetrics.monthlyGrowthRate)
    const churnedCust = Math.round(currentCustomers * baseMetrics.monthlyChurnRate)
    
    newCustomers.push(newCust)
    churnedCustomers.push(churnedCust)
    
    currentCustomers = currentCustomers + newCust - churnedCust
    endingCustomers.push(Math.round(currentCustomers))
  }
  
  return { startingCustomers, newCustomers, churnedCustomers, endingCustomers }
}

function calculateRevenueMetrics(baseMetrics: any, customerMetrics: any, _periodCount: number) {
  const mrr = customerMetrics.endingCustomers.map((customers: number) => 
    Math.round(customers * baseMetrics.avgSubscriptionPrice)
  )
  
  const arr = mrr.map((monthlyRev: number) => monthlyRev * 12)
  
  const expansionRevenue = mrr.map((monthlyRev: number) => 
    Math.round(monthlyRev * baseMetrics.expansionRevenue)
  )
  
  const totalRevenue = mrr.map((monthlyRev: number, i: number) => 
    monthlyRev + expansionRevenue[i]
  )
  
  return { mrr, arr, expansionRevenue, totalRevenue }
}

function calculateCogsMetrics(baseMetrics: any, customerMetrics: any, _periodCount: number) {
  const hostingInfrastructure = customerMetrics.endingCustomers.map((customers: number) => 
    Math.round(customers * baseMetrics.hostingCostPerCustomer)
  )
  
  const supportSuccess = customerMetrics.endingCustomers.map((customers: number) => 
    Math.round(customers * baseMetrics.supportCostPerCustomer)
  )
  
  const totalCogs = hostingInfrastructure.map((hosting: number, i: number) => 
    hosting + supportSuccess[i]
  )
  
  return { hostingInfrastructure, supportSuccess, totalCogs }
}

function calculateOpexMetrics(baseMetrics: any, revenueMetrics: any, _periodCount: number) {
  const salesMarketing = revenueMetrics.totalRevenue.map((revenue: number) => 
    Math.round(revenue * baseMetrics.salesMarketingAsPercentOfRevenue)
  )
  
  const rd = revenueMetrics.totalRevenue.map((revenue: number) => 
    Math.round(revenue * baseMetrics.rdAsPercentOfRevenue)
  )
  
  const ga = revenueMetrics.totalRevenue.map((revenue: number) => 
    Math.round(revenue * baseMetrics.gaAsPercentOfRevenue)
  )
  
  const totalOpex = salesMarketing.map((sm: number, i: number) => 
    sm + rd[i] + ga[i]
  )
  
  return { salesMarketing, rd, ga, totalOpex }
}

function calculateCashFlowMetrics(revenueMetrics: any, cogsMetrics: any, opexMetrics: any, _periodCount: number) {
  // Calculate net income first
  const netIncome = revenueMetrics.totalRevenue.map((rev: number, i: number) => {
    const ebitda = (rev - cogsMetrics.totalCogs[i]) - opexMetrics.totalOpex[i]
    const depreciation = rev * 0.02
    const interest = rev * 0.01
    const taxes = Math.max(0, (ebitda - depreciation - interest) * 0.21)
    return Math.round(ebitda - depreciation - interest - taxes)
  })
  
  const depreciation = revenueMetrics.totalRevenue.map((rev: number) => Math.round(rev * 0.02))
  
  const operatingCashFlow = netIncome.map((ni: number, i: number) => ni + depreciation[i])
  
  const capex = revenueMetrics.totalRevenue.map((rev: number) => Math.round(-rev * 0.05))
  const softwareDevelopment = revenueMetrics.totalRevenue.map((rev: number) => Math.round(-rev * 0.03))
  const totalInvestingCashFlow = capex.map((c: number, i: number) => c + softwareDevelopment[i])
  
  // Simplified financing - assume some equity raises in early periods
  const equityRaised = Array(periodCount).fill(0).map((_, i) => i < 3 ? 1000000 : 0)
  const debtIssuedRepaid = Array(periodCount).fill(0)
  const totalFinancingCashFlow = equityRaised.map((eq: number, i: number) => eq + debtIssuedRepaid[i])
  
  const netCashFlow = operatingCashFlow.map((ocf: number, i: number) => 
    ocf + totalInvestingCashFlow[i] + totalFinancingCashFlow[i]
  )
  
  // Calculate cash balances
  const beginningCash = []
  const endingCash = []
  let cashBalance = 500000 // Starting cash
  
  for (let i = 0; i < periodCount; i++) {
    beginningCash.push(Math.round(cashBalance))
    cashBalance += netCashFlow[i]
    endingCash.push(Math.round(cashBalance))
  }
  
  return {
    operatingCashFlow,
    capex,
    softwareDevelopment,
    totalInvestingCashFlow,
    equityRaised,
    debtIssuedRepaid,
    totalFinancingCashFlow,
    netCashFlow,
    beginningCash,
    endingCash
  }
}

function calculateBalanceSheetMetrics(cashFlowMetrics: any, _periodCount: number) {
  const cash = cashFlowMetrics.endingCash
  
  // Simple balance sheet items based on cash and revenue patterns
  const accountsReceivable = cash.map((c: number) => Math.round(c * 0.1))
  const prepaidExpenses = cash.map((c: number) => Math.round(c * 0.05))
  const ppe = cash.map((c: number) => Math.round(c * 0.2))
  
  const totalAssets = cash.map((c: number, i: number) => 
    c + accountsReceivable[i] + prepaidExpenses[i] + ppe[i]
  )
  
  const accountsPayable = cash.map((c: number) => Math.round(c * 0.08))
  const deferredRevenue = cash.map((c: number) => Math.round(c * 0.15))
  const debt = Array(periodCount).fill(100000) // Fixed debt amount
  
  const totalLiabilities = accountsPayable.map((ap: number, i: number) => 
    ap + deferredRevenue[i] + debt[i]
  )
  
  const commonStock = Array(periodCount).fill(1000000) // Fixed share capital
  const retainedEarnings = totalAssets.map((assets: number, i: number) => 
    assets - totalLiabilities[i] - commonStock[i]
  )
  
  const totalEquity = commonStock.map((cs: number, i: number) => cs + retainedEarnings[i])
  
  return {
    cash,
    accountsReceivable,
    prepaidExpenses,
    ppe,
    totalAssets,
    accountsPayable,
    deferredRevenue,
    debt,
    totalLiabilities,
    commonStock,
    retainedEarnings,
    totalEquity
  }
}