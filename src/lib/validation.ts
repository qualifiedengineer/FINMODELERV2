// Enhanced validation utilities with comprehensive error handling

import { DataEntry, LineItem, TimePeriod, FinancialModel } from '@/types/financial'
import { errorHandler, ErrorType, ErrorSeverity, ValidationResult, FinancialError } from './errorHandling'

export interface DataValidationOptions {
  allowNegative?: boolean
  minValue?: number
  maxValue?: number
  requiredPrecision?: number
  historicalData?: number[]
  strictMode?: boolean
}

export interface FormulaValidationOptions {
  allowedFunctions?: string[]
  maxComplexity?: number
  requireAllDependencies?: boolean
}

export interface ModelValidationOptions {
  validateFormulas?: boolean
  validateData?: boolean
  validateIntegrity?: boolean
  repairMode?: boolean
}

export class ValidationUtils {
  // Validate individual data entry with comprehensive checks
  static validateDataEntry(
    entry: Partial<DataEntry>,
    lineItem?: LineItem,
    options: DataValidationOptions = {}
  ): ValidationResult {
    const errors: FinancialError[] = []
    const warnings: FinancialError[] = []
    const suggestions = []

    // Required field validation
    if (entry.value === undefined || entry.value === null) {
      if (lineItem?.isRequired) {
        errors.push(errorHandler.createError(
          ErrorType.REQUIRED_FIELD_MISSING,
          'Required field is missing',
          { 
            lineItemId: entry.lineItemId,
            periodId: entry.periodId,
            lineItemName: lineItem?.name
          }
        ))
      }
      return {
        isValid: errors.length === 0,
        errors,
        warnings,
        suggestions,
        dataQualityScore: errorHandler.getErrorStats().total === 0 ? 100 : 50
      }
    }

    const value = entry.value

    // Data type validation
    if (typeof value !== 'number' || !isFinite(value)) {
      errors.push(errorHandler.createError(
        ErrorType.INVALID_DATA_TYPE,
        `Invalid data type: expected number, got ${typeof value}`,
        { 
          value,
          lineItemId: entry.lineItemId,
          periodId: entry.periodId
        }
      ))
      return {
        isValid: false,
        errors,
        warnings,
        suggestions,
        dataQualityScore: 0
      }
    }

    // Range validation
    if (options.minValue !== undefined && value < options.minValue) {
      errors.push(errorHandler.createError(
        ErrorType.OUT_OF_RANGE,
        `Value ${value} is below minimum allowed value ${options.minValue}`,
        { 
          value,
          minValue: options.minValue,
          lineItemId: entry.lineItemId,
          periodId: entry.periodId
        }
      ))
    }

    if (options.maxValue !== undefined && value > options.maxValue) {
      errors.push(errorHandler.createError(
        ErrorType.OUT_OF_RANGE,
        `Value ${value} exceeds maximum allowed value ${options.maxValue}`,
        { 
          value,
          maxValue: options.maxValue,
          lineItemId: entry.lineItemId,
          periodId: entry.periodId
        }
      ))
    }

    // Negative value validation
    if (!options.allowNegative && value < 0) {
      const severity = lineItem?.name.toLowerCase().includes('expense') ? 
        ErrorSeverity.WARNING : ErrorSeverity.ERROR
      
      errors.push(errorHandler.createError(
        ErrorType.INVALID_DATA_TYPE,
        `Negative value not allowed for ${lineItem?.name || 'this field'}`,
        { 
          value,
          lineItemId: entry.lineItemId,
          periodId: entry.periodId,
          lineItemName: lineItem?.name
        },
        severity
      ))
    }

    // Precision validation
    if (options.requiredPrecision !== undefined) {
      const decimalPlaces = this.getDecimalPlaces(value)
      if (decimalPlaces > options.requiredPrecision) {
        warnings.push(errorHandler.createError(
          ErrorType.INVALID_FORMAT,
          `Value has ${decimalPlaces} decimal places, expected ${options.requiredPrecision}`,
          { 
            value,
            actualPrecision: decimalPlaces,
            requiredPrecision: options.requiredPrecision,
            lineItemId: entry.lineItemId,
            periodId: entry.periodId
          },
          ErrorSeverity.WARNING
        ))
      }
    }

    // Data quality checks
    if (lineItem && options.historicalData) {
      const qualityIssues = errorHandler.detectDataQualityIssues(
        value,
        lineItem.name,
        entry.periodId || '',
        options.historicalData,
        { lineItemId: entry.lineItemId }
      )
      warnings.push(...qualityIssues)
    }

    // Business logic validation
    if (lineItem) {
      const businessLogicErrors = this.validateBusinessLogic(value, lineItem, entry)
      errors.push(...businessLogicErrors)
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions,
      dataQualityScore: this.calculateDataQualityScore(value, errors, warnings, options)
    }
  }

