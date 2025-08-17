// Enhanced data validation and quality checks service

import { DataEntry, LineItem, TimePeriod, FinancialModel } from '@/types/financial'
import { errorHandler, ErrorType, ErrorSeverity, ValidationResult, FinancialError } from './errorHandling'

export interface NumericRangeRule {
  min?: number
  max?: number
  allowNegative: boolean
  allowZero: boolean
  precision?: number
}

export interface DataTypeRule {
  type: 'currency' | 'percentage' | 'number' | 'integer'
  format?: string
  scale?: number
}

export interface OutlierDetectionConfig {
  method: 'zscore' | 'iqr' | 'modified_zscore'
  threshold: number
  minDataPoints: number
}

export interface ValidationConfig {
  numericRanges: Record<string, NumericRangeRule>
  dataTypes: Record<string, DataTypeRule>
  outlierDetection: OutlierDetectionConfig
  requiredFields: string[]
  crossPeriodValidation: boolean
  businessRuleValidation: boolean
}

export interface DataQualityReport {
  overallScore: number
  completeness: number
  accuracy: number
  consistency: number
  validity: number
  issues: DataQualityIssue[]
  recommendations: string[]
}

export interface DataQualityIssue {
  id: string
  type: 'missing' | 'outlier' | 'inconsistent' | 'invalid' | 'suspicious'
  severity: 'low' | 'medium' | 'high' | 'critical'
  lineItemId: string
  periodId?: string
  description: string
  suggestedFix?: string
  confidence: number
}

export class DataValidationService {
  private static instance: DataValidationService
  private config: ValidationConfig

  constructor(config?: Partial<ValidationConfig>) {
    this.config = {
      numericRanges: {},
      dataTypes: {},
      outlierDetection: {
        method: 'zscore',
        threshold: 3,
        minDataPoints: 3
      },
      requiredFields: [],
      crossPeriodValidation: true,
      businessRuleValidation: true,
      ...config
    }
  }

  static getInstance(config?: Partial<ValidationConfig>): DataValidationService {
    if (!DataValidationService.instance) {
      DataValidationService.instance = new DataValidationService(config)
    }
    return DataValidationService.instance
  }

  // Main validation method for data entries
  validateDataEntry(
    entry: DataEntry,
    lineItem: LineItem,
    allEntries: DataEntry[] = [],
    periods: TimePeriod[] = []
  ): ValidationResult {
    const errors: FinancialError[] = []
    const warnings: FinancialError[] = []
    const suggestions: any[] = []

    // 1. Numeric range validation
    const rangeValidation = this.validateNumericRange(entry, lineItem)
    errors.push(...rangeValidation.errors)
    warnings.push(...rangeValidation.warnings)

    // 2. Data type consistency checks
    const typeValidation = this.validateDataType(entry, lineItem)
    errors.push(...typeValidation.errors)
    warnings.push(...typeValidation.warnings)

    // 3. Required field validation
    const requiredValidation = this.validateRequiredField(entry, lineItem)
    errors.push(...requiredValidation.errors)

    // 4. Cross-period consistency validation
    if (this.config.crossPeriodValidation) {
      const consistencyValidation = this.validateCrossPeriodConsistency(
        entry, lineItem, allEntries, periods
      )
      warnings.push(...consistencyValidation.warnings)
    }

    // 5. Outlier detection
    const outlierValidation = this.detectOutliers(entry, lineItem, allEntries)
    warnings.push(...outlierValidation.warnings)

    // 6. Business rule validation
    if (this.config.businessRuleValidation) {
      const businessValidation = this.validateBusinessRules(entry, lineItem, allEntries)
      errors.push(...businessValidation.errors)
      warnings.push(...businessValidation.warnings)
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions,
      dataQualityScore: this.calculateDataQualityScore(errors, warnings)
    }
  }

