import { AppConfig, StatementType } from '../components/FinanceApp'

export type TimeScale = 'Monthly' | 'Quarterly' | 'Annual'

export interface FinancialData {
  columns: string[]
  rows: FinancialRow[]
}

export interface FinancialRow {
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

export interface TimeScaleConversion {
  sourceScale: TimeScale
  targetScale: TimeScale
  conversionFactor: number
  aggregationMethod: 'sum' | 'average' | 'end_of_period' | 'interpolate'
  seasonalAdjustment: boolean
}

export interface ScalingRule {
  lineItemPattern: RegExp
  dataType: 'flow' | 'point_in_time'
  scalingMethod: 'proportional' | 'interpolated' | 'end_of_period'
  seasonalityApplied: boolean
}

export class TimeScaleEngine {
  private scalingRules: ScalingRule[] = []
  private seasonalFactors: Record<string, number[]> = {}

  constructor() {
    this.initializeScalingRules()
    this.initializeSeasonalFactors()
  }

  /**
   * Convert financial data between time scales while maintaining accuracy
   */
  convertTimeScale(
    data: FinancialData,
    fromScale: TimeScale,
    toScale: TimeScale,
    statementType: StatementType,
    originalProjectionRange?: string
  ): FinancialData {
    if (fromScale === toScale) {
      return data
    }

    console.log(`Converting from ${fromScale} to ${toScale} for ${statementType}`)

    // Generate new time periods
    const newColumns = this.generateTimePeriods(toScale, originalProjectionRange)
    
    // Convert each row based on its data type and scaling rules
    const convertedRows = data.rows.map(row => {
      const rule = this.getScalingRule(row.name, statementType)
      const convertedValues = this.convertRowValues(
        row.values,
        fromScale,
        toScale,
        rule,
        row.name
      )

      return {
        ...row,
        values: convertedValues
      }
    })

    const convertedData: FinancialData = {
      columns: newColumns,
      rows: convertedRows
    }

    // Maintain financial statement integrity
    return this.maintainFinancialIntegrity(convertedData, statementType)
  }

  /**
   * Convert values for a single row based on scaling rules
   */
  private convertRowValues(
    values: number[],
    fromScale: TimeScale,
    toScale: TimeScale,
    rule: ScalingRule,
    lineItemName: string
  ): number[] {
    const conversion = this.getConversionParameters(fromScale, toScale)
    
    if (rule.dataType === 'flow') {
      return this.scaleFlowData(values, conversion, rule, lineItemName)
    } else {
      return this.scalePointInTimeData(values, conversion, rule)
    }
  }

  /**
   * Scale flow data (revenue, expenses, etc.) with proportional conversion
   */
  private scaleFlowData(
    values: number[],
    conversion: TimeScaleConversion,
    rule: ScalingRule,
    lineItemName: string
  ): number[] {
    const { sourceScale, targetScale, conversionFactor } = conversion
    
    if (this.isUpscaling(sourceScale, targetScale)) {
      // Converting to larger periods (e.g., monthly to quarterly)
      return this.aggregateFlowData(values, conversionFactor)
    } else {
      // Converting to smaller periods (e.g., quarterly to monthly)
      return this.distributeFlowData(values, conversionFactor, rule, lineItemName)
    }
  }

  /**
   * Scale point-in-time data (balance sheet items) with appropriate interpolation
   */
  private scalePointInTimeData(
    values: number[],
    conversion: TimeScaleConversion,
    rule: ScalingRule
  ): number[] {
    const { sourceScale, targetScale, conversionFactor } = conversion
    
    if (this.isUpscaling(sourceScale, targetScale)) {
      // Use end-of-period values for aggregation
      return this.aggregatePointInTimeData(values, conversionFactor)
    } else {
      // Interpolate between periods
      return this.interpolatePointInTimeData(values, conversionFactor)
    }
  }

  /**
   * Aggregate flow data when converting to larger time periods
   */
  private aggregateFlowData(values: number[], conversionFactor: number): number[] {
    const result: number[] = []
    
    // Skip the first value (TTM) and aggregate the rest
    result.push(values[0] || 0) // Keep TTM as is
    
    for (let i = 1; i < values.length; i += conversionFactor) {
      const periodSum = values.slice(i, i + conversionFactor)
        .reduce((sum, val) => sum + (val || 0), 0)
      result.push(Math.round(periodSum))
    }
    
    return result
  }

