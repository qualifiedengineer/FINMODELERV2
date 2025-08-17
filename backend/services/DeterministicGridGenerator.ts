/**
 * Deterministic Grid Generator - NO AI BULLSHIT
 * 
 * This actually works because it uses predefined templates instead of relying on AI
 */

export interface GridRow {
  id: string
  label: string
  depth: number
  isCategory: boolean
  readOnly: boolean
  includeInAggregation: boolean
  formula: string | null
  values: (number | null)[]
}

export interface GridSchema {
  columns: string[]
  rows: GridRow[]
}

export interface GenerationRequest {
  statementType: string
  periods: string[]
  industry?: string
  complexity?: 'basic' | 'intermediate' | 'advanced'
}

export interface GenerationResult {
  success: boolean
  grid: GridSchema
  processingTime: number
  confidence: number
  warnings: string[]
  fallbackUsed: boolean
}

export class DeterministicGridGenerator {
  
  /**
   * Generate a financial grid using deterministic templates - NO AI
   */
  async generateGrid(request: GenerationRequest): Promise<GenerationResult> {
    const startTime = Date.now()
    
    console.log('🎯 Generating DETERMINISTIC grid (no AI bullshit):', request.statementType)
    
    try {
      const grid = this.createGridFromTemplate(request)
      const processingTime = Date.now() - startTime
      
      console.log('✅ Deterministic grid generated successfully:', {
        rows: grid.rows.length,
        columns: grid.columns.length,
        processingTime
      })
      
      return {
        success: true,
        grid,
        processingTime,
        confidence: 1.0, // 100% confidence because it's deterministic
        warnings: [],
        fallbackUsed: false
      }
      
    } catch (error) {
      console.error('❌ Deterministic generation failed:', error)
      
      const fallbackGrid = this.createMinimalFallback(request.periods)
      const processingTime = Date.now() - startTime
      
      return {
        success: true,
        grid: fallbackGrid,
        processingTime,
        confidence: 0.8,
        warnings: ['Used minimal fallback template'],
        fallbackUsed: true
      }
    }
  }

  /**
   * Create grid from predefined templates
   */
  private createGridFromTemplate(request: GenerationRequest): GridSchema {
    const { statementType, periods, industry, complexity } = request
    
    switch (statementType.toLowerCase()) {
      case 'break-even-analysis':
        return this.createBreakEvenAnalysis(periods, industry, complexity)
      
      case 'profitability-analysis':
        return this.createProfitabilityAnalysis(periods, industry, complexity)
      
      case 'cash-flow-forecast':
        return this.createCashFlowForecast(periods, industry, complexity)
      
      case 'resource-planning':
        return this.createResourcePlanning(periods, industry, complexity)
      
      default:
        return this.createGenericTemplate(periods)
    }
  }