  // Validate numeric ranges for data entries
  validateNumericRange(entry: DataEntry, lineItem: LineItem): ValidationResult {
    const errors: FinancialError[] = []
    const warnings: FinancialError[] = []

    if (entry.value === null || entry.value === undefined) {
      return { isValid: true, errors, warnings, suggestions: [], dataQualityScore: 100 }
    }

    const value = entry.value
    const rangeRule = this.getNumericRangeRule(lineItem)

    // Check if value is a valid number
    if (typeof value !== 'number' || !isFinite(value)) {
      errors.push(errorHandler.createError(
        ErrorType.INVALID_DATA_TYPE,
        `Invalid numeric value: ${value}`,
        {
          lineItemId: entry.lineItemId,
          periodId: entry.periodId,
          value,
          lineItemName: lineItem.name
        }
      ))
      return { isValid: false, errors, warnings, suggestions: [], dataQualityScore: 0 }
    }

    // Check minimum value
    if (rangeRule.min !== undefined && value < rangeRule.min) {
      errors.push(errorHandler.createError(
        ErrorType.OUT_OF_RANGE,
        `Value ${value} is below minimum allowed value ${rangeRule.min}`,
        {
          lineItemId: entry.lineItemId,
          periodId: entry.periodId,
          value,
          minValue: rangeRule.min,
          lineItemName: lineItem.name
        }
      ))
    }

    // Check maximum value
    if (rangeRule.max !== undefined && value > rangeRule.max) {
      errors.push(errorHandler.createError(
        ErrorType.OUT_OF_RANGE,
        `Value ${value} exceeds maximum allowed value ${rangeRule.max}`,
        {
          lineItemId: entry.lineItemId,
          periodId: entry.periodId,
          value,
          maxValue: rangeRule.max,
          lineItemName: lineItem.name
        }
      ))
    }

    // Check negative values
    if (!rangeRule.allowNegative && value < 0) {
      const severity = this.shouldAllowNegative(lineItem) ? ErrorSeverity.WARNING : ErrorSeverity.ERROR
      errors.push(errorHandler.createError(
        ErrorType.INVALID_DATA_TYPE,
        `Negative value not allowed for ${lineItem.name}`,
        {
          lineItemId: entry.lineItemId,
          periodId: entry.periodId,
          value,
          lineItemName: lineItem.name
        },
        severity
      ))
    }

    // Check zero values
    if (!rangeRule.allowZero && value === 0) {
      warnings.push(errorHandler.createError(
        ErrorType.SUSPICIOUS_VALUE,
        `Zero value detected for ${lineItem.name}`,
        {
          lineItemId: entry.lineItemId,
          periodId: entry.periodId,
          value,
          lineItemName: lineItem.name
        },
        ErrorSeverity.WARNING
      ))
    }

    // Check precision
    if (rangeRule.precision !== undefined) {
      const decimalPlaces = this.getDecimalPlaces(value)
      if (decimalPlaces > rangeRule.precision) {
        warnings.push(errorHandler.createError(
          ErrorType.INVALID_FORMAT,
          `Value has ${decimalPlaces} decimal places, expected ${rangeRule.precision}`,
          {
            lineItemId: entry.lineItemId,
            periodId: entry.periodId,
            value,
            actualPrecision: decimalPlaces,
            expectedPrecision: rangeRule.precision,
            lineItemName: lineItem.name
          },
          ErrorSeverity.WARNING
        ))
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions: [],
      dataQualityScore: this.calculateDataQualityScore(errors, warnings)
    }
  }

  // Validate data type consistency across time periods
  validateDataType(entry: DataEntry, lineItem: LineItem): ValidationResult {
    const errors: FinancialError[] = []
    const warnings: FinancialError[] = []

    if (entry.value === null || entry.value === undefined) {
      return { isValid: true, errors, warnings, suggestions: [], dataQualityScore: 100 }
    }

    const dataTypeRule = this.getDataTypeRule(lineItem)
    const value = entry.value

    switch (dataTypeRule.type) {
      case 'currency':
        if (typeof value !== 'number') {
          errors.push(errorHandler.createError(
            ErrorType.INVALID_DATA_TYPE,
            `Currency value must be numeric, got ${typeof value}`,
            {
              lineItemId: entry.lineItemId,
              periodId: entry.periodId,
              value,
              expectedType: 'number',
              actualType: typeof value,
              lineItemName: lineItem.name
            }
          ))
        }
        break

      case 'percentage':
        if (typeof value !== 'number') {
          errors.push(errorHandler.createError(
            ErrorType.INVALID_DATA_TYPE,
            `Percentage value must be numeric, got ${typeof value}`,
            {
              lineItemId: entry.lineItemId,
              periodId: entry.periodId,
              value,
              expectedType: 'number',
              actualType: typeof value,
              lineItemName: lineItem.name
            }
          ))
        } else if (Math.abs(value) > 1000) {
          warnings.push(errorHandler.createError(
            ErrorType.SUSPICIOUS_VALUE,
            `Percentage value seems unusually large: ${value}%`,
            {
              lineItemId: entry.lineItemId,
              periodId: entry.periodId,
              value,
              lineItemName: lineItem.name
            },
            ErrorSeverity.WARNING
          ))
        }
        break

      case 'integer':
        if (typeof value !== 'number' || !Number.isInteger(value)) {
          errors.push(errorHandler.createError(
            ErrorType.INVALID_DATA_TYPE,
            `Integer value expected, got ${value}`,
            {
              lineItemId: entry.lineItemId,
              periodId: entry.periodId,
              value,
              expectedType: 'integer',
              lineItemName: lineItem.name
            }
          ))
        }
        break

      case 'number':
      default:
        if (typeof value !== 'number') {
          errors.push(errorHandler.createError(
            ErrorType.INVALID_DATA_TYPE,
            `Numeric value expected, got ${typeof value}`,
            {
              lineItemId: entry.lineItemId,
              periodId: entry.periodId,
              value,
              expectedType: 'number',
              actualType: typeof value,
              lineItemName: lineItem.name
            }
          ))
        }
        break
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions: [],
      dataQualityScore: this.calculateDataQualityScore(errors, warnings)
    }
  }

  // Validate required vs optional fields
  validateRequiredField(entry: DataEntry, lineItem: LineItem): ValidationResult {
    const errors: FinancialError[] = []

    if (lineItem.isRequired && (entry.value === null || entry.value === undefined)) {
      errors.push(errorHandler.createError(
        ErrorType.REQUIRED_FIELD_MISSING,
        `Required field is missing: ${lineItem.name}`,
        {
          lineItemId: entry.lineItemId,
          periodId: entry.periodId,
          lineItemName: lineItem.name,
          isRequired: lineItem.isRequired
        }
      ))
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings: [],
      suggestions: [],
      dataQualityScore: errors.length === 0 ? 100 : 0
    }
  }

  // Detect missing data and flag system
  detectMissingData(model: FinancialModel): DataQualityIssue[] {
    const issues: DataQualityIssue[] = []
    const requiredLineItems = model.lineItems.filter(li => li.isRequired)
    const periods = model.config.periods

    requiredLineItems.forEach(lineItem => {
      periods.forEach(period => {
        const hasData = model.data.some(entry => 
          entry.lineItemId === lineItem.id && 
          entry.periodId === period.id &&
          entry.value !== null &&
          entry.value !== undefined
        )

        if (!hasData) {
          issues.push({
            id: `missing_${lineItem.id}_${period.id}`,
            type: 'missing',
            severity: 'high',
            lineItemId: lineItem.id,
            periodId: period.id,
            description: `Missing required data for ${lineItem.name} in ${period.label}`,
            suggestedFix: 'Enter a value for this required field',
            confidence: 1.0
          })
        }
      })
    })

    return issues
  }

  // Outlier detection for unusual values
  detectOutliers(
    entry: DataEntry,
    lineItem: LineItem,
    allEntries: DataEntry[]
  ): ValidationResult {
    const warnings: FinancialError[] = []

    if (entry.value === null || entry.value === undefined) {
      return { isValid: true, errors: [], warnings, suggestions: [], dataQualityScore: 100 }
    }

    // Get historical data for the same line item
    const historicalValues = allEntries
      .filter(e => e.lineItemId === entry.lineItemId && e.id !== entry.id)
      .map(e => e.value)
      .filter(v => v !== null && v !== undefined) as number[]

    if (historicalValues.length < this.config.outlierDetection.minDataPoints) {
      return { isValid: true, errors: [], warnings, suggestions: [], dataQualityScore: 100 }
    }

    const isOutlier = this.isOutlier(entry.value, historicalValues)

    if (isOutlier) {
      warnings.push(errorHandler.createError(
        ErrorType.SUSPICIOUS_VALUE,
        `Potential outlier detected: ${entry.value} is significantly different from historical values`,
        {
          lineItemId: entry.lineItemId,
          periodId: entry.periodId,
          value: entry.value,
          historicalValues,
          lineItemName: lineItem.name,
          outlierMethod: this.config.outlierDetection.method,
          threshold: this.config.outlierDetection.threshold
        },
        ErrorSeverity.WARNING
      ))
    }

    return {
      isValid: true,
      errors: [],
      warnings,
      suggestions: [],
      dataQualityScore: warnings.length === 0 ? 100 : 80
    }
  }

  // Cross-period consistency validation
  validateCrossPeriodConsistency(
    entry: DataEntry,
    lineItem: LineItem,
    allEntries: DataEntry[],
    periods: TimePeriod[]
  ): ValidationResult {
    const warnings: FinancialError[] = []

    if (entry.value === null || entry.value === undefined) {
      return { isValid: true, errors: [], warnings, suggestions: [], dataQualityScore: 100 }
    }

    // Get entries for the same line item across periods
    const lineItemEntries = allEntries
      .filter(e => e.lineItemId === entry.lineItemId)
      .sort((a, b) => {
        const periodA = periods.find(p => p.id === a.periodId)
        const periodB = periods.find(p => p.id === b.periodId)
        return (periodA?.sortOrder || 0) - (periodB?.sortOrder || 0)
      })

    // Check for dramatic changes between consecutive periods
    const currentIndex = lineItemEntries.findIndex(e => e.id === entry.id)
    if (currentIndex > 0) {
      const previousEntry = lineItemEntries[currentIndex - 1]
      if (previousEntry.value !== null && previousEntry.value !== undefined) {
        const changePercent = Math.abs((entry.value - previousEntry.value) / previousEntry.value) * 100

        // Flag changes greater than 100% as potentially inconsistent
        if (changePercent > 100) {
          warnings.push(errorHandler.createError(
            ErrorType.INCONSISTENT_DATA,
            `Large period-over-period change detected: ${changePercent.toFixed(1)}%`,
            {
              lineItemId: entry.lineItemId,
              periodId: entry.periodId,
              value: entry.value,
              previousValue: previousEntry.value,
              changePercent,
              lineItemName: lineItem.name
            },
            ErrorSeverity.WARNING
          ))
        }
      }
    }

    return {
      isValid: true,
      errors: [],
      warnings,
      suggestions: [],
      dataQualityScore: warnings.length === 0 ? 100 : 85
    }
  }

  // Business rule validation
  validateBusinessRules(
    entry: DataEntry,
    lineItem: LineItem,
    _allEntries: DataEntry[]
  ): ValidationResult {
    const errors: FinancialError[] = []
    const warnings: FinancialError[] = []

    if (entry.value === null || entry.value === undefined) {
      return { isValid: true, errors, warnings, suggestions: [], dataQualityScore: 100 }
    }

    const lowerName = lineItem.name.toLowerCase()
    const value = entry.value

    // Revenue/Sales should generally be positive
    if (lowerName.includes('revenue') || lowerName.includes('sales') || lowerName.includes('income')) {
      if (value < 0) {
        warnings.push(errorHandler.createError(
          ErrorType.INCONSISTENT_DATA,
          `Revenue/Sales is negative: ${value}. This may indicate a return or adjustment.`,
          {
            lineItemId: entry.lineItemId,
            periodId: entry.periodId,
            value,
            lineItemName: lineItem.name
          },
          ErrorSeverity.WARNING
        ))
      }
    }

    // Expenses should generally be positive (representing outflows)
    if (lowerName.includes('expense') || lowerName.includes('cost')) {
      if (value < 0) {
        warnings.push(errorHandler.createError(
          ErrorType.INCONSISTENT_DATA,
          `Expense/Cost is negative: ${value}. This may indicate a credit or reversal.`,
          {
            lineItemId: entry.lineItemId,
            periodId: entry.periodId,
            value,
            lineItemName: lineItem.name
          },
          ErrorSeverity.WARNING
        ))
      }
    }

    // Percentages should be reasonable
    if (lowerName.includes('percent') || lowerName.includes('rate') || lowerName.includes('%')) {
      if (Math.abs(value) > 1000) {
        errors.push(errorHandler.createError(
          ErrorType.OUT_OF_RANGE,
          `Percentage value is extremely large: ${value}%`,
          {
            lineItemId: entry.lineItemId,
            periodId: entry.periodId,
            value,
            lineItemName: lineItem.name
          }
        ))
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions: [],
      dataQualityScore: this.calculateDataQualityScore(errors, warnings)
    }
  }

  // Generate comprehensive data quality report
  generateDataQualityReport(model: FinancialModel): DataQualityReport {
    const issues: DataQualityIssue[] = []
    const recommendations: string[] = []

    // Check for missing data
    const missingDataIssues = this.detectMissingData(model)
    issues.push(...missingDataIssues)

    // Validate all data entries
    model.data.forEach(entry => {
      const lineItem = model.lineItems.find(li => li.id === entry.lineItemId)
      if (lineItem) {
        const validation = this.validateDataEntry(entry, lineItem, model.data, model.config.periods)
        
        // Convert validation errors to quality issues
        validation.errors.forEach(error => {
          issues.push({
            id: error.id,
            type: this.mapErrorTypeToIssueType(error.type),
            severity: this.mapErrorSeverityToIssueSeverity(error.severity),
            lineItemId: entry.lineItemId,
            periodId: entry.periodId,
            description: error.userFriendlyMessage,
            confidence: 0.9
          })
        })

        validation.warnings.forEach(warning => {
          issues.push({
            id: warning.id,
            type: this.mapErrorTypeToIssueType(warning.type),
            severity: this.mapErrorSeverityToIssueSeverity(warning.severity),
            lineItemId: entry.lineItemId,
            periodId: entry.periodId,
            description: warning.userFriendlyMessage,
            confidence: 0.7
          })
        })
      }
    })

    // Calculate quality metrics
    const totalDataPoints = model.lineItems.length * model.config.periods.length
    const actualDataPoints = model.data.filter(e => e.value !== null && e.value !== undefined).length
    const completeness = totalDataPoints > 0 ? (actualDataPoints / totalDataPoints) * 100 : 0

    const criticalIssues = issues.filter(i => i.severity === 'critical').length
    const highIssues = issues.filter(i => i.severity === 'high').length
    const mediumIssues = issues.filter(i => i.severity === 'medium').length

    const accuracy = Math.max(0, 100 - (criticalIssues * 25 + highIssues * 15 + mediumIssues * 5))
    const consistency = this.calculateConsistencyScore(model)
    const validity = this.calculateValidityScore(model)

    const overallScore = (completeness + accuracy + consistency + validity) / 4

    // Generate recommendations
    if (completeness < 80) {
      recommendations.push('Complete missing data entries to improve model reliability')
    }
    if (criticalIssues > 0) {
      recommendations.push('Address critical data validation errors before proceeding')
    }
    if (highIssues > 5) {
      recommendations.push('Review and correct high-priority data quality issues')
    }
    if (consistency < 70) {
      recommendations.push('Review data for consistency across time periods')
    }

    return {
      overallScore,
      completeness,
      accuracy,
      consistency,
      validity,
      issues,
      recommendations
    }
  }

  // Helper methods
  private getNumericRangeRule(lineItem: LineItem): NumericRangeRule {
    const rule = this.config.numericRanges[lineItem.id] || this.config.numericRanges[lineItem.name]
    
    if (rule) return rule

    // Default rules based on line item characteristics
    const lowerName = lineItem.name.toLowerCase()
    
    if (lowerName.includes('percent') || lowerName.includes('rate') || lowerName.includes('%')) {
      return { allowNegative: true, allowZero: true, min: -1000, max: 1000, precision: 2 }
    }
    
    if (lowerName.includes('revenue') || lowerName.includes('sales')) {
      return { allowNegative: false, allowZero: true, min: 0, precision: 2 }
    }
    
    return { allowNegative: true, allowZero: true, precision: 2 }
  }

  private getDataTypeRule(lineItem: LineItem): DataTypeRule {
    const rule = this.config.dataTypes[lineItem.id] || this.config.dataTypes[lineItem.name]
    
    if (rule) return rule

    // Default to the line item's specified data type
    return { type: lineItem.dataType as any }
  }

  private shouldAllowNegative(lineItem: LineItem): boolean {
    const lowerName = lineItem.name.toLowerCase()
    return lowerName.includes('expense') || 
           lowerName.includes('cost') || 
           lowerName.includes('loss') ||
           lowerName.includes('adjustment')
  }

  private getDecimalPlaces(value: number): number {
    const str = value.toString()
    const decimalIndex = str.indexOf('.')
    return decimalIndex === -1 ? 0 : str.length - decimalIndex - 1
  }

  private isOutlier(value: number, historicalValues: number[]): boolean {
    if (historicalValues.length < this.config.outlierDetection.minDataPoints) {
      return false
    }

    switch (this.config.outlierDetection.method) {
      case 'zscore':
        return this.isOutlierZScore(value, historicalValues)
      case 'iqr':
        return this.isOutlierIQR(value, historicalValues)
      case 'modified_zscore':
        return this.isOutlierModifiedZScore(value, historicalValues)
      default:
        return this.isOutlierZScore(value, historicalValues)
    }
  }

  private isOutlierZScore(value: number, data: number[]): boolean {
    const mean = data.reduce((a, b) => a + b, 0) / data.length
    const variance = data.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / data.length
    const stdDev = Math.sqrt(variance)
    
    if (stdDev === 0) return false
    
    const zScore = Math.abs((value - mean) / stdDev)
    return zScore > this.config.outlierDetection.threshold
  }

  private isOutlierIQR(value: number, data: number[]): boolean {
    const sorted = [...data].sort((a, b) => a - b)
    const q1Index = Math.floor(sorted.length * 0.25)
    const q3Index = Math.floor(sorted.length * 0.75)
    const q1 = sorted[q1Index]
    const q3 = sorted[q3Index]
    const iqr = q3 - q1
    
    const lowerBound = q1 - 1.5 * iqr
    const upperBound = q3 + 1.5 * iqr
    
    return value < lowerBound || value > upperBound
  }

  private isOutlierModifiedZScore(value: number, data: number[]): boolean {
    const median = this.calculateMedian(data)
    const deviations = data.map(x => Math.abs(x - median))
    const mad = this.calculateMedian(deviations)
    
    if (mad === 0) return false
    
    const modifiedZScore = 0.6745 * (value - median) / mad
    return Math.abs(modifiedZScore) > this.config.outlierDetection.threshold
  }

  private calculateMedian(data: number[]): number {
    const sorted = [...data].sort((a, b) => a - b)
    const mid = Math.floor(sorted.length / 2)
    return sorted.length % 2 === 0 
      ? (sorted[mid - 1] + sorted[mid]) / 2 
      : sorted[mid]
  }

  private calculateDataQualityScore(errors: FinancialError[], warnings: FinancialError[]): number {
    const errorWeight = 25
    const warningWeight = 10
    const maxScore = 100
    
    const penalty = errors.length * errorWeight + warnings.length * warningWeight
    return Math.max(0, maxScore - penalty)
  }

  private calculateConsistencyScore(model: FinancialModel): number {
    // Implementation for consistency scoring
    let score = 100
    const _periods = model.config.periods
    
    model.lineItems.forEach(lineItem => {
      const entries = model.data.filter(e => e.lineItemId === lineItem.id)
      if (entries.length > 1) {
        const values = entries.map(e => e.value).filter(v => v !== null && v !== undefined) as number[]
        if (values.length > 1) {
          const cv = this.calculateCoefficientOfVariation(values)
          if (cv > 2) score -= 5 // High variability penalty
        }
      }
    })
    
    return Math.max(0, score)
  }

  private calculateValidityScore(model: FinancialModel): number {
    let validEntries = 0
    let totalEntries = 0
    
    model.data.forEach(entry => {
      totalEntries++
      const lineItem = model.lineItems.find(li => li.id === entry.lineItemId)
      if (lineItem) {
        const validation = this.validateDataEntry(entry, lineItem)
        if (validation.isValid) validEntries++
      }
    })
    
    return totalEntries > 0 ? (validEntries / totalEntries) * 100 : 100
  }

  private calculateCoefficientOfVariation(values: number[]): number {
    const mean = values.reduce((a, b) => a + b, 0) / values.length
    const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length
    const stdDev = Math.sqrt(variance)
    return mean !== 0 ? stdDev / Math.abs(mean) : 0
  }

  private mapErrorTypeToIssueType(errorType: ErrorType): DataQualityIssue['type'] {
    switch (errorType) {
      case ErrorType.MISSING_DATA:
      case ErrorType.REQUIRED_FIELD_MISSING:
        return 'missing'
      case ErrorType.SUSPICIOUS_VALUE:
        return 'outlier'
      case ErrorType.INCONSISTENT_DATA:
        return 'inconsistent'
      case ErrorType.INVALID_DATA_TYPE:
      case ErrorType.OUT_OF_RANGE:
      case ErrorType.INVALID_FORMAT:
        return 'invalid'
      default:
        return 'suspicious'
    }
  }

  private mapErrorSeverityToIssueSeverity(errorSeverity: ErrorSeverity): DataQualityIssue['severity'] {
    switch (errorSeverity) {
      case ErrorSeverity.CRITICAL:
        return 'critical'
      case ErrorSeverity.ERROR:
        return 'high'
      case ErrorSeverity.WARNING:
        return 'medium'
      case ErrorSeverity.INFO:
        return 'low'
      default:
        return 'medium'
    }
  }

  // Configuration methods
  setNumericRangeRule(lineItemId: string, rule: NumericRangeRule): void {
    this.config.numericRanges[lineItemId] = rule
  }

  setDataTypeRule(lineItemId: string, rule: DataTypeRule): void {
    this.config.dataTypes[lineItemId] = rule
  }

  updateOutlierDetectionConfig(config: Partial<OutlierDetectionConfig>): void {
    this.config.outlierDetection = { ...this.config.outlierDetection, ...config }
  }

  addRequiredField(lineItemId: string): void {
    if (!this.config.requiredFields.includes(lineItemId)) {
      this.config.requiredFields.push(lineItemId)
    }
  }

  removeRequiredField(lineItemId: string): void {
    this.config.requiredFields = this.config.requiredFields.filter(id => id !== lineItemId)
  }
}

// Export singleton instance
export const dataValidationService = DataValidationService.getInstance()