  /**
   * Distribute flow data when converting to smaller time periods
   */
  private distributeFlowData(
    values: number[],
    conversionFactor: number,
    rule: ScalingRule,
    lineItemName: string
  ): number[] {
    const result: number[] = []
    
    // Keep TTM as is (first value)
    result.push(values[0] || 0)
    
    // Distribute the rest of the values
    for (let valueIndex = 1; valueIndex < values.length; valueIndex++) {
      const value = values[valueIndex] || 0
      const baseValue = value / conversionFactor
      
      if (rule.seasonalityApplied && conversionFactor <= 4) {
        // Apply seasonal factors for quarterly or smaller distributions
        const seasonalFactors = this.getSeasonalFactors(lineItemName)
        let distributedValues: number[] = []
        
        for (let i = 0; i < conversionFactor; i++) {
          const seasonalValue = baseValue * (seasonalFactors[i % seasonalFactors.length] || 1)
          distributedValues.push(seasonalValue)
        }
        
        // Ensure the total matches the original value exactly
        const totalDistributed = distributedValues.reduce((sum, val) => sum + val, 0)
        const adjustment = value - totalDistributed
        
        // Apply adjustment to the largest value to maintain total
        if (Math.abs(adjustment) > 0.01) {
          const maxIndex = distributedValues.indexOf(Math.max(...distributedValues))
          distributedValues[maxIndex] += adjustment
        }
        
        distributedValues.forEach(val => result.push(Math.round(val)))
      } else {
        // Equal distribution with remainder handling
        const equalValue = Math.floor(baseValue)
        const remainder = value % conversionFactor
        
        for (let i = 0; i < conversionFactor; i++) {
          const adjustedValue = i < remainder ? equalValue + 1 : equalValue
          result.push(adjustedValue)
        }
      }
    }
    
    return result
  }

  /**
   * Aggregate point-in-time data using end-of-period values
   */
  private aggregatePointInTimeData(values: number[], conversionFactor: number): number[] {
    const result: number[] = []
    
    // Keep TTM as is
    result.push(values[0] || 0)
    
    // Use end-of-period values for aggregation
    for (let i = conversionFactor; i < values.length; i += conversionFactor) {
      result.push(values[i] || 0)
    }
    
    return result
  }

  /**
   * Interpolate point-in-time data for smaller time periods
   */
  private interpolatePointInTimeData(values: number[], conversionFactor: number): number[] {
    const result: number[] = []
    
    // Keep TTM as is
    result.push(values[0] || 0)
    
    // Interpolate between periods starting from index 1
    for (let i = 1; i < values.length; i++) {
      const startValue = values[i - 1] || 0
      const endValue = values[i] || 0
      const increment = (endValue - startValue) / conversionFactor
      
      for (let j = 0; j < conversionFactor; j++) {
        const interpolatedValue = startValue + (increment * (j + 1))
        result.push(Math.round(interpolatedValue))
      }
    }
    
    return result
  }

  /**
   * Generate time periods for the target time scale
   */
  private generateTimePeriods(timeScale: TimeScale, originalProjectionRange?: string): string[] {
    const currentYear = new Date().getFullYear()
    
    // Determine the number of years based on the original projection range
    let numberOfYears = 4 // default
    if (originalProjectionRange) {
      if (originalProjectionRange.includes('3-Year')) {
        numberOfYears = 3
      } else if (originalProjectionRange.includes('5-Year')) {
        numberOfYears = 5
      }
    }
    
    console.log(`Generating periods for ${timeScale} with ${numberOfYears} years`)
    
    switch (timeScale) {
      case 'Monthly':
        const totalMonths = numberOfYears * 12
        const monthPeriods: string[] = ['TTM']
        
        for (let i = 0; i < totalMonths; i++) {
          const monthDate = new Date(currentYear, i)
          const month = monthDate.toLocaleDateString('en-US', { month: 'short' })
          const year = monthDate.getFullYear()
          monthPeriods.push(`${month} ${year}`)
        }
        
        return monthPeriods
      
      case 'Quarterly':
        const totalQuarters = numberOfYears * 4
        const quarterPeriods: string[] = ['TTM']
        
        for (let i = 0; i < totalQuarters; i++) {
          const yearOffset = Math.floor(i / 4)
          const quarter = (i % 4) + 1
          quarterPeriods.push(`Q${quarter} ${currentYear + yearOffset}`)
        }
        
        return quarterPeriods
      
      case 'Annual':
        return ['TTM', ...Array.from({ length: numberOfYears }, (_, i) => `${currentYear + i}`)]
      
      default:
        return ['TTM', ...Array.from({ length: numberOfYears }, (_, i) => `${currentYear + i}`)]
    }
  }

