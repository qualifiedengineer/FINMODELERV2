// Comprehensive tests for error handling and validation system

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { errorHandler, ErrorType, ErrorSeverity } from '../lib/errorHandling'
import { ValidationUtils } from '../lib/validation'
import { errorRecovery } from '../lib/errorRecovery'
import { logger } from '../lib/logger'
import { FormulaEngine } from '../lib/formulaEngine'
import { DataEntry, LineItem, FinancialModel } from '../types/financial'

describe('Error Handling System', () => {
  beforeEach(() => {
    // Clear error log before each test
    errorHandler.clearErrors()
    logger.clearLogs()
  })

  afterEach(() => {
    // Clean up after each test
    errorHandler.clearErrors()
    logger.clearLogs()
  })

  describe('ErrorHandler', () => {
    it('should create errors with proper structure', () => {
      const error = errorHandler.createError(
        ErrorType.DIVISION_BY_ZERO,
        'Test division by zero',
        { numerator: 10, denominator: 0 }
      )

      expect(error.id).toBeDefined()
      expect(error.type).toBe(ErrorType.DIVISION_BY_ZERO)
      expect(error.severity).toBe(ErrorSeverity.ERROR)
      expect(error.message).toBe('Test division by zero')
      expect(error.userFriendlyMessage).toContain('Cannot divide by zero')
      expect(error.context.numerator).toBe(10)
      expect(error.context.denominator).toBe(0)
      expect(error.suggestions).toBeDefined()
      expect(error.isRecoverable).toBe(true)
      expect(error.timestamp).toBeInstanceOf(Date)
    })

    it('should handle division by zero gracefully', () => {
      const result1 = errorHandler.handleDivisionByZero(10, 0)
      expect(result1.value).toBe(Infinity)
      expect(result1.error).toBeDefined()
      expect(result1.error?.type).toBe(ErrorType.DIVISION_BY_ZERO)

      const result2 = errorHandler.handleDivisionByZero(-10, 0)
      expect(result2.value).toBe(-Infinity)
      expect(result2.error).toBeDefined()

      const result3 = errorHandler.handleDivisionByZero(0, 0)
      expect(isNaN(result3.value)).toBe(true)
      expect(result3.error).toBeDefined()

      const result4 = errorHandler.handleDivisionByZero(10, 2)
      expect(result4.value).toBe(5)
      expect(result4.error).toBeUndefined()
    })

    it('should validate numeric operations', () => {
      const validResult = errorHandler.validateNumericOperation('+', [1, 2])
      expect(validResult.isValid).toBe(true)
      expect(validResult.errors).toHaveLength(0)

      const invalidResult = errorHandler.validateNumericOperation('+', [1, NaN])
      expect(invalidResult.isValid).toBe(false)
      expect(invalidResult.errors).toHaveLength(1)
      expect(invalidResult.errors[0].type).toBe(ErrorType.INVALID_DATA_TYPE)
    })  })

})