  // Validate formula syntax and dependencies
  static validateFormula(
    formula: string,
    availableDependencies: string[] = [],
    options: FormulaValidationOptions = {}
  ): ValidationResult {
    const errors: FinancialError[] = []
    const warnings: FinancialError[] = []
    const suggestions = []

    if (!formula || formula.trim() === '') {
      errors.push(errorHandler.createError(
        ErrorType.INVALID_FORMULA,
        'Formula cannot be empty',
        { formula }
      ))
      return {
        isValid: false,
        errors,
        warnings,
        suggestions,
        dataQualityScore: 0
      }
    }

    try {
      // Basic syntax validation
      const syntaxErrors = this.validateFormulaSyntax(formula)
      errors.push(...syntaxErrors)

      // Dependency validation
      const dependencies = this.extractDependencies(formula)
      const missingDependencies = dependencies.filter(dep => 
        !availableDependencies.includes(dep)
      )

      if (missingDependencies.length > 0 && options.requireAllDependencies) {
        missingDependencies.forEach(dep => {
          errors.push(errorHandler.createError(
            ErrorType.MISSING_DEPENDENCY,
            `Missing dependency: ${dep}`,
            { formula, dependency: dep, availableDependencies }
          ))
        })
      }

      // Circular dependency detection
      const circularDeps = this.detectCircularDependencies(formula, availableDependencies)
      if (circularDeps.length > 0) {
        errors.push(errorHandler.createError(
          ErrorType.CIRCULAR_DEPENDENCY,
          `Circular dependencies detected: ${circularDeps.join(', ')}`,
          { formula, circularDependencies: circularDeps }
        ))
      }

      // Function validation
      if (options.allowedFunctions) {
        const usedFunctions = this.extractFunctions(formula)
        const invalidFunctions = usedFunctions.filter(func => 
          !options.allowedFunctions!.includes(func)
        )
        
        if (invalidFunctions.length > 0) {
          errors.push(errorHandler.createError(
            ErrorType.INVALID_FORMULA,
            `Invalid functions used: ${invalidFunctions.join(', ')}`,
            { formula, invalidFunctions, allowedFunctions: options.allowedFunctions }
          ))
        }
      }

      // Complexity validation
      if (options.maxComplexity) {
        const complexity = this.calculateFormulaComplexity(formula)
        if (complexity > options.maxComplexity) {
          warnings.push(errorHandler.createError(
            ErrorType.INVALID_FORMULA,
            `Formula complexity (${complexity}) exceeds maximum (${options.maxComplexity})`,
            { formula, complexity, maxComplexity: options.maxComplexity },
            ErrorSeverity.WARNING
          ))
        }
      }

    } catch (error) {
      errors.push(errorHandler.createError(
        ErrorType.INVALID_FORMULA,
        `Formula validation error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { formula, error: error instanceof Error ? error.message : 'Unknown error' }
      ))
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions,
      dataQualityScore: errors.length === 0 ? (warnings.length === 0 ? 100 : 80) : 20
    }
  }

  // Comprehensive model validation
  static validateModel(
    model: FinancialModel,
    options: ModelValidationOptions = {}
  ): ValidationResult {
    const errors: FinancialError[] = []
    const warnings: FinancialError[] = []
    const suggestions = []

    try {
      // Basic model structure validation
      if (!model.id || !model.config) {
        errors.push(errorHandler.createError(
          ErrorType.CORRUPTED_MODEL,
          'Model is missing required fields',
          { modelId: model.id, hasConfig: !!model.config }
        ))
      }

      // Line items validation
      if (options.validateData !== false) {
        model.lineItems?.forEach(lineItem => {
          const lineItemValidation = this.validateLineItem(lineItem, model)
          errors.push(...lineItemValidation.errors)
          warnings.push(...lineItemValidation.warnings)
        })
      }

      // Data entries validation
      if (options.validateData !== false) {
        model.data?.forEach(entry => {
          const lineItem = model.lineItems?.find(li => li.id === entry.lineItemId)
          const entryValidation = this.validateDataEntry(entry, lineItem)
          errors.push(...entryValidation.errors)
          warnings.push(...entryValidation.warnings)
        })
      }

      // Formula validation
      if (options.validateFormulas !== false) {
        const availableDependencies = model.lineItems?.map(li => li.name) || []
        
        model.lineItems?.forEach(lineItem => {
          if (lineItem.formula) {
            const formulaValidation = this.validateFormula(
              lineItem.formula,
              availableDependencies,
              { requireAllDependencies: true }
            )
            errors.push(...formulaValidation.errors)
            warnings.push(...formulaValidation.warnings)
          }
        })
      }

      // Model integrity checks
      if (options.validateIntegrity !== false) {
        const integrityErrors = this.validateModelIntegrity(model)
        errors.push(...integrityErrors)
      }

      // Data consistency checks
      const consistencyErrors = this.validateDataConsistency(model)
      warnings.push(...consistencyErrors)

    } catch (error) {
      errors.push(errorHandler.createError(
        ErrorType.CORRUPTED_MODEL,
        `Model validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { modelId: model.id, error: error instanceof Error ? error.message : 'Unknown error' }
      ))
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions,
      dataQualityScore: this.calculateModelQualityScore(model, errors, warnings)
    }
  }