  /**
   * Get conversion parameters between time scales
   */
  private getConversionParameters(fromScale: TimeScale, toScale: TimeScale): TimeScaleConversion {
    const conversionMatrix: Record<string, TimeScaleConversion> = {
      'Monthly-Quarterly': {
        sourceScale: 'Monthly',
        targetScale: 'Quarterly',
        conversionFactor: 3,
        aggregationMethod: 'sum',
        seasonalAdjustment: false
      },
      'Monthly-Annual': {
        sourceScale: 'Monthly',
        targetScale: 'Annual',
        conversionFactor: 12,
        aggregationMethod: 'sum',
        seasonalAdjustment: false
      },
      'Quarterly-Monthly': {
        sourceScale: 'Quarterly',
        targetScale: 'Monthly',
        conversionFactor: 3,
        aggregationMethod: 'interpolate',
        seasonalAdjustment: true
      },
      'Quarterly-Annual': {
        sourceScale: 'Quarterly',
        targetScale: 'Annual',
        conversionFactor: 4,
        aggregationMethod: 'sum',
        seasonalAdjustment: false
      },
      'Annual-Quarterly': {
        sourceScale: 'Annual',
        targetScale: 'Quarterly',
        conversionFactor: 4,
        aggregationMethod: 'interpolate',
        seasonalAdjustment: true
      },
      'Annual-Monthly': {
        sourceScale: 'Annual',
        targetScale: 'Monthly',
        conversionFactor: 12,
        aggregationMethod: 'interpolate',
        seasonalAdjustment: true
      }
    }

    const key = `${fromScale}-${toScale}`
    return conversionMatrix[key] || {
      sourceScale: fromScale,
      targetScale: toScale,
      conversionFactor: 1,
      aggregationMethod: 'sum',
      seasonalAdjustment: false
    }
  }

  /**
   * Determine if we're converting to a larger time period
   */
  private isUpscaling(fromScale: TimeScale, toScale: TimeScale): boolean {
    const scaleOrder = { 'Monthly': 1, 'Quarterly': 2, 'Annual': 3 }
    return scaleOrder[toScale] > scaleOrder[fromScale]
  }

  /**
   * Get scaling rule for a specific line item
   */
  private getScalingRule(lineItemName: string, statementType: StatementType): ScalingRule {
    const rule = this.scalingRules.find(rule => 
      rule.lineItemPattern.test(lineItemName.toLowerCase())
    )
    
    if (rule) {
      return rule
    }

    // Default rule based on statement type
    if (statementType === 'balance-sheet') {
      return {
        lineItemPattern: /.*/,
        dataType: 'point_in_time',
        scalingMethod: 'interpolated',
        seasonalityApplied: false
      }
    } else {
      return {
        lineItemPattern: /.*/,
        dataType: 'flow',
        scalingMethod: 'proportional',
        seasonalityApplied: true
      }
    }
  }

  /**
   * Get seasonal factors for a line item
   */
  private getSeasonalFactors(lineItemName: string): number[] {
    const itemKey = lineItemName.toLowerCase()
    
    // Check for specific seasonal patterns
    if (itemKey.includes('revenue') || itemKey.includes('sales')) {
      return this.seasonalFactors.revenue || [1, 1, 1, 1]
    } else if (itemKey.includes('marketing') || itemKey.includes('advertising')) {
      return this.seasonalFactors.marketing || [1.2, 0.8, 0.9, 1.1]
    } else if (itemKey.includes('utilities') || itemKey.includes('energy')) {
      return this.seasonalFactors.utilities || [1.3, 1.1, 0.7, 0.9]
    }
    
    // Default to equal distribution
    return [1, 1, 1, 1]
  }