  /**
   * Break-Even Analysis Template
   */
  private createBreakEvenAnalysis(periods: string[], industry?: string, complexity?: string): GridSchema {
    const nullValues = new Array(periods.length).fill(null)
    
    // Sample values that make sense
    const fixedCostValues = [50000, 52000, 54000, 56000, 58000].slice(0, periods.length)
    const variableCostValues = [15, 15, 16, 16, 17].slice(0, periods.length)
    const priceValues = [25, 26, 27, 28, 29].slice(0, periods.length)
    const unitsValues = [5000, 5200, 5400, 5600, 5800].slice(0, periods.length)
    
    // Calculate break-even units: fixed costs / (price - variable cost)
    const breakEvenUnits = fixedCostValues.map((fixed, i) => 
      Math.round(fixed / (priceValues[i] - variableCostValues[i]))
    )
    
    // Calculate break-even revenue
    const breakEvenRevenue = breakEvenUnits.map((units, i) => units * priceValues[i])
    
    return {
      columns: periods,
      rows: [
        // Fixed Costs Section
        {
          id: 'fixed_costs',
          label: 'Fixed Costs',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
        },
        {
          id: 'rent',
          label: 'Rent & Utilities',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [20000, 20500, 21000, 21500, 22000].slice(0, periods.length)
        },
        {
          id: 'salaries',
          label: 'Fixed Salaries',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [25000, 26000, 27000, 28000, 29000].slice(0, periods.length)
        },
        {
          id: 'insurance',
          label: 'Insurance & Legal',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [5000, 5500, 6000, 6500, 7000].slice(0, periods.length)
        },
        {
          id: 'total_fixed_costs',
          label: 'Total Fixed Costs',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'rent + salaries + insurance',
          values: fixedCostValues
        },
        
        // Variable Costs Section
        {
          id: 'variable_costs',
          label: 'Variable Costs (Per Unit)',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
        },
        {
          id: 'materials_per_unit',
          label: 'Materials per Unit',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [8, 8, 8.5, 8.5, 9].slice(0, periods.length)
        },
        {
          id: 'labor_per_unit',
          label: 'Labor per Unit',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [7, 7, 7.5, 7.5, 8].slice(0, periods.length)
        },
        {
          id: 'total_variable_cost_per_unit',
          label: 'Total Variable Cost per Unit',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'materials_per_unit + labor_per_unit',
          values: variableCostValues
        },
        
        // Revenue Section
        {
          id: 'revenue',
          label: 'Revenue',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
        },
        {
          id: 'price_per_unit',
          label: 'Price per Unit',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: priceValues
        },
        {
          id: 'units_sold',
          label: 'Units Sold',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: unitsValues
        },
        {
          id: 'total_revenue',
          label: 'Total Revenue',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'price_per_unit * units_sold',
          values: priceValues.map((price, i) => price * unitsValues[i])
        },
        
        // Break-Even Analysis
        {
          id: 'break_even_analysis',
          label: 'Break-Even Analysis',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
        },
        {
          id: 'contribution_margin_per_unit',
          label: 'Contribution Margin per Unit',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'price_per_unit - total_variable_cost_per_unit',
          values: priceValues.map((price, i) => price - variableCostValues[i])
        },
        {
          id: 'break_even_units',
          label: 'Break-Even Point (Units)',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'total_fixed_costs / contribution_margin_per_unit',
          values: breakEvenUnits
        },
        {
          id: 'break_even_revenue',
          label: 'Break-Even Point (Revenue)',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'break_even_units * price_per_unit',
          values: breakEvenRevenue
        }
      ]
    }
  }

  /**
   * Profitability Analysis Template
   */
  private createProfitabilityAnalysis(periods: string[], industry?: string, complexity?: string): GridSchema {
    const nullValues = new Array(periods.length).fill(null)
    
    // Sample values
    const revenueValues = [100000, 110000, 125000, 140000, 160000].slice(0, periods.length)
    const cogsValues = [40000, 44000, 50000, 56000, 64000].slice(0, periods.length)
    const opexValues = [35000, 38000, 42000, 46000, 50000].slice(0, periods.length)
    
    return {
      columns: periods,
      rows: [
        // Revenue Section
        {
          id: 'revenue',
          label: 'Revenue',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
        },
        {
          id: 'product_revenue',
          label: 'Product Revenue',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: revenueValues.map(v => Math.round(v * 0.7))
        },
        {
          id: 'service_revenue',
          label: 'Service Revenue',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: revenueValues.map(v => Math.round(v * 0.3))
        },
        {
          id: 'total_revenue',
          label: 'Total Revenue',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'product_revenue + service_revenue',
          values: revenueValues
        },
        
        // Cost of Goods Sold
        {
          id: 'cogs',
          label: 'Cost of Goods Sold',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
        },
        {
          id: 'materials',
          label: 'Materials',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: cogsValues.map(v => Math.round(v * 0.6))
        },
        {
          id: 'direct_labor',
          label: 'Direct Labor',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: cogsValues.map(v => Math.round(v * 0.4))
        },
        {
          id: 'total_cogs',
          label: 'Total COGS',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'materials + direct_labor',
          values: cogsValues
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
          values: revenueValues.map((rev, i) => rev - cogsValues[i])
        },
        
        // Operating Expenses
        {
          id: 'operating_expenses',
          label: 'Operating Expenses',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
        },
        {
          id: 'sales_marketing',
          label: 'Sales & Marketing',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: opexValues.map(v => Math.round(v * 0.5))
        },
        {
          id: 'general_admin',
          label: 'General & Administrative',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: opexValues.map(v => Math.round(v * 0.5))
        },
        {
          id: 'total_opex',
          label: 'Total Operating Expenses',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'sales_marketing + general_admin',
          values: opexValues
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
          values: revenueValues.map((rev, i) => (rev - cogsValues[i]) - opexValues[i])
        },
        
        // Profit Margins
        {
          id: 'profit_margins',
          label: 'Profit Margins',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
        },
        {
          id: 'gross_margin_pct',
          label: 'Gross Margin %',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: '(gross_profit / total_revenue) * 100',
          values: revenueValues.map((rev, i) => Math.round(((rev - cogsValues[i]) / rev) * 100))
        },
        {
          id: 'net_margin_pct',
          label: 'Net Margin %',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: '(net_profit / total_revenue) * 100',
          values: revenueValues.map((rev, i) => {
            const netProfit = (rev - cogsValues[i]) - opexValues[i]
            return Math.round((netProfit / rev) * 100)
          })
        }
      ]
    }
  }