  // Validate individual line item
  private static validateLineItem(lineItem: LineItem, model: FinancialModel): ValidationResult {
    const errors: FinancialError[] = []
    const warnings: FinancialError[] = []

    // Required fields
    if (!lineItem.name || !lineItem.displayName) {
      errors.push(errorHandler.createError(
        ErrorType.REQUIRED_FIELD_MISSING,
        'Line item missing required name or display name',
        { lineItemId: lineItem.id, name: lineItem.name, displayName: lineItem.displayName }
      ))
    }

    // Formula validation for calculated items
    if (lineItem.isCalculated && !lineItem.formula) {
      errors.push(errorHandler.createError(
        ErrorType.INVALID_FORMULA,
        'Calculated line item missing formula',
        { lineItemId: lineItem.id, name: lineItem.name }
      ))
    }

    // Dependency validation
    if (lineItem.dependencies && lineItem.dependencies.length > 0) {
      const availableItems = model.lineItems?.map(li => li.name) || []
      const missingDeps = lineItem.dependencies.filter(dep => !availableItems.includes(dep))
      
      if (missingDeps.length > 0) {
        errors.push(errorHandler.createError(
          ErrorType.MISSING_DEPENDENCY,
          `Line item has missing dependencies: ${missingDeps.join(', ')}`,
          { 
            lineItemId: lineItem.id, 
            name: lineItem.name, 
            missingDependencies: missingDeps 
          }
        ))
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions: [],
      dataQualityScore: errors.length === 0 ? 100 : 50
    }
  }

  // Business logic validation
  private static validateBusinessLogic(
    value: number,
    lineItem: LineItem,
    entry: Partial<DataEntry>
  ): FinancialError[] {
    const errors: FinancialError[] = []
    const lowerName = lineItem.name.toLowerCase()

    // Revenue should be positive
    if (lowerName.includes('revenue') || lowerName.includes('sales')) {
      if (value < 0) {
        errors.push(errorHandler.createError(
          ErrorType.INCONSISTENT_DATA,
          `Revenue/Sales should not be negative: ${value}`,
          { 
            value,
            lineItemId: entry.lineItemId,
            periodId: entry.periodId,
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
          `Percentage value seems too large: ${value}%`,
          { 
            value,
            lineItemId: entry.lineItemId,
            periodId: entry.periodId,
            lineItemName: lineItem.name
          },
          ErrorSeverity.WARNING
        ))
      }
    }

    return errors
  }

  // Model integrity validation
  private static validateModelIntegrity(model: FinancialModel): FinancialError[] {
    const errors: FinancialError[] = []

    // Check for duplicate line item names
    const lineItemNames = model.lineItems?.map(li => li.name) || []
    const duplicateNames = lineItemNames.filter((name, index) => 
      lineItemNames.indexOf(name) !== index
    )

    if (duplicateNames.length > 0) {
      errors.push(errorHandler.createError(
        ErrorType.DUPLICATE_ENTRY,
        `Duplicate line item names found: ${duplicateNames.join(', ')}`,
        { modelId: model.id, duplicateNames }
      ))
    }

    // Check for orphaned data entries
    const lineItemIds = new Set(model.lineItems?.map(li => li.id) || [])
    const orphanedEntries = model.data?.filter(entry => 
      !lineItemIds.has(entry.lineItemId)
    ) || []

    if (orphanedEntries.length > 0) {
      errors.push(errorHandler.createError(
        ErrorType.INCONSISTENT_DATA,
        `Found ${orphanedEntries.length} orphaned data entries`,
        { 
          modelId: model.id, 
          orphanedCount: orphanedEntries.length,
          orphanedIds: orphanedEntries.map(e => e.id)
        }
      ))
    }

    return errors
  }

  // Data consistency validation
  private static validateDataConsistency(model: FinancialModel): FinancialError[] {
    const warnings: FinancialError[] = []

    // Check for missing data in required fields
    const requiredLineItems = model.lineItems?.filter(li => li.isRequired) || []
    const periods = model.config?.periods || []

    requiredLineItems.forEach(lineItem => {
      periods.forEach(period => {
        const hasData = model.data?.some(entry => 
          entry.lineItemId === lineItem.id && entry.periodId === period.id
        )

        if (!hasData) {
          warnings.push(errorHandler.createError(
            ErrorType.MISSING_DATA,
            `Missing data for required field ${lineItem.name} in period ${period.label}`,
            { 
              modelId: model.id,
              lineItemId: lineItem.id,
              periodId: period.id,
              lineItemName: lineItem.name,
              periodLabel: period.label
            },
            ErrorSeverity.WARNING
          ))
        }
      })
    })

    return warnings
  }

  // Helper methods
  private static getDecimalPlaces(value: number): number {
    const str = value.toString()
    const decimalIndex = str.indexOf('.')
    return decimalIndex === -1 ? 0 : str.length - decimalIndex - 1
  }

  private static validateFormulaSyntax(formula: string): FinancialError[] {
    const errors: FinancialError[] = []

    // Check for balanced parentheses
    let parenCount = 0
    for (const char of formula) {
      if (char === '(') parenCount++
      if (char === ')') parenCount--
      if (parenCount < 0) break
    }

    if (parenCount !== 0) {
      errors.push(errorHandler.createError(
        ErrorType.INVALID_FORMULA,
        'Unbalanced parentheses in formula',
        { formula, parenCount }
      ))
    }

    // Check for invalid characters
    const validChars = /^[a-zA-Z0-9_+\-*/().,\s]+$/
    if (!validChars.test(formula)) {
      errors.push(errorHandler.createError(
        ErrorType.INVALID_FORMULA,
        'Formula contains invalid characters',
        { formula }
      ))
    }

    // Check for consecutive operators
    const consecutiveOps = /[+\-*/]{2,}/
    if (consecutiveOps.test(formula)) {
      errors.push(errorHandler.createError(
        ErrorType.INVALID_FORMULA,
        'Formula contains consecutive operators',
        { formula }
      ))
    }

    return errors
  }

  private static extractDependencies(formula: string): string[] {
    // Simple regex to extract variable names (alphanumeric + underscore)
    const matches = formula.match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || []
    return [...new Set(matches)].filter(match => 
      !['SUM', 'AVG', 'MAX', 'MIN', 'IF', 'AND', 'OR'].includes(match.toUpperCase())
    )
  }

  private static extractFunctions(formula: string): string[] {
    const functionRegex = /([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/g
    const functions: string[] = []
    let match

    while ((match = functionRegex.exec(formula)) !== null) {
      functions.push(match[1].toUpperCase())
    }

    return [...new Set(functions)]
  }

  private static detectCircularDependencies(formula: string, availableDependencies: string[]): string[] {
    // Simplified circular dependency detection
    // In a real implementation, this would use a proper graph algorithm
    const dependencies = this.extractDependencies(formula)
    return dependencies.filter(dep => formula.includes(dep))
  }

  private static calculateFormulaComplexity(formula: string): number {
    let complexity = 0
    complexity += (formula.match(/[+\-*/]/g) || []).length // Operators
    complexity += (formula.match(/\(/g) || []).length // Function calls
    complexity += (formula.match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || []).length // Variables
    return complexity
  }

  private static calculateDataQualityScore(
    value: number,
    errors: FinancialError[],
    warnings: FinancialError[],
    options: DataValidationOptions
  ): number {
    let score = 100

    // Deduct for errors and warnings
    score -= errors.length * 25
    score -= warnings.length * 10

    // Bonus for having historical data context
    if (options.historicalData && options.historicalData.length > 0) {
      score += 5
    }

    return Math.max(0, Math.min(100, score))
  }

  private static calculateModelQualityScore(
    model: FinancialModel,
    errors: FinancialError[],
    warnings: FinancialError[]
  ): number {
    let score = 100

    // Deduct for errors and warnings
    score -= errors.length * 10
    score -= warnings.length * 5

    // Bonus for completeness
    const totalPossibleEntries = (model.lineItems?.length || 0) * (model.config?.periods?.length || 0)
    const actualEntries = model.data?.length || 0
    const completeness = totalPossibleEntries > 0 ? actualEntries / totalPossibleEntries : 0
    score += completeness * 20

    return Math.max(0, Math.min(100, score))
  }
}

// ValidationUtils is already exported as a class above