  /**
   * Maintain financial statement integrity after conversion
   */
  private maintainFinancialIntegrity(data: FinancialData, statementType: StatementType): FinancialData {
    const updatedRows = [...data.rows]

    if (statementType === 'balance-sheet') {
      // Ensure Assets = Liabilities + Equity
      this.validateBalanceSheetEquation(updatedRows)
    } else if (statementType === 'income-statement') {
      // Recalculate all calculated fields
      this.recalculateIncomeStatementFields(updatedRows)
    } else if (statementType === 'cash-flow-statement') {
      // Ensure cash flow reconciliation
      this.validateCashFlowReconciliation(updatedRows)
    }

    return {
      ...data,
      rows: updatedRows
    }
  }

  /**
   * Validate and adjust balance sheet equation
   */
  private validateBalanceSheetEquation(rows: FinancialRow[]): void {
    const totalAssetsRow = rows.find(row => 
      row.name.toLowerCase().includes('total assets')
    )
    const totalLiabilitiesRow = rows.find(row => 
      row.name.toLowerCase().includes('total liabilities')
    )
    const totalEquityRow = rows.find(row => 
      row.name.toLowerCase().includes('stockholders equity') ||
      row.name.toLowerCase().includes('shareholders equity')
    )

    if (totalAssetsRow && totalLiabilitiesRow && totalEquityRow) {
      // Ensure the equation balances for each period
      for (let i = 0; i < totalAssetsRow.values.length; i++) {
        const assets = totalAssetsRow.values[i] || 0
        const liabilities = totalLiabilitiesRow.values[i] || 0
        const equity = totalEquityRow.values[i] || 0
        
        const difference = assets - (liabilities + equity)
        if (Math.abs(difference) > 1) { // Allow for rounding differences
          // Adjust equity to balance the equation
          totalEquityRow.values[i] = assets - liabilities
        }
      }
    }
  }

  /**
   * Recalculate income statement calculated fields
   */
  private recalculateIncomeStatementFields(rows: FinancialRow[]): void {
    rows.forEach(row => {
      if (row.isCalculated && row.formula) {
        row.values = row.values.map((_, colIndex) => 
          this.calculateFormula(row.formula!, colIndex, rows)
        )
      }
    })
  }

  /**
   * Validate cash flow reconciliation
   */
  private validateCashFlowReconciliation(rows: FinancialRow[]): void {
    const beginningCashRow = rows.find(row => 
      row.name.toLowerCase().includes('beginning cash')
    )
    const endingCashRow = rows.find(row => 
      row.name.toLowerCase().includes('ending cash')
    )
    const netCashChangeRow = rows.find(row => 
      row.name.toLowerCase().includes('net change in cash')
    )

    if (beginningCashRow && endingCashRow && netCashChangeRow) {
      for (let i = 0; i < beginningCashRow.values.length; i++) {
        const beginningCash = beginningCashRow.values[i] || 0
        const netChange = netCashChangeRow.values[i] || 0
        endingCashRow.values[i] = beginningCash + netChange
      }
    }
  }

  /**
   * Simple formula calculator for maintaining relationships
   */
  private calculateFormula(formula: string, colIndex: number, rows: FinancialRow[]): number {
    // This is a simplified calculator - in production, you'd want a more robust parser
    if (formula.includes('SUM')) {
      // Extract the fields to sum
      const sumMatch = formula.match(/SUM\((.*)\)/)
      if (sumMatch) {
        const fields = sumMatch[1].split(',').map(f => f.trim())
        return fields.reduce((sum, fieldName) => {
          const row = rows.find(r => r.name.toLowerCase().includes(fieldName.toLowerCase()))
          return sum + (row?.values[colIndex] || 0)
        }, 0)
      }
    }
    
    if (formula.includes('-')) {
      const parts = formula.split('-').map(p => p.trim())
      if (parts.length === 2) {
        const minuendRow = rows.find(r => r.name.toLowerCase().includes(parts[0].toLowerCase()))
        const subtrahendRow = rows.find(r => r.name.toLowerCase().includes(parts[1].toLowerCase()))
        
        if (minuendRow && subtrahendRow) {
          return (minuendRow.values[colIndex] || 0) - (subtrahendRow.values[colIndex] || 0)
        }
      }
    }
    
    return 0
  }