  /**
   * Cash Flow Forecast Template
   */
  private createCashFlowForecast(periods: string[], industry?: string, complexity?: string): GridSchema {
    const nullValues = new Array(periods.length).fill(null)
    
    return {
      columns: periods,
      rows: [
        // Operating Activities
        {
          id: 'operating_activities',
          label: 'Operating Activities',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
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
          id: 'working_capital_change',
          label: 'Working Capital Changes',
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
          formula: 'net_income + depreciation + working_capital_change',
          values: [28000, 32000, 38000, 44000, 50000].slice(0, periods.length)
        },
        
        // Investing Activities
        {
          id: 'investing_activities',
          label: 'Investing Activities',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
        },
        {
          id: 'capex',
          label: 'Capital Expenditures',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [-10000, -8000, -12000, -15000, -10000].slice(0, periods.length)
        },
        {
          id: 'investing_cash_flow',
          label: 'Investing Cash Flow',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'capex',
          values: [-10000, -8000, -12000, -15000, -10000].slice(0, periods.length)
        },
        
        // Financing Activities
        {
          id: 'financing_activities',
          label: 'Financing Activities',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
        },
        {
          id: 'debt_proceeds',
          label: 'Debt Proceeds',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [0, 0, 20000, 0, 0].slice(0, periods.length)
        },
        {
          id: 'financing_cash_flow',
          label: 'Financing Cash Flow',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'debt_proceeds',
          values: [0, 0, 20000, 0, 0].slice(0, periods.length)
        },
        
        // Net Cash Flow
        {
          id: 'net_cash_flow',
          label: 'Net Cash Flow',
          depth: 0,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'operating_cash_flow + investing_cash_flow + financing_cash_flow',
          values: [18000, 24000, 46000, 29000, 40000].slice(0, periods.length)
        },
        
        // Cash Balance
        {
          id: 'beginning_cash',
          label: 'Beginning Cash Balance',
          depth: 0,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [50000, 68000, 92000, 138000, 167000].slice(0, periods.length)
        },
        {
          id: 'ending_cash',
          label: 'Ending Cash Balance',
          depth: 0,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'beginning_cash + net_cash_flow',
          values: [68000, 92000, 138000, 167000, 207000].slice(0, periods.length)
        }
      ]
    }
  }

  /**
   * Resource Planning Template
   */
  private createResourcePlanning(periods: string[], industry?: string, complexity?: string): GridSchema {
    const nullValues = new Array(periods.length).fill(null)
    
    return {
      columns: periods,
      rows: [
        // Engineering Team
        {
          id: 'engineering_team',
          label: 'Engineering Team',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
        },
        {
          id: 'frontend_engineers',
          label: 'Frontend Engineers',
          depth: 1,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
        },
        {
          id: 'fe_headcount',
          label: 'Headcount',
          depth: 2,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [3, 4, 4, 5, 5].slice(0, periods.length)
        },
        {
          id: 'fe_salary_rate',
          label: 'Salary Rate',
          depth: 2,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [11000, 11000, 11500, 11500, 12000].slice(0, periods.length)
        },
        {
          id: 'fe_payroll',
          label: 'Payroll',
          depth: 2,
          isCategory: false,
          readOnly: true,
          includeInAggregation: true,
          formula: 'fe_headcount * fe_salary_rate',
          values: [33000, 44000, 46000, 57500, 60000].slice(0, periods.length)
        },
        
        // Backend Engineers
        {
          id: 'backend_engineers',
          label: 'Backend Engineers',
          depth: 1,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
        },
        {
          id: 'be_headcount',
          label: 'Headcount',
          depth: 2,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [2, 2, 3, 3, 4].slice(0, periods.length)
        },
        {
          id: 'be_salary_rate',
          label: 'Salary Rate',
          depth: 2,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [13000, 13000, 13500, 13500, 14000].slice(0, periods.length)
        },
        {
          id: 'be_payroll',
          label: 'Payroll',
          depth: 2,
          isCategory: false,
          readOnly: true,
          includeInAggregation: true,
          formula: 'be_headcount * be_salary_rate',
          values: [26000, 26000, 40500, 40500, 56000].slice(0, periods.length)
        },
        
        // Engineering Total
        {
          id: 'engineering_payroll_total',
          label: 'Engineering Payroll Total',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: true,
          formula: 'fe_payroll + be_payroll',
          values: [59000, 70000, 86500, 98000, 116000].slice(0, periods.length)
        },
        
        // Marketing Team
        {
          id: 'marketing_team',
          label: 'Marketing Team',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
        },
        {
          id: 'marketing_headcount',
          label: 'Headcount',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [2, 2, 3, 3, 4].slice(0, periods.length)
        },
        {
          id: 'marketing_salary_rate',
          label: 'Salary Rate',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [9000, 9000, 9500, 9500, 10000].slice(0, periods.length)
        },
        {
          id: 'marketing_payroll',
          label: 'Payroll',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: true,
          formula: 'marketing_headcount * marketing_salary_rate',
          values: [18000, 18000, 28500, 28500, 40000].slice(0, periods.length)
        },
        
        // Total Resource Cost
        {
          id: 'total_resource_cost',
          label: 'Total Resource Cost',
          depth: 0,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'engineering_payroll_total + marketing_payroll',
          values: [77000, 88000, 115000, 126500, 156000].slice(0, periods.length)
        }
      ]
    }
  }

  /**
   * Generic Template
   */
  private createGenericTemplate(periods: string[]): GridSchema {
    return {
      columns: periods,
      rows: [
        {
          id: 'revenue',
          label: 'Revenue',
          depth: 0,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [100000, 110000, 120000, 130000, 140000].slice(0, periods.length)
        },
        {
          id: 'expenses',
          label: 'Expenses',
          depth: 0,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [60000, 65000, 70000, 75000, 80000].slice(0, periods.length)
        },
        {
          id: 'profit',
          label: 'Profit',
          depth: 0,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'revenue - expenses',
          values: [40000, 45000, 50000, 55000, 60000].slice(0, periods.length)
        }
      ]
    }
  }

  /**
   * Minimal fallback
   */
  private createMinimalFallback(periods: string[]): GridSchema {
    return {
      columns: periods,
      rows: [
        {
          id: 'sample_item',
          label: 'Sample Line Item',
          depth: 0,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: new Array(periods.length).fill(0)
        }
      ]
    }
  }
}