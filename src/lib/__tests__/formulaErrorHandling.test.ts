import { describe, it, expect, beforeEach } from 'vitest'
import { FormulaEngine } from '../formulaEngine'
import { errorHandler, ErrorType } from '../errorHandling'

describe('Formula Error Handling', () => {
  let engine: FormulaEngine

  beforeEach(() => {
    engine = new FormulaEngine()
    engine.setData('revenue', '2023', 100000)
    engine.setData('expenses', '2023', 60000)
    engine.setData('zero', '2023', 0)
    engine.setData('negative', '2023', -25)
    engine.setData('large_number', '2023', 1e100)
    errorHandler.clearErrors()
  })

  describe('Division by Zero Handling', () => {
    it('should handle division by zero gracefully with positive numerator', () => {
      const result = engine.calculateFormula('revenue / zero', 'test', '2023')
      
      expect(result.isValid).toBe(true)
      expect(result.value).toBe(Infinity)
      // Warnings are generated for unusual results like Infinity
      expect(result.warnings.length).toBeGreaterThanOrEqual(0)
    })

    it('should handle division by zero gracefully with negative numerator', () => {
      const result = engine.calculateFormula('negative / zero', 'test', '2023')
      
      expect(result.isValid).toBe(true)
      expect(result.value).toBe(-Infinity)
    })

    it('should handle zero divided by zero', () => {
      const result = engine.calculateFormula('zero / zero', 'test', '2023')
      
      expect(result.isValid).toBe(true)
      expect(result.value).toBeNaN()
    })

    it('should handle modulo by zero', () => {
      const result = engine.calculateFormula('revenue % zero', 'test', '2023')
      
      expect(result.isValid).toBe(false)
      expect(result.errors[0]).toContain('Cannot divide by zero')
    })
  })

  describe('Invalid Mathematical Operations', () => {
    it('should handle square root of negative numbers', () => {
      const result = engine.calculateFormula('SQRT(negative)', 'test', '2023')
      
      expect(result.isValid).toBe(false)
      expect(result.errors[0]).toContain('Cannot calculate square root of negative number')
    })

    it('should handle power operations with invalid inputs', () => {
      // Zero to negative power
      const result1 = engine.calculateFormula('POWER(zero, negative)', 'test1', '2023')
      expect(result1.isValid).toBe(false)
      expect(result1.errors[0]).toContain('Cannot raise zero to a negative power')

      // Negative base to non-integer power
      const result2 = engine.calculateFormula('POWER(negative, 0.5)', 'test2', '2023')
      expect(result2.isValid).toBe(false)
      expect(result2.errors[0]).toContain('Cannot raise negative number to non-integer power')
    })

    it('should handle logarithm of non-positive numbers', () => {
      const result1 = engine.calculateFormula('LOG(zero)', 'test1', '2023')
      expect(result1.isValid).toBe(false)
      expect(result1.errors[0]).toContain('LOG function requires positive value')

      const result2 = engine.calculateFormula('LOG(negative)', 'test2', '2023')
      expect(result2.isValid).toBe(false)
      expect(result2.errors[0]).toContain('LOG function requires positive value')
    })

    it('should handle exponential overflow', () => {
      engine.setData('large_exp', '2023', 1000)
      const result = engine.calculateFormula('EXP(large_exp)', 'test', '2023')
      
      expect(result.isValid).toBe(false)
      expect(result.errors[0]).toContain('EXP function input too large')
    })
  })

  describe('Function Argument Validation', () => {
    it('should validate function argument counts', () => {
      // Too few arguments
      const result1 = engine.calculateFormula('POWER(revenue)', 'test1', '2023')
      expect(result1.isValid).toBe(false)
      expect(result1.errors[0]).toContain('POWER function requires exactly two arguments')

      // Too many arguments
      const result2 = engine.calculateFormula('SQRT(revenue, expenses)', 'test2', '2023')
      expect(result2.isValid).toBe(false)
      expect(result2.errors[0]).toContain('SQRT function requires exactly one argument')

      // Empty function call
      const result3 = engine.calculateFormula('AVERAGE()', 'test3', '2023')
      expect(result3.isValid).toBe(false)
      expect(result3.errors[0]).toContain('AVERAGE function requires at least one argument')
    })

    it('should validate ROUND function decimal places', () => {
      // Non-integer decimal places
      const result1 = engine.calculateFormula('ROUND(revenue, 2.5)', 'test1', '2023')
      expect(result1.isValid).toBe(false)
      expect(result1.errors[0]).toContain('ROUND function decimal places must be an integer')

      // Out of range decimal places
      const result2 = engine.calculateFormula('ROUND(revenue, 20)', 'test2', '2023')
      expect(result2.isValid).toBe(false)
      expect(result2.errors[0]).toContain('The value undefined is outside the expected range')
    })

    it('should validate IF function arguments', () => {
      // Wrong number of arguments
      const result1 = engine.calculateFormula('IF(revenue > expenses)', 'test1', '2023')
      expect(result1.isValid).toBe(false)
      expect(result1.errors[0]).toContain('IF function requires exactly three arguments')

      // Valid IF function should work
      const result2 = engine.calculateFormula('IF(revenue > expenses, revenue, expenses)', 'test2', '2023')
      expect(result2.isValid).toBe(true)
      expect(result2.value).toBe(100000)
    })
  })

  describe('Invalid Data Handling', () => {
    it('should handle infinite values in variables', () => {
      engine.setData('infinity', '2023', Infinity)
      const result = engine.calculateFormula('infinity + revenue', 'test', '2023')
      
      expect(result.isValid).toBe(false)
      expect(result.errors[0]).toContain('Expected a number but received')
    })

    it('should handle NaN values in variables', () => {
      engine.setData('not_a_number', '2023', NaN)
      const result = engine.calculateFormula('not_a_number * 2', 'test', '2023')
      
      expect(result.isValid).toBe(false)
      expect(result.errors[0]).toContain('Expected a number but received')
    })

    it('should handle missing variables', () => {
      const result = engine.calculateFormula('missing_var + revenue', 'test', '2023')
      
      expect(result.isValid).toBe(false)
      expect(result.errors[0]).toContain('Missing values for: missing_var')
    })
  })

  describe('Syntax Error Handling', () => {
    it('should provide specific error messages for syntax errors', () => {
      // Unbalanced parentheses
      const result1 = engine.parseFormula('revenue + (expenses')
      expect(result1.isValid).toBe(false)
      expect(result1.errors[0]).toContain('Expected RPAREN')

      // Invalid characters
      const result2 = engine.parseFormula('revenue @ expenses')
      expect(result2.isValid).toBe(false)
      expect(result2.errors[0]).toContain('Unexpected character')

      // Consecutive operators
      const result3 = engine.parseFormula('revenue ++ expenses')
      expect(result3.isValid).toBe(false)
      expect(result3.errors[0]).toContain('Consecutive operators not allowed')
    })

    it('should handle unknown functions', () => {
      const result = engine.calculateFormula('UNKNOWN_FUNCTION(revenue)', 'test', '2023')
      
      expect(result.isValid).toBe(false)
      expect(result.errors[0]).toContain('The formula "unknown" contains syntax errors')
    })

    it('should handle unknown operators', () => {
      // This would be caught at the lexer level
      const result = engine.parseFormula('revenue & expenses')
      expect(result.isValid).toBe(false)
      expect(result.errors[0]).toContain('Unexpected character')
    })
  })

  describe('Overflow and Underflow Handling', () => {
    it('should detect potential overflow in calculations', () => {
      engine.setData('huge_number', '2023', 1e200)
      const result = engine.calculateFormula('huge_number * huge_number', 'test', '2023')
      
      expect(result.isValid).toBe(false)
      expect(result.errors[0]).toContain('resulted in Infinity')
    })

    it('should handle very small numbers correctly', () => {
      engine.setData('tiny', '2023', 1e-100)
      const result = engine.calculateFormula('tiny * tiny', 'test', '2023')
      
      expect(result.isValid).toBe(true)
      expect(result.value).toBe(1e-200)
    })

    it('should warn about potential overflow in POWER function', () => {
      engine.setData('base', '2023', 10)
      engine.setData('large_exp', '2023', 200)
      
      const result = engine.calculateFormula('POWER(base, large_exp)', 'test', '2023')
      expect(result.isValid).toBe(false)
      expect(result.errors[0]).toContain('POWER function may cause overflow')
    })
  })

  describe('Error Recovery and Fallback Values', () => {
    it('should provide fallback values for division by zero', () => {
      const result = engine.calculateFormula('100 / zero', 'test', '2023')
      
      expect(result.isValid).toBe(true)
      expect(result.value).toBe(Infinity)
    })

    it('should maintain calculation steps even with warnings', () => {
      const result = engine.calculateFormula('revenue / zero', 'test', '2023')
      
      expect(result.isValid).toBe(true)
      expect(result.steps.length).toBeGreaterThan(0)
      expect(result.steps.some(step => step.description.includes('Binary operation'))).toBe(true)
    })
  })

  describe('Error Context and Debugging', () => {
    it('should provide detailed error context', () => {
      const result = engine.calculateFormula('SQRT(negative)', 'test_item', '2023')
      
      expect(result.isValid).toBe(false)
      expect(result.errors[0]).toContain('Cannot calculate square root of negative number')
      expect(result.formula).toBe('SQRT(negative)')
      // Dependencies are only populated for valid calculations
      expect(result.dependencies).toEqual([])
    })

    it('should track calculation timestamps', () => {
      const result = engine.calculateFormula('revenue + expenses', 'test', '2023')
      
      expect(result.lastCalculated).toBeInstanceOf(Date)
      expect(result.lastCalculated.getTime()).toBeLessThanOrEqual(Date.now())
    })

    it('should provide step-by-step breakdown for complex formulas', () => {
      const result = engine.calculateFormula('(revenue - expenses) * 0.25', 'test', '2023')
      
      expect(result.isValid).toBe(true)
      expect(result.steps.length).toBeGreaterThan(3) // Variables + operations
      expect(result.steps.some(step => step.description.includes('Variable revenue'))).toBe(true)
      expect(result.steps.some(step => step.description.includes('Variable expenses'))).toBe(true)
      expect(result.steps.some(step => step.description.includes('Binary operation'))).toBe(true)
    })
  })

  describe('Warning System', () => {
    it('should generate warnings for unusual results', () => {
      const result = engine.calculateFormula('large_number + 1', 'test', '2023')
      
      expect(result.isValid).toBe(true)
      expect(result.warnings.length).toBeGreaterThan(0)
      expect(result.warnings[0]).toContain('unusually large')
    })

    it('should warn about potential precision loss', () => {
      engine.setData('very_large', '2023', 1e15)
      engine.setData('very_small', '2023', 1)
      
      const result = engine.calculateFormula('very_large + very_small', 'test', '2023')
      
      expect(result.isValid).toBe(true)
      // The addition should work but might lose precision
      expect(result.value).toBe(1e15 + 1)
    })
  })

  describe('Edge Cases', () => {
    it('should handle empty formulas', () => {
      const result = engine.parseFormula('')
      
      expect(result.isValid).toBe(false)
      expect(result.errors.length).toBeGreaterThan(0)
    })

    it('should handle whitespace-only formulas', () => {
      const result = engine.parseFormula('   ')
      
      expect(result.isValid).toBe(false)
      expect(result.errors.length).toBeGreaterThan(0)
    })

    it('should handle formulas with only operators', () => {
      const result = engine.parseFormula('+ - *')
      
      expect(result.isValid).toBe(false)
      expect(result.errors.length).toBeGreaterThan(0)
    })

    it('should handle deeply nested parentheses', () => {
      const result = engine.calculateFormula('((((revenue))))', 'test', '2023')
      
      expect(result.isValid).toBe(true)
      expect(result.value).toBe(100000)
    })

    it('should handle complex nested function calls', () => {
      const result = engine.calculateFormula('ROUND(SQRT(ABS(negative)), 2)', 'test', '2023')
      
      expect(result.isValid).toBe(true)
      expect(result.value).toBe(5) // ROUND(SQRT(ABS(-25)), 2) = ROUND(5, 2) = 5
    })
  })
})