  /**
   * Initialize scaling rules for different line items
   */
  private initializeScalingRules(): void {
    this.scalingRules = [
      // Income Statement - Flow items
      {
        lineItemPattern: /revenue|sales|income(?!.*tax)/i,
        dataType: 'flow',
        scalingMethod: 'proportional',
        seasonalityApplied: true
      },
      {
        lineItemPattern: /cost|expense|depreciation/i,
        dataType: 'flow',
        scalingMethod: 'proportional',
        seasonalityApplied: true
      },
      
      // Balance Sheet - Point-in-time items
      {
        lineItemPattern: /cash|assets|liabilities|equity|inventory|receivable/i,
        dataType: 'point_in_time',
        scalingMethod: 'end_of_period',
        seasonalityApplied: false
      },
      
      // Cash Flow - Flow items
      {
        lineItemPattern: /cash.*flow|operating|investing|financing/i,
        dataType: 'flow',
        scalingMethod: 'proportional',
        seasonalityApplied: false
      }
    ]
  }

  /**
   * Initialize seasonal adjustment factors
   */
  private initializeSeasonalFactors(): void {
    this.seasonalFactors = {
      revenue: [0.9, 0.95, 1.05, 1.1], // Q1, Q2, Q3, Q4 - typical business seasonality
      marketing: [1.2, 0.8, 0.9, 1.1], // Higher marketing in Q1 and Q4
      utilities: [1.3, 1.1, 0.7, 0.9], // Higher in winter months
      retail: [0.8, 0.9, 1.0, 1.3], // Holiday season boost
      technology: [1.0, 1.0, 1.0, 1.0] // Generally less seasonal
    }
  }

  /**
   * Validate time scale conversion accuracy
   */
  validateConversion(
    originalData: FinancialData,
    convertedData: FinancialData,
    fromScale: TimeScale,
    toScale: TimeScale
  ): { isValid: boolean; errors: string[]; warnings: string[] } {
    const errors: string[] = []
    const warnings: string[] = []
    
    // Check that total values are preserved for flow items
    originalData.rows.forEach((originalRow, index) => {
      const convertedRow = convertedData.rows[index]
      if (!convertedRow) {
        errors.push(`Missing row: ${originalRow.name}`)
        return
      }
      
      const rule = this.getScalingRule(originalRow.name, 'income-statement')
      if (rule.dataType === 'flow') {
        const originalTotal = originalRow.values.reduce((sum, val) => sum + (val || 0), 0)
        const convertedTotal = convertedRow.values.reduce((sum, val) => sum + (val || 0), 0)
        
        // Allow for small rounding differences
        const tolerance = Math.max(Math.abs(originalTotal) * 0.01, 100) // 1% or $100
        const difference = Math.abs(originalTotal - convertedTotal)
        
        if (difference > tolerance) {
          errors.push(`Total mismatch for ${originalRow.name}: ${originalTotal} vs ${convertedTotal} (diff: ${difference})`)
        } else if (difference > tolerance * 0.5) {
          warnings.push(`Minor total difference for ${originalRow.name}: ${difference}`)
        }
      }
    })
    
    // Check column count consistency
    const expectedColumnRatio = this.getExpectedColumnRatio(fromScale, toScale)
    const actualRatio = convertedData.columns.length / originalData.columns.length
    
    if (Math.abs(actualRatio - expectedColumnRatio) > 0.1) {
      warnings.push(`Column count ratio unexpected: expected ${expectedColumnRatio}, got ${actualRatio}`)
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      warnings
    }
  }

  /**
   * Get expected column ratio for validation
   */
  private getExpectedColumnRatio(fromScale: TimeScale, toScale: TimeScale): number {
    const conversion = this.getConversionParameters(fromScale, toScale)
    
    if (this.isUpscaling(fromScale, toScale)) {
      return 1 / conversion.conversionFactor
    } else {
      return conversion.conversionFactor
    }
  }
}

// Export singleton instance
export const timeScaleEngine = new TimeScaleEngine()