// Comprehensive error handling and validation system

export enum ErrorType {
  // Formula and calculation errors
  DIVISION_BY_ZERO = 'DIVISION_BY_ZERO',
  INVALID_FORMULA = 'INVALID_FORMULA',
  CIRCULAR_DEPENDENCY = 'CIRCULAR_DEPENDENCY',
  MISSING_DEPENDENCY = 'MISSING_DEPENDENCY',
  INVALID_OPERATION = 'INVALID_OPERATION',
  
  // Data validation errors
  INVALID_DATA_TYPE = 'INVALID_DATA_TYPE',
  OUT_OF_RANGE = 'OUT_OF_RANGE',
  REQUIRED_FIELD_MISSING = 'REQUIRED_FIELD_MISSING',
  INVALID_FORMAT = 'INVALID_FORMAT',
  
  // Data quality issues
  SUSPICIOUS_VALUE = 'SUSPICIOUS_VALUE',
  INCONSISTENT_DATA = 'INCONSISTENT_DATA',
  MISSING_DATA = 'MISSING_DATA',
  DUPLICATE_ENTRY = 'DUPLICATE_ENTRY',
  
  // System errors
  DATABASE_ERROR = 'DATABASE_ERROR',
  AI_SERVICE_ERROR = 'AI_SERVICE_ERROR',
  NETWORK_ERROR = 'NETWORK_ERROR',
  PERMISSION_ERROR = 'PERMISSION_ERROR',
  
  // Model integrity errors
  CORRUPTED_MODEL = 'CORRUPTED_MODEL',
  VERSION_MISMATCH = 'VERSION_MISMATCH',
  SCHEMA_VALIDATION_ERROR = 'SCHEMA_VALIDATION_ERROR'
}

export enum ErrorSeverity {
  INFO = 'info',
  WARNING = 'warning',
  ERROR = 'error',
  CRITICAL = 'critical'
}

export interface FinancialError {
  id: string
  type: ErrorType
  severity: ErrorSeverity
  message: string
  userFriendlyMessage: string
  context: Record<string, any>
  timestamp: Date
  lineItemId?: string
  periodId?: string
  formula?: string
  value?: any
  suggestions: RecoverySuggestion[]
  isRecoverable: boolean
  stackTrace?: string
}

export interface RecoverySuggestion {
  id: string
  title: string
  description: string
  action: 'auto_fix' | 'user_input' | 'manual_review' | 'ignore'
  confidence: number
  parameters?: Record<string, any>
}

export interface ValidationResult {
  isValid: boolean
  errors: FinancialError[]
  warnings: FinancialError[]
  suggestions: RecoverySuggestion[]
  dataQualityScore: number
}

export class ErrorHandler {
  private static instance: ErrorHandler
  private errorLog: FinancialError[] = []
  private maxLogSize = 1000

  static getInstance(): ErrorHandler {
    if (!ErrorHandler.instance) {
      ErrorHandler.instance = new ErrorHandler()
    }
    return ErrorHandler.instance
  }

  // Create a new error with context
  createError(
    type: ErrorType,
    message: string,
    context: Record<string, any> = {},
    severity: ErrorSeverity = ErrorSeverity.ERROR
  ): FinancialError {
    const error: FinancialError = {
      id: this.generateErrorId(),
      type,
      severity,
      message,
      userFriendlyMessage: this.getUserFriendlyMessage(type, message, context),
      context,
      timestamp: new Date(),
      suggestions: this.generateRecoverySuggestions(type, context),
      isRecoverable: this.isRecoverable(type),
      stackTrace: new Error().stack
    }

    // Add specific context fields
    if (context.lineItemId) error.lineItemId = context.lineItemId
    if (context.periodId) error.periodId = context.periodId
    if (context.formula) error.formula = context.formula
    if (context.value !== undefined) error.value = context.value

    this.logError(error)
    return error
  }

  // Handle division by zero gracefully
  handleDivisionByZero(
    numerator: number,
    denominator: number,
    context: Record<string, any> = {}
  ): { value: number; error?: FinancialError } {
    if (denominator === 0) {
      const error = this.createError(
        ErrorType.DIVISION_BY_ZERO,
        `Division by zero: ${numerator} / ${denominator}`,
        { numerator, denominator, ...context },
        ErrorSeverity.WARNING
      )
      
      // Return a safe default value
      return { value: numerator > 0 ? Infinity : numerator < 0 ? -Infinity : NaN, error }
    }
    
    return { value: numerator / denominator }
  }

  // Validate numeric operations
  validateNumericOperation(
    operation: string,
    operands: number[],
    context: Record<string, any> = {}
  ): ValidationResult {
    const errors: FinancialError[] = []
    const warnings: FinancialError[] = []
    const suggestions: RecoverySuggestion[] = []

    // Check for invalid numbers
    operands.forEach((operand, index) => {
      if (!isFinite(operand)) {
        errors.push(this.createError(
          ErrorType.INVALID_OPERATION,
          `Invalid operand at position ${index}: ${operand}`,
          { operation, operands, operandIndex: index, ...context }
        ))
      }
    })

    // Check for extremely large numbers that might cause overflow
    operands.forEach((operand, index) => {
      if (Math.abs(operand) > Number.MAX_SAFE_INTEGER) {
        warnings.push(this.createError(
          ErrorType.OUT_OF_RANGE,
          `Operand at position ${index} exceeds safe integer range: ${operand}`,
          { operation, operands, operandIndex: index, ...context },
          ErrorSeverity.WARNING
        ))
      }
    })

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions,
      dataQualityScore: this.calculateDataQualityScore(errors, warnings)
    }
  }

  // Detect data quality issues
  detectDataQualityIssues(
    value: number,
    lineItemName: string,
    periodId: string,
    historicalData: number[] = [],
    context: Record<string, any> = {}
  ): FinancialError[] {
    const issues: FinancialError[] = []

    // Check for suspicious values
    if (this.isSuspiciousValue(value, historicalData)) {
      issues.push(this.createError(
        ErrorType.SUSPICIOUS_VALUE,
        `Suspicious value detected: ${value} is significantly different from historical data`,
        { value, lineItemName, periodId, historicalData, ...context },
        ErrorSeverity.WARNING
      ))
    }

    // Check for impossible values (e.g., negative revenue)
    if (this.isImpossibleValue(value, lineItemName)) {
      issues.push(this.createError(
        ErrorType.INCONSISTENT_DATA,
        `Impossible value for ${lineItemName}: ${value}`,
        { value, lineItemName, periodId, ...context }
      ))
    }

    // Check for extreme values
    if (this.isExtremeValue(value)) {
      issues.push(this.createError(
        ErrorType.OUT_OF_RANGE,
        `Extreme value detected: ${value}`,
        { value, lineItemName, periodId, ...context },
        ErrorSeverity.WARNING
      ))
    }

    return issues
  }

  // Generate user-friendly error messages
  private getUserFriendlyMessage(type: ErrorType, message: string, context: Record<string, any>): string {
    const templates: Record<ErrorType, (ctx: Record<string, any>) => string> = {
      [ErrorType.DIVISION_BY_ZERO]: (ctx) => 
        `Cannot divide by zero. The denominator in your formula is zero, which makes the calculation impossible. Please check your data or formula.`,
      
      [ErrorType.INVALID_FORMULA]: (ctx) => 
        `The formula "${ctx.formula || 'unknown'}" contains syntax errors. Please check for typos, missing operators, or incorrect function names.`,
      
      [ErrorType.CIRCULAR_DEPENDENCY]: (ctx) => 
        `Circular dependency detected. The formula references itself directly or indirectly, creating an infinite loop.`,
      
      [ErrorType.MISSING_DEPENDENCY]: (ctx) => 
        `Missing data for "${ctx.dependency || 'unknown'}". This value is required to complete the calculation.`,
      
      [ErrorType.INVALID_DATA_TYPE]: (ctx) => 
        `Expected a number but received "${ctx.value}". Please enter a valid numeric value.`,
      
      [ErrorType.OUT_OF_RANGE]: (ctx) => 
        `The value ${ctx.value} is outside the expected range. Please verify this is correct.`,
      
      [ErrorType.SUSPICIOUS_VALUE]: (ctx) => 
        `The value ${ctx.value} seems unusual compared to historical data. Please double-check this entry.`,
      
      [ErrorType.MISSING_DATA]: (ctx) => 
        `Required data is missing for ${ctx.lineItemName || 'this field'}. Please provide a value to continue.`,
      
      [ErrorType.DATABASE_ERROR]: (ctx) => 
        `Unable to save your changes due to a database error. Please try again or contact support.`,
      
      [ErrorType.AI_SERVICE_ERROR]: (ctx) => 
        `AI analysis is temporarily unavailable. Basic calculations will continue to work normally.`,
      
      [ErrorType.CORRUPTED_MODEL]: (ctx) => 
        `This financial model appears to be corrupted. We'll try to recover what we can, but some data may be lost.`
    }

    const template = templates[type]
    return template ? template(context) : message
  }

  // Generate recovery suggestions
  private generateRecoverySuggestions(type: ErrorType, context: Record<string, any>): RecoverySuggestion[] {
    const suggestions: RecoverySuggestion[] = []

    switch (type) {
      case ErrorType.DIVISION_BY_ZERO:
        suggestions.push({
          id: 'replace-with-safe-value',
          title: 'Use Safe Default',
          description: 'Replace the result with a safe default value (0 or N/A)',
          action: 'auto_fix',
          confidence: 0.8,
          parameters: { defaultValue: 0 }
        })
        suggestions.push({
          id: 'check-denominator',
          title: 'Check Denominator',
          description: 'Review the denominator value to ensure it should not be zero',
          action: 'manual_review',
          confidence: 0.9
        })
        break

      case ErrorType.MISSING_DEPENDENCY:
        suggestions.push({
          id: 'provide-missing-data',
          title: 'Enter Missing Data',
          description: `Please provide a value for "${context.dependency}"`,
          action: 'user_input',
          confidence: 1.0,
          parameters: { field: context.dependency }
        })
        suggestions.push({
          id: 'use-default-value',
          title: 'Use Default Value',
          description: 'Use a reasonable default value based on similar line items',
          action: 'auto_fix',
          confidence: 0.6
        })
        break

      case ErrorType.SUSPICIOUS_VALUE:
        suggestions.push({
          id: 'verify-value',
          title: 'Verify Value',
          description: 'Double-check this value against your source documents',
          action: 'manual_review',
          confidence: 0.9
        })
        suggestions.push({
          id: 'use-historical-average',
          title: 'Use Historical Average',
          description: 'Replace with the average of historical values',
          action: 'auto_fix',
          confidence: 0.7,
          parameters: { 
            historicalAverage: context.historicalData ? 
              context.historicalData.reduce((a: number, b: number) => a + b, 0) / context.historicalData.length : 0
          }
        })
        break

      case ErrorType.CORRUPTED_MODEL:
        suggestions.push({
          id: 'restore-from-backup',
          title: 'Restore from Backup',
          description: 'Restore the model from the most recent backup',
          action: 'auto_fix',
          confidence: 0.8
        })
        suggestions.push({
          id: 'rebuild-model',
          title: 'Rebuild Model',
          description: 'Start fresh with a new model using the same configuration',
          action: 'manual_review',
          confidence: 0.6
        })
        break
    }

    return suggestions
  }

  // Check if error type is recoverable
  private isRecoverable(type: ErrorType): boolean {
    const recoverableTypes = [
      ErrorType.DIVISION_BY_ZERO,
      ErrorType.MISSING_DEPENDENCY,
      ErrorType.SUSPICIOUS_VALUE,
      ErrorType.INVALID_DATA_TYPE,
      ErrorType.OUT_OF_RANGE,
      ErrorType.MISSING_DATA
    ]
    return recoverableTypes.includes(type)
  }

  // Data quality detection methods
  private isSuspiciousValue(value: number, historicalData: number[]): boolean {
    if (historicalData.length < 2) return false
    
    const mean = historicalData.reduce((a, b) => a + b, 0) / historicalData.length
    const variance = historicalData.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / historicalData.length
    const stdDev = Math.sqrt(variance)
    
    // Value is suspicious if it's more than 3 standard deviations from the mean
    return Math.abs(value - mean) > 3 * stdDev
  }

  private isImpossibleValue(value: number, lineItemName: string): boolean {
    const lowerName = lineItemName.toLowerCase()
    
    // Revenue, sales, and income should generally be positive
    if (lowerName.includes('revenue') || lowerName.includes('sales') || lowerName.includes('income')) {
      return value < 0
    }
    
    // Percentages should be between 0 and 100 (or -100 to 100 for growth rates)
    if (lowerName.includes('percentage') || lowerName.includes('rate') || lowerName.includes('%')) {
      return Math.abs(value) > 1000 // Allow for basis points
    }
    
    return false
  }

  private isExtremeValue(value: number): boolean {
    return Math.abs(value) > 1e12 || (value !== 0 && Math.abs(value) < 1e-6)
  }

  // Calculate data quality score (0-100)
  private calculateDataQualityScore(errors: FinancialError[], warnings: FinancialError[]): number {
    const errorWeight = 20
    const warningWeight = 5
    const maxScore = 100
    
    const penalty = errors.length * errorWeight + warnings.length * warningWeight
    return Math.max(0, maxScore - penalty)
  }

  // Error logging
  private logError(error: FinancialError): void {
    this.errorLog.push(error)
    
    // Maintain log size
    if (this.errorLog.length > this.maxLogSize) {
      this.errorLog = this.errorLog.slice(-this.maxLogSize)
    }
    
    // Console logging for development
    if (process.env.NODE_ENV === 'development') {
      console.error(`[${error.severity.toUpperCase()}] ${error.type}: ${error.message}`, error.context)
    }
  }

  // Generate unique error ID
  private generateErrorId(): string {
    return `err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  // Public methods for accessing error log
  getErrors(filters?: {
    severity?: ErrorSeverity
    type?: ErrorType
    lineItemId?: string
    periodId?: string
    since?: Date
  }): FinancialError[] {
    let filteredErrors = [...this.errorLog]

    if (filters) {
      if (filters.severity) {
        filteredErrors = filteredErrors.filter(e => e.severity === filters.severity)
      }
      if (filters.type) {
        filteredErrors = filteredErrors.filter(e => e.type === filters.type)
      }
      if (filters.lineItemId) {
        filteredErrors = filteredErrors.filter(e => e.lineItemId === filters.lineItemId)
      }
      if (filters.periodId) {
        filteredErrors = filteredErrors.filter(e => e.periodId === filters.periodId)
      }
      if (filters.since) {
        filteredErrors = filteredErrors.filter(e => e.timestamp >= filters.since!)
      }
    }

    return filteredErrors.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
  }

  clearErrors(): void {
    this.errorLog = []
  }

  getErrorStats(): {
    total: number
    byType: Record<ErrorType, number>
    bySeverity: Record<ErrorSeverity, number>
    recent: number
  } {
    const now = new Date()
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000)
    
    const byType: Record<ErrorType, number> = {} as Record<ErrorType, number>
    const bySeverity: Record<ErrorSeverity, number> = {} as Record<ErrorSeverity, number>
    
    this.errorLog.forEach(error => {
      byType[error.type] = (byType[error.type] || 0) + 1
      bySeverity[error.severity] = (bySeverity[error.severity] || 0) + 1
    })
    
    return {
      total: this.errorLog.length,
      byType,
      bySeverity,
      recent: this.errorLog.filter(e => e.timestamp >= oneHourAgo).length
    }
  }
}

// Export singleton instance
export const errorHandler = ErrorHandler.getInstance()