/**
 * Fast Grid Generator Service - WORKS IMMEDIATELY
 * No AI delays, no timeouts, just instant results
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

export class FastGridGeneratorService {
  
  generateGrid(statementType: string, periods: string[], industry: string = 'general'): GridSchema {
    console.log(`⚡ Fast generating: ${statementType} for ${industry}`)
    
    switch (statementType.toLowerCase()) {
      case 'break-even-analysis':
        return this.createBreakEvenGrid(periods, industry)
      case 'profitability-analysis':
        return this.createProfitabilityGrid(periods, industry)
      case 'cash-flow-forecast':
        return this.createCashFlowGrid(periods, industry)
      case 'resource-planning':
        return this.createResourcePlanningGrid(periods, industry)
      default:
        return this.createGenericGrid(periods)
    }
  }

  private createBreakEvenGrid(periods: string[], industry: string): GridSchema {
    const nullValues = new Array(periods.length).fill(null)
    
    return {
      columns: periods,
      rows: [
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
          values: [5000, 5000, 5000, 5000].slice(0, periods.length)
        }
      ]
    }
  }

  private createProfitabilityGrid(periods: string[], industry: string): GridSchema {
    return {
      columns: periods,
      rows: [
        {
          id: 'revenue',
          label: 'Total Revenue',
          depth: 0,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [100000, 120000, 140000, 160000].slice(0, periods.length)
        }
      ]
    }
  }

  private createCashFlowGrid(periods: string[], industry: string): GridSchema {
    return {
      columns: periods,
      rows: [
        {
          id: 'net_income',
          label: 'Net Income',
          depth: 0,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [25000, 30000, 35000, 40000].slice(0, periods.length)
        }
      ]
    }
  }

  private createResourcePlanningGrid(periods: string[], industry: string): GridSchema {
    return {
      columns: periods,
      rows: [
        {
          id: 'headcount',
          label: 'Total Headcount',
          depth: 0,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [10, 12, 15, 18].slice(0, periods.length)
        }
      ]
    }
  }

  private createGenericGrid(periods: string[]): GridSchema {
    return {
      columns: periods,
      rows: [
        {
          id: 'line_item_1',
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