import { StatementTemplate, LineItemTemplate } from '@/types/financial'

// Income Statement Template
const incomeStatementTemplate: StatementTemplate = {
  outputType: 'IncomeStatement',
  name: 'Income Statement',
  description: 'Revenue, expenses, and profit analysis',
  defaultPeriods: 4,
  requiredInputs: ['Revenue', 'Cost of Goods Sold', 'Operating Expenses'],
  categories: [
    {
      name: 'revenue',
      displayName: 'Revenue',
      sortOrder: 1,
      lineItems: [
        {
          name: 'total_revenue',
          displayName: 'Total Revenue',
          dataType: 'currency',
          isRequired: true,
          description: 'Total sales revenue from all sources',
          category: 'revenue'
        },
        {
          name: 'product_sales',
          displayName: 'Product Sales',
          dataType: 'currency',
          isRequired: false,
          description: 'Revenue from product sales',
          category: 'revenue'
        },
        {
          name: 'service_revenue',
          displayName: 'Service Revenue',
          dataType: 'currency',
          isRequired: false,
          description: 'Revenue from services',
          category: 'revenue'
        }
      ]
    },
    {
      name: 'cost_of_sales',
      displayName: 'Cost of Sales',
      sortOrder: 2,
      lineItems: [
        {
          name: 'cost_of_goods_sold',
          displayName: 'Cost of Goods Sold',
          dataType: 'currency',
          isRequired: true,
          description: 'Direct costs of producing goods sold',
          category: 'cost_of_sales'
        },
        {
          name: 'direct_labor',
          displayName: 'Direct Labor',
          dataType: 'currency',
          isRequired: false,
          description: 'Labor costs directly attributable to production',
          category: 'cost_of_sales'
        },
        {
          name: 'materials',
          displayName: 'Materials',
          dataType: 'currency',
          isRequired: false,
          description: 'Raw materials and components',
          category: 'cost_of_sales'
        }
      ]
    },
    {
      name: 'gross_profit',
      displayName: 'Gross Profit',
      sortOrder: 3,
      lineItems: [
        {
          name: 'gross_profit',
          displayName: 'Gross Profit',
          dataType: 'currency',
          isRequired: true,
          formula: 'total_revenue - cost_of_goods_sold',
          description: 'Revenue minus cost of goods sold',
          category: 'gross_profit'
        },
        {
          name: 'gross_margin',
          displayName: 'Gross Margin %',
          dataType: 'percentage',
          isRequired: false,
          formula: 'gross_profit / total_revenue * 100',
          description: 'Gross profit as percentage of revenue',
          category: 'gross_profit'
        }
      ]
    },
    {
      name: 'operating_expenses',
      displayName: 'Operating Expenses',
      sortOrder: 4,
      lineItems: [
        {
          name: 'salaries_wages',
          displayName: 'Salaries & Wages',
          dataType: 'currency',
          isRequired: false,
          description: 'Employee compensation',
          category: 'operating_expenses'
        },
        {
          name: 'rent_utilities',
          displayName: 'Rent & Utilities',
          dataType: 'currency',
          isRequired: false,
          description: 'Facility costs',
          category: 'operating_expenses'
        },
        {
          name: 'marketing_advertising',
          displayName: 'Marketing & Advertising',
          dataType: 'currency',
          isRequired: false,
          description: 'Marketing and promotional expenses',
          category: 'operating_expenses'
        },
        {
          name: 'total_operating_expenses',
          displayName: 'Total Operating Expenses',
          dataType: 'currency',
          isRequired: true,
          formula: 'salaries_wages + rent_utilities + marketing_advertising',
          description: 'Sum of all operating expenses',
          category: 'operating_expenses'
        }
      ]
    },
    {
      name: 'net_income',
      displayName: 'Net Income',
      sortOrder: 5,
      lineItems: [
        {
          name: 'operating_income',
          displayName: 'Operating Income',
          dataType: 'currency',
          isRequired: true,
          formula: 'gross_profit - total_operating_expenses',
          description: 'Income from operations',
          category: 'net_income'
        },
        {
          name: 'interest_expense',
          displayName: 'Interest Expense',
          dataType: 'currency',
          isRequired: false,
          description: 'Interest paid on debt',
          category: 'net_income'
        },
        {
          name: 'tax_expense',
          displayName: 'Tax Expense',
          dataType: 'currency',
          isRequired: false,
          description: 'Income tax expense',
          category: 'net_income'
        },
        {
          name: 'net_income',
          displayName: 'Net Income',
          dataType: 'currency',
          isRequired: true,
          formula: 'operating_income - interest_expense - tax_expense',
          description: 'Final profit after all expenses',
          category: 'net_income'
        }
      ]
    }
  ]
}

// Balance Sheet Template
const balanceSheetTemplate: StatementTemplate = {
  outputType: 'BalanceSheet',
  name: 'Balance Sheet',
  description: 'Assets, liabilities, and equity snapshot',
  defaultPeriods: 2,
  requiredInputs: ['Cash', 'Accounts Receivable', 'Accounts Payable', 'Equity'],
  categories: [
    {
      name: 'current_assets',
      displayName: 'Current Assets',
      sortOrder: 1,
      lineItems: [
        {
          name: 'cash',
          displayName: 'Cash & Cash Equivalents',
          dataType: 'currency',
          isRequired: true,
          description: 'Cash and short-term investments',
          category: 'current_assets'
        },
        {
          name: 'accounts_receivable',
          displayName: 'Accounts Receivable',
          dataType: 'currency',
          isRequired: true,
          description: 'Money owed by customers',
          category: 'current_assets'
        },
        {
          name: 'inventory',
          displayName: 'Inventory',
          dataType: 'currency',
          isRequired: false,
          description: 'Goods held for sale',
          category: 'current_assets'
        },
        {
          name: 'total_current_assets',
          displayName: 'Total Current Assets',
          dataType: 'currency',
          isRequired: true,
          formula: 'cash + accounts_receivable + inventory',
          description: 'Sum of all current assets',
          category: 'current_assets'
        }
      ]
    },
    {
      name: 'fixed_assets',
      displayName: 'Fixed Assets',
      sortOrder: 2,
      lineItems: [
        {
          name: 'property_plant_equipment',
          displayName: 'Property, Plant & Equipment',
          dataType: 'currency',
          isRequired: false,
          description: 'Long-term physical assets',
          category: 'fixed_assets'
        },
        {
          name: 'accumulated_depreciation',
          displayName: 'Accumulated Depreciation',
          dataType: 'currency',
          isRequired: false,
          description: 'Total depreciation of fixed assets',
          category: 'fixed_assets'
        },
        {
          name: 'net_fixed_assets',
          displayName: 'Net Fixed Assets',
          dataType: 'currency',
          isRequired: false,
          formula: 'property_plant_equipment - accumulated_depreciation',
          description: 'Fixed assets net of depreciation',
          category: 'fixed_assets'
        }
      ]
    },
    {
      name: 'total_assets',
      displayName: 'Total Assets',
      sortOrder: 3,
      lineItems: [
        {
          name: 'total_assets',
          displayName: 'Total Assets',
          dataType: 'currency',
          isRequired: true,
          formula: 'total_current_assets + net_fixed_assets',
          description: 'Sum of all assets',
          category: 'total_assets'
        }
      ]
    },
    {
      name: 'current_liabilities',
      displayName: 'Current Liabilities',
      sortOrder: 4,
      lineItems: [
        {
          name: 'accounts_payable',
          displayName: 'Accounts Payable',
          dataType: 'currency',
          isRequired: true,
          description: 'Money owed to suppliers',
          category: 'current_liabilities'
        },
        {
          name: 'accrued_expenses',
          displayName: 'Accrued Expenses',
          dataType: 'currency',
          isRequired: false,
          description: 'Expenses incurred but not yet paid',
          category: 'current_liabilities'
        },
        {
          name: 'short_term_debt',
          displayName: 'Short-term Debt',
          dataType: 'currency',
          isRequired: false,
          description: 'Debt due within one year',
          category: 'current_liabilities'
        },
        {
          name: 'total_current_liabilities',
          displayName: 'Total Current Liabilities',
          dataType: 'currency',
          isRequired: true,
          formula: 'accounts_payable + accrued_expenses + short_term_debt',
          description: 'Sum of all current liabilities',
          category: 'current_liabilities'
        }
      ]
    },
    {
      name: 'long_term_liabilities',
      displayName: 'Long-term Liabilities',
      sortOrder: 5,
      lineItems: [
        {
          name: 'long_term_debt',
          displayName: 'Long-term Debt',
          dataType: 'currency',
          isRequired: false,
          description: 'Debt due after one year',
          category: 'long_term_liabilities'
        }
      ]
    },
    {
      name: 'equity',
      displayName: 'Equity',
      sortOrder: 6,
      lineItems: [
        {
          name: 'share_capital',
          displayName: 'Share Capital',
          dataType: 'currency',
          isRequired: false,
          description: 'Capital contributed by shareholders',
          category: 'equity'
        },
        {
          name: 'retained_earnings',
          displayName: 'Retained Earnings',
          dataType: 'currency',
          isRequired: false,
          description: 'Accumulated profits retained in business',
          category: 'equity'
        },
        {
          name: 'total_equity',
          displayName: 'Total Equity',
          dataType: 'currency',
          isRequired: true,
          formula: 'share_capital + retained_earnings',
          description: 'Total owner equity',
          category: 'equity'
        }
      ]
    },
    {
      name: 'total_liabilities_equity',
      displayName: 'Total Liabilities & Equity',
      sortOrder: 7,
      lineItems: [
        {
          name: 'total_liabilities_equity',
          displayName: 'Total Liabilities & Equity',
          dataType: 'currency',
          isRequired: true,
          formula: 'total_current_liabilities + long_term_debt + total_equity',
          description: 'Must equal total assets',
          category: 'total_liabilities_equity'
        }
      ]
    }
  ]
}

// Break-even Analysis Template
const breakEvenTemplate: StatementTemplate = {
  outputType: 'BreakEven',
  name: 'Break-even Analysis',
  description: 'Fixed costs, variable costs, and break-even calculations',
  defaultPeriods: 1,
  requiredInputs: ['Fixed Costs', 'Variable Cost per Unit', 'Selling Price per Unit'],
  categories: [
    {
      name: 'pricing',
      displayName: 'Pricing',
      sortOrder: 1,
      lineItems: [
        {
          name: 'selling_price_per_unit',
          displayName: 'Selling Price per Unit',
          dataType: 'currency',
          isRequired: true,
          description: 'Price charged per unit sold',
          category: 'pricing'
        },
        {
          name: 'variable_cost_per_unit',
          displayName: 'Variable Cost per Unit',
          dataType: 'currency',
          isRequired: true,
          description: 'Variable costs per unit produced',
          category: 'pricing'
        },
        {
          name: 'contribution_margin_per_unit',
          displayName: 'Contribution Margin per Unit',
          dataType: 'currency',
          isRequired: true,
          formula: 'selling_price_per_unit - variable_cost_per_unit',
          description: 'Profit per unit after variable costs',
          category: 'pricing'
        }
      ]
    },
    {
      name: 'costs',
      displayName: 'Costs',
      sortOrder: 2,
      lineItems: [
        {
          name: 'fixed_costs',
          displayName: 'Total Fixed Costs',
          dataType: 'currency',
          isRequired: true,
          description: 'Costs that do not vary with production volume',
          category: 'costs'
        }
      ]
    },
    {
      name: 'breakeven',
      displayName: 'Break-even Analysis',
      sortOrder: 3,
      lineItems: [
        {
          name: 'breakeven_units',
          displayName: 'Break-even Units',
          dataType: 'number',
          isRequired: true,
          formula: 'fixed_costs / contribution_margin_per_unit',
          description: 'Units needed to break even',
          category: 'breakeven'
        },
        {
          name: 'breakeven_revenue',
          displayName: 'Break-even Revenue',
          dataType: 'currency',
          isRequired: true,
          formula: 'breakeven_units * selling_price_per_unit',
          description: 'Revenue needed to break even',
          category: 'breakeven'
        },
        {
          name: 'margin_of_safety',
          displayName: 'Margin of Safety %',
          dataType: 'percentage',
          isRequired: false,
          description: 'How much sales can drop before losses occur',
          category: 'breakeven'
        }
      ]
    }
  ]
}

// SaaS Business Model Template
const saasBusinessModelTemplate: StatementTemplate = {
  outputType: 'Custom',
  name: 'SaaS Business Model',
  description: 'Comprehensive SaaS financial model with MRR, ARR, customer metrics, and key SaaS ratios',
  defaultPeriods: 12,
  requiredInputs: ['Starting Customers', 'Average Subscription Price', 'Monthly Growth Rate'],
  categories: [
    {
      name: 'customer_metrics',
      displayName: 'Customer Metrics',
      sortOrder: 1,
      lineItems: [
        {
          name: 'starting_customers',
          displayName: 'Starting Customers',
          dataType: 'number',
          isRequired: true,
          description: 'Beginning customer count for the period',
          category: 'customer_metrics'
        },
        {
          name: 'new_customers',
          displayName: 'New Customers',
          dataType: 'number',
          isRequired: true,
          description: 'Net new customer acquisitions during the period',
          category: 'customer_metrics'
        },
        {
          name: 'churned_customers',
          displayName: 'Churned Customers',
          dataType: 'number',
          isRequired: true,
          description: 'Customers lost during the period',
          category: 'customer_metrics'
        },
        {
          name: 'ending_customers',
          displayName: 'Ending Customers',
          dataType: 'number',
          isRequired: true,
          formula: 'starting_customers + new_customers - churned_customers',
          description: 'Starting Customers + New Customers - Churned Customers',
          category: 'customer_metrics'
        }
      ]
    },
    {
      name: 'revenue_metrics',
      displayName: 'Revenue Metrics',
      sortOrder: 2,
      lineItems: [
        {
          name: 'avg_subscription_price',
          displayName: 'Average Subscription Price',
          dataType: 'currency',
          isRequired: true,
          description: 'Average monthly subscription revenue per customer',
          category: 'revenue_metrics'
        },
        {
          name: 'mrr',
          displayName: 'Monthly Recurring Revenue (MRR)',
          dataType: 'currency',
          isRequired: true,
          formula: 'ending_customers * avg_subscription_price',
          description: 'Ending Customers × Average Subscription Price',
          category: 'revenue_metrics'
        },
        {
          name: 'arr',
          displayName: 'Annual Recurring Revenue (ARR)',
          dataType: 'currency',
          isRequired: true,
          formula: 'mrr * 12',
          description: 'MRR × 12',
          category: 'revenue_metrics'
        },
        {
          name: 'expansion_revenue',
          displayName: 'Expansion Revenue',
          dataType: 'currency',
          isRequired: false,
          description: 'Additional revenue from upsells and cross-sells',
          category: 'revenue_metrics'
        },
        {
          name: 'total_revenue',
          displayName: 'Total Revenue',
          dataType: 'currency',
          isRequired: true,
          formula: 'mrr + expansion_revenue',
          description: 'MRR + Expansion Revenue',
          category: 'revenue_metrics'
        }
      ]
    },
    {
      name: 'saas_metrics',
      displayName: 'Key SaaS Metrics',
      sortOrder: 3,
      lineItems: [
        {
          name: 'cac',
          displayName: 'Customer Acquisition Cost (CAC)',
          dataType: 'currency',
          isRequired: false,
          formula: 'sales_marketing / new_customers',
          description: 'Sales & Marketing / New Customers',
          category: 'saas_metrics'
        },
        {
          name: 'ltv',
          displayName: 'Customer Lifetime Value (LTV)',
          dataType: 'currency',
          isRequired: false,
          formula: 'avg_subscription_price / churn_rate',
          description: 'Average Subscription Price / Churn Rate',
          category: 'saas_metrics'
        },
        {
          name: 'ltv_cac_ratio',
          displayName: 'LTV/CAC Ratio',
          dataType: 'number',
          isRequired: false,
          formula: 'ltv / cac',
          description: 'Should be > 3:1 for healthy SaaS businesses',
          category: 'saas_metrics'
        },
        {
          name: 'monthly_churn_rate',
          displayName: 'Monthly Churn Rate',
          dataType: 'percentage',
          isRequired: false,
          formula: 'churned_customers / starting_customers * 100',
          description: 'Churned Customers / Starting Customers',
          category: 'saas_metrics'
        },
        {
          name: 'gross_revenue_retention',
          displayName: 'Gross Revenue Retention',
          dataType: 'percentage',
          isRequired: false,
          description: '(Starting MRR - Churned MRR) / Starting MRR',
          category: 'saas_metrics'
        },
        {
          name: 'net_revenue_retention',
          displayName: 'Net Revenue Retention',
          dataType: 'percentage',
          isRequired: false,
          description: '(Starting MRR + Expansion - Churn) / Starting MRR',
          category: 'saas_metrics'
        }
      ]
    }
  ]
}

// Export all templates
export const STATEMENT_TEMPLATES: Record<string, StatementTemplate> = {
  IncomeStatement: incomeStatementTemplate,
  BalanceSheet: balanceSheetTemplate,
  BreakEven: breakEvenTemplate,
  SaasBusinessModel: saasBusinessModelTemplate,
  // Additional templates can be added here
  CashFlow: {
    outputType: 'CashFlow',
    name: 'Cash Flow Statement',
    description: 'Operating, investing, and financing cash flows',
    defaultPeriods: 4,
    requiredInputs: ['Net Income', 'Depreciation'],
    categories: []
  },
  Forecasting: {
    outputType: 'Forecasting',
    name: 'Financial Forecasting',
    description: 'Multi-period projections with scenarios',
    defaultPeriods: 12,
    requiredInputs: ['Historical Revenue', 'Growth Assumptions'],
    categories: []
  },
  CapEx: {
    outputType: 'CapEx',
    name: 'Capital Expenditure Analysis',
    description: 'Investment planning and ROI calculations',
    defaultPeriods: 5,
    requiredInputs: ['Initial Investment', 'Expected Cash Flows'],
    categories: []
  },
  WorkingCapital: {
    outputType: 'WorkingCapital',
    name: 'Working Capital Analysis',
    description: 'Current assets and liabilities management',
    defaultPeriods: 4,
    requiredInputs: ['Current Assets', 'Current Liabilities'],
    categories: []
  },
  Depreciation: {
    outputType: 'Depreciation',
    name: 'Depreciation Schedule',
    description: 'Asset depreciation tracking over time',
    defaultPeriods: 10,
    requiredInputs: ['Asset Cost', 'Useful Life'],
    categories: []
  },
  TaxPlanning: {
    outputType: 'TaxPlanning',
    name: 'Tax Planning Worksheet',
    description: 'Tax liability calculations and planning',
    defaultPeriods: 1,
    requiredInputs: ['Taxable Income', 'Tax Rates'],
    categories: []
  },
  LoanAmortization: {
    outputType: 'LoanAmortization',
    name: 'Loan Amortization Schedule',
    description: 'Principal and interest payment schedules',
    defaultPeriods: 12,
    requiredInputs: ['Principal Amount', 'Interest Rate', 'Term'],
    categories: []
  }
}

export function getTemplateByOutputType(outputType: string): StatementTemplate | null {
  return STATEMENT_TEMPLATES[outputType] || null
}

export function getLineItemsForTemplate(outputType: string): LineItemTemplate[] {
  const template = getTemplateByOutputType(outputType)
  if (!template) return []
  
  return template.categories.flatMap(category => 
    category.lineItems.map(item => ({
      ...item,
      category: category.name
    }))
  )
}