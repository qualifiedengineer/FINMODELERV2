/**
 * Simple Grid Generator - NO AI, JUST WORKING CODE
 * 
 * This generates actual working financial grids without any AI complexity
 */

export interface SimpleGridRow {
  id: string
  label: string
  depth: number
  isCategory: boolean
  readOnly: boolean
  includeInAggregation: boolean
  formula: string | null
  values: (number | null)[]
}

export interface SimpleGridSchema {
  columns: string[]
  rows: SimpleGridRow[]
}

export class SimpleGridGenerator {
  
  /**
   * Generate a working grid - NO AI, guaranteed to work
   */
  static generateGrid(statementType: string, periods: string[], industry: string = 'general'): SimpleGridSchema {
    console.log(`🔧 Generating SIMPLE working grid: ${statementType}`)
    
    switch (statementType.toLowerCase()) {
      case 'break-even-analysis':
        return this.createBreakEvenGrid(periods)
      
      case 'profitability-analysis':
        return this.createProfitabilityGrid(periods)
      
      case 'cash-flow-forecast':
        return this.createCashFlowGrid(periods)
      
      case 'resource-planning':
        return this.createResourceGrid(periods)
      
      default:
        return this.createBasicGrid(periods)
    }
  }

  private static createBreakEvenGrid(periods: string[]): SimpleGridSchema {
    const nulls = new Array(periods.length).fill(null)
    
    return {
      columns: periods,
      rows: [
        // Fixed Costs Section
        {
          id: 'fixed_costs_header',
          label: 'Fixed Costs',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: nulls
        },
        {
          id: 'rent',
          label: 'Rent & Facilities',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [8000, 8000, 8000, 8000, 8000].slice(0, periods.length)
        },
        {
          id: 'salaries',
          label: 'Fixed Salaries',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [5000, 5000, 5000, 5000, 5000].slice(0, periods.length)
        },
        {
          id: 'insurance',
          label: 'Insurance',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [2000, 2000, 2000, 2000, 2000].slice(0, periods.length)
        },
        {
          id: 'total_fixed_costs',
          label: 'Total Fixed Costs',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'rent + salaries + insurance',
          values: [15000, 15000, 15000, 15000, 15000].slice(0, periods.length)
        },
        
        // Variable Costs Section
        {
          id: 'variable_costs_header',
          label: 'Variable Costs (Per Unit)',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: nulls
        },
        {
          id: 'materials_per_unit',
          label: 'Materials per Unit',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [5, 5, 5, 5, 5].slice(0, periods.length)
        },
        {
          id: 'labor_per_unit',
          label: 'Labor per Unit',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [3, 3, 3, 3, 3].slice(0, periods.length)
        },
        {
          id: 'total_variable_per_unit',
          label: 'Total Variable Cost per Unit',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'materials_per_unit + labor_per_unit',
          values: [8, 8, 8, 8, 8].slice(0, periods.length)
        },
        
        // Pricing Section
        {
          id: 'pricing_header',
          label: 'Pricing',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: nulls
        },
        {
          id: 'price_per_unit',
          label: 'Price per Unit',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [25, 25, 25, 25, 25].slice(0, periods.length)
        },
        {
          id: 'contribution_margin',
          label: 'Contribution Margin per Unit',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'price_per_unit - total_variable_per_unit',
          values: [17, 17, 17, 17, 17].slice(0, periods.length)
        },
        
        // Break-Even Analysis
        {
          id: 'breakeven_header',
          label: 'Break-Even Analysis',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: nulls
        },
        {
          id: 'breakeven_units',
          label: 'Break-Even Units',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'total_fixed_costs / contribution_margin',
          values: [882, 882, 882, 882, 882].slice(0, periods.length)
        },
        {
          id: 'breakeven_revenue',
          label: 'Break-Even Revenue',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'breakeven_units * price_per_unit',
          values: [22050, 22050, 22050, 22050, 22050].slice(0, periods.length)
        }
      ]
    }
  }

  private static createProfitabilityGrid(periods: string[]): SimpleGridSchema {
    const nulls = new Array(periods.length).fill(null)
    
    return {
      columns: periods,
      rows: [
        // Revenue
        {
          id: 'revenue_header',
          label: 'Revenue',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: nulls
        },
        {
          id: 'product_revenue',
          label: 'Product Revenue',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [80000, 90000, 100000, 110000, 120000].slice(0, periods.length)
        },
        {
          id: 'service_revenue',
          label: 'Service Revenue',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [20000, 25000, 30000, 35000, 40000].slice(0, periods.length)
        },
        {
          id: 'total_revenue',
          label: 'Total Revenue',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'product_revenue + service_revenue',
          values: [100000, 115000, 130000, 145000, 160000].slice(0, periods.length)
        },
        
        // Costs
        {
          id: 'costs_header',
          label: 'Cost of Goods Sold',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: nulls
        },
        {
          id: 'materials',
          label: 'Materials',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [30000, 34500, 39000, 43500, 48000].slice(0, periods.length)
        },
        {
          id: 'labor',
          label: 'Direct Labor',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [20000, 23000, 26000, 29000, 32000].slice(0, periods.length)
        },
        {
          id: 'total_cogs',
          label: 'Total COGS',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'materials + labor',
          values: [50000, 57500, 65000, 72500, 80000].slice(0, periods.length)
        },
        
        // Gross Profit
        {
          id: 'gross_profit',
          label: 'Gross Profit',
          depth: 0,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'total_revenue - total_cogs',
          values: [50000, 57500, 65000, 72500, 80000].slice(0, periods.length)
        },
        
        // Operating Expenses
        {
          id: 'opex_header',
          label: 'Operating Expenses',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: nulls
        },
        {
          id: 'marketing',
          label: 'Sales & Marketing',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [15000, 17000, 19000, 21000, 23000].slice(0, periods.length)
        },
        {
          id: 'admin',
          label: 'General & Admin',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [10000, 11000, 12000, 13000, 14000].slice(0, periods.length)
        },
        {
          id: 'total_opex',
          label: 'Total Operating Expenses',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'marketing + admin',
          values: [25000, 28000, 31000, 34000, 37000].slice(0, periods.length)
        },
        
        // Net Profit
        {
          id: 'net_profit',
          label: 'Net Profit',
          depth: 0,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'gross_profit - total_opex',
          values: [25000, 29500, 34000, 38500, 43000].slice(0, periods.length)
        }
      ]
    }
  }

  private static createCashFlowGrid(periods: string[]): SimpleGridSchema {
    const nulls = new Array(periods.length).fill(null)
    
    return {
      columns: periods,
      rows: [
        // Operating Activities
        {
          id: 'operating_header',
          label: 'Operating Activities',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: nulls
        },
        {
          id: 'net_income',
          label: 'Net Income',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [25000, 30000, 35000, 40000, 45000].slice(0, periods.length)
        },
        {
          id: 'depreciation',
          label: 'Depreciation',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [5000, 5000, 5000, 5000, 5000].slice(0, periods.length)
        },
        {
          id: 'working_capital',
          label: 'Working Capital Change',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [-2000, -3000, -2000, -1000, 0].slice(0, periods.length)
        },
        {
          id: 'operating_cash_flow',
          label: 'Operating Cash Flow',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'net_income + depreciation + working_capital',
          values: [28000, 32000, 38000, 44000, 50000].slice(0, periods.length)
        },
        
        // Investing Activities
        {
          id: 'investing_header',
          label: 'Investing Activities',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: nulls
        },
        {
          id: 'capex',
          label: 'Capital Expenditures',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [-10000, -15000, -8000, -12000, -10000].slice(0, periods.length)
        },
        
        // Free Cash Flow
        {
          id: 'free_cash_flow',
          label: 'Free Cash Flow',
          depth: 0,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'operating_cash_flow + capex',
          values: [18000, 17000, 30000, 32000, 40000].slice(0, periods.length)
        }
      ]
    }
  }

  private static createResourceGrid(periods: string[]): SimpleGridSchema {
    const nulls = new Array(periods.length).fill(null)
    
    return {
      columns: periods,
      rows: [
        // Engineering Team
        {
          id: 'engineering_header',
          label: 'Engineering Team',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: nulls
        },
        {
          id: 'eng_headcount',
          label: 'Headcount',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [5, 6, 7, 8, 9].slice(0, periods.length)
        },
        {
          id: 'eng_salary',
          label: 'Average Salary',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [12000, 12000, 12000, 12000, 12000].slice(0, periods.length)
        },
        {
          id: 'eng_total_cost',
          label: 'Total Engineering Cost',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: true,
          formula: 'eng_headcount * eng_salary',
          values: [60000, 72000, 84000, 96000, 108000].slice(0, periods.length)
        },
        
        // Marketing Team
        {
          id: 'marketing_header',
          label: 'Marketing Team',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: nulls
        },
        {
          id: 'mkt_headcount',
          label: 'Headcount',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [2, 2, 3, 3, 4].slice(0, periods.length)
        },
        {
          id: 'mkt_salary',
          label: 'Average Salary',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [8000, 8000, 8000, 8000, 8000].slice(0, periods.length)
        },
        {
          id: 'mkt_total_cost',
          label: 'Total Marketing Cost',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: true,
          formula: 'mkt_headcount * mkt_salary',
          values: [16000, 16000, 24000, 24000, 32000].slice(0, periods.length)
        },
        
        // Total
        {
          id: 'total_resource_cost',
          label: 'Total Resource Cost',
          depth: 0,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'eng_total_cost + mkt_total_cost',
          values: [76000, 88000, 108000, 120000, 140000].slice(0, periods.length)
        }
      ]
    }
  }

  private static createBasicGrid(periods: string[]): SimpleGridSchema {
    return {
      columns: periods,
      rows: [
        {
          id: 'sample_input',
          label: 'Sample Input',
          depth: 0,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [1000, 1200, 1400, 1600, 1800].slice(0, periods.length)
        },
        {
          id: 'sample_calculation',
          label: 'Sample Calculation (Input × 2)',
          depth: 0,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'sample_input * 2',
          values: [2000, 2400, 2800, 3200, 3600].slice(0, periods.length)
        }
      ]
    }
  }
}