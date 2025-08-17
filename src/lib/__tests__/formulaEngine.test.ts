import { describe, it, expect, beforeEach } from 'vitest'
import { FormulaEngine, FormulaLexer, FormulaParser, FormulaEvaluator, TokenType } from '../formulaEngine'

describe('FormulaLexer', () => {
  it('should tokenize basic arithmetic', () => {
    const lexer = new FormulaLexer('2 + 3 * 4')
    const tokens = lexer.tokenize()
    
    expect(tokens).toHaveLength(6) // Including EOF
    expect(tokens[0]).toEqual({ type: TokenType.NUMBER, value: '2', position: 0 })
    expect(tokens[1]).toEqual({ type: TokenType.OPERATOR, value: '+', position: 2 })
    expect(tokens[2]).toEqual({ type: TokenType.NUMBER, value: '3', position: 4 })
    expect(tokens[3]).toEqual({ type: TokenType.OPERATOR, value: '*', position: 6 })
    expect(tokens[4]).toEqual({ type: TokenType.NUMBER, value: '4', position: 8 })
  })

  it('should tokenize identifiers and functions', () => {
    const lexer = new FormulaLexer('revenue + SUM(a, b)')
    const tokens = lexer.tokenize()
    
    expect(tokens[0]).toEqual({ type: TokenType.IDENTIFIER, value: 'revenue', position: 0 })
    expect(tokens[2]).toEqual({ type: TokenType.FUNCTION, value: 'SUM', position: 10 })
  })

  it('should handle parentheses and commas', () => {
    const lexer = new FormulaLexer('(a + b, c)')
    const tokens = lexer.tokenize()
    
    expect(tokens[0].type).toBe(TokenType.LPAREN)
    expect(tokens[4].type).toBe(TokenType.COMMA)
    expect(tokens[6].type).toBe(TokenType.RPAREN)
  })
})

describe('FormulaParser', () => {
  it('should parse basic arithmetic with correct precedence', () => {
    const lexer = new FormulaLexer('2 + 3 * 4')
    const tokens = lexer.tokenize()
    const parser = new FormulaParser(tokens)
    const ast = parser.parse()
    
    expect(ast.type).toBe('BinaryOp')
    expect(ast.value).toBe('+')
    expect(ast.left?.type).toBe('Number')
    expect(ast.left?.value).toBe(2)
    expect(ast.right?.type).toBe('BinaryOp')
    expect(ast.right?.value).toBe('*')
  })

  it('should parse parentheses correctly', () => {
    const lexer = new FormulaLexer('(2 + 3) * 4')
    const tokens = lexer.tokenize()
    const parser = new FormulaParser(tokens)
    const ast = parser.parse()
    
    expect(ast.type).toBe('BinaryOp')
    expect(ast.value).toBe('*')
    expect(ast.left?.type).toBe('BinaryOp')
    expect(ast.left?.value).toBe('+')
  })

  it('should parse function calls', () => {
    const lexer = new FormulaLexer('SUM(a, b, c)')
    const tokens = lexer.tokenize()
    const parser = new FormulaParser(tokens)
    const ast = parser.parse()
    
    expect(ast.type).toBe('Function')
    expect(ast.name).toBe('SUM')
    expect(ast.args).toHaveLength(3)
    expect(ast.args?.[0].type).toBe('Identifier')
    expect(ast.args?.[0].name).toBe('a')
  })

  it('should parse unary operators', () => {
    const lexer = new FormulaLexer('-5 + 3')
    const tokens = lexer.tokenize()
    const parser = new FormulaParser(tokens)
    const ast = parser.parse()
    
    expect(ast.type).toBe('BinaryOp')
    expect(ast.left?.type).toBe('UnaryOp')
    expect(ast.left?.value).toBe('-')
  })

  it('should handle power operator', () => {
    const lexer = new FormulaLexer('2 ^ 3')
    const tokens = lexer.tokenize()
    const parser = new FormulaParser(tokens)
    const ast = parser.parse()
    
    expect(ast.type).toBe('BinaryOp')
    expect(ast.value).toBe('^')
  })
})

describe('FormulaEvaluator', () => {
  let evaluator: FormulaEvaluator

  beforeEach(() => {
    evaluator = new FormulaEvaluator({ a: 10, b: 5, c: 2 })
  })

  it('should evaluate basic arithmetic', () => {
    const lexer = new FormulaLexer('2 + 3 * 4')
    const tokens = lexer.tokenize()
    const parser = new FormulaParser(tokens)
    const ast = parser.parse()
    
    const result = evaluator.evaluate(ast)
    expect(result).toBe(14) // 2 + (3 * 4)
  })

  it('should evaluate with variables', () => {
    const lexer = new FormulaLexer('a + b * c')
    const tokens = lexer.tokenize()
    const parser = new FormulaParser(tokens)
    const ast = parser.parse()
    
    const result = evaluator.evaluate(ast)
    expect(result).toBe(20) // 10 + (5 * 2)
  })

  it('should evaluate built-in functions', () => {
    const lexer = new FormulaLexer('SUM(a, b, c)')
    const tokens = lexer.tokenize()
    const parser = new FormulaParser(tokens)
    const ast = parser.parse()
    
    const result = evaluator.evaluate(ast)
    expect(result).toBe(17) // 10 + 5 + 2
  })

  it('should evaluate AVERAGE function', () => {
    const lexer = new FormulaLexer('AVERAGE(a, b)')
    const tokens = lexer.tokenize()
    const parser = new FormulaParser(tokens)
    const ast = parser.parse()
    
    const result = evaluator.evaluate(ast)
    expect(result).toBe(7.5) // (10 + 5) / 2
  })

  it('should evaluate MIN and MAX functions', () => {
    const lexer1 = new FormulaLexer('MIN(a, b, c)')
    const tokens1 = lexer1.tokenize()
    const parser1 = new FormulaParser(tokens1)
    const ast1 = parser1.parse()
    
    expect(evaluator.evaluate(ast1)).toBe(2)

    const lexer2 = new FormulaLexer('MAX(a, b, c)')
    const tokens2 = lexer2.tokenize()
    const parser2 = new FormulaParser(tokens2)
    const ast2 = parser2.parse()
    
    expect(evaluator.evaluate(ast2)).toBe(10)
  })

  it('should evaluate IF function', () => {
    const lexer = new FormulaLexer('IF(a > b, a, b)')
    const tokens = lexer.tokenize()
    const parser = new FormulaParser(tokens)
    const ast = parser.parse()
    
    const result = evaluator.evaluate(ast)
    expect(result).toBe(10) // a > b is true, so return a
  })

  it('should handle division by zero gracefully', () => {
    const lexer = new FormulaLexer('a / 0')
    const tokens = lexer.tokenize()
    const parser = new FormulaParser(tokens)
    const ast = parser.parse()
    
    // Division by zero should now return Infinity with a warning
    const result = evaluator.evaluate(ast)
    expect(result).toBe(Infinity)
  })

  it('should handle invalid mathematical operations', () => {
    // Test square root of negative number
    const lexer1 = new FormulaLexer('SQRT(-1)')
    const tokens1 = lexer1.tokenize()
    const parser1 = new FormulaParser(tokens1)
    const ast1 = parser1.parse()
    
    expect(() => evaluator.evaluate(ast1)).toThrow('Cannot calculate square root of negative number')

    // Test power of zero to negative
    const lexer2 = new FormulaLexer('POWER(0, -1)')
    const tokens2 = lexer2.tokenize()
    const parser2 = new FormulaParser(tokens2)
    const ast2 = parser2.parse()
    
    expect(() => evaluator.evaluate(ast2)).toThrow('Cannot raise zero to a negative power')

    // Test negative base to non-integer power
    const lexer3 = new FormulaLexer('POWER(-2, 0.5)')
    const tokens3 = lexer3.tokenize()
    const parser3 = new FormulaParser(tokens3)
    const ast3 = parser3.parse()
    
    expect(() => evaluator.evaluate(ast3)).toThrow('Cannot raise negative number to non-integer power')
  })

  it('should validate function arguments', () => {
    // Test AVERAGE with no arguments
    const lexer1 = new FormulaLexer('AVERAGE()')
    const tokens1 = lexer1.tokenize()
    const parser1 = new FormulaParser(tokens1)
    const ast1 = parser1.parse()
    
    expect(() => evaluator.evaluate(ast1)).toThrow('AVERAGE function requires at least one argument')

    // Test ROUND with invalid decimal places
    const evaluatorWithInvalidData = new FormulaEvaluator({ val: 10, decimals: 2.5 })
    const lexer2 = new FormulaLexer('ROUND(val, decimals)')
    const tokens2 = lexer2.tokenize()
    const parser2 = new FormulaParser(tokens2)
    const ast2 = parser2.parse()
    
    expect(() => evaluatorWithInvalidData.evaluate(ast2)).toThrow('ROUND function decimal places must be an integer')
  })

  it('should handle infinite and NaN values', () => {
    const evaluatorWithInvalidData = new FormulaEvaluator({ 
      inf: Infinity, 
      nan: NaN, 
      normal: 10 
    })

    // Test with Infinity
    const lexer1 = new FormulaLexer('inf + normal')
    const tokens1 = lexer1.tokenize()
    const parser1 = new FormulaParser(tokens1)
    const ast1 = parser1.parse()
    
    expect(() => evaluatorWithInvalidData.evaluate(ast1)).toThrow('Expected a number but received')

    // Test with NaN
    const lexer2 = new FormulaLexer('nan * normal')
    const tokens2 = lexer2.tokenize()
    const parser2 = new FormulaParser(tokens2)
    const ast2 = parser2.parse()
    
    expect(() => evaluatorWithInvalidData.evaluate(ast2)).toThrow('Expected a number but received')
  })

  it('should provide specific error messages for different scenarios', () => {
    // Test modulo by zero
    const lexer1 = new FormulaLexer('a % 0')
    const tokens1 = lexer1.tokenize()
    const parser1 = new FormulaParser(tokens1)
    const ast1 = parser1.parse()
    
    expect(() => evaluator.evaluate(ast1)).toThrow('Cannot divide by zero')

    // Test unknown function
    const lexer2 = new FormulaLexer('UNKNOWN_FUNC(a)')
    const tokens2 = lexer2.tokenize()
    const parser2 = new FormulaParser(tokens2)
    const ast2 = parser2.parse()
    
    expect(() => evaluator.evaluate(ast2)).toThrow('The formula "unknown" contains syntax errors')
  })

  it('should handle overflow scenarios', () => {
    const evaluatorWithLargeNumbers = new FormulaEvaluator({ 
      large1: 1e200, 
      large2: 1e200 
    })

    const lexer = new FormulaLexer('large1 * large2')
    const tokens = lexer.tokenize()
    const parser = new FormulaParser(tokens)
    const ast = parser.parse()
    
    expect(() => evaluatorWithLargeNumbers.evaluate(ast)).toThrow('resulted in Infinity')
  })

  it('should track calculation steps', () => {
    const lexer = new FormulaLexer('a + b')
    const tokens = lexer.tokenize()
    const parser = new FormulaParser(tokens)
    const ast = parser.parse()
    
    evaluator.evaluate(ast)
    const steps = evaluator.getSteps()
    
    expect(steps).toHaveLength(3) // Variable a, Variable b, Binary operation
    expect(steps[0].description).toContain('Variable a')
    expect(steps[1].description).toContain('Variable b')
    expect(steps[2].description).toContain('Binary operation')
  })
})

describe('FormulaEngine', () => {
  let engine: FormulaEngine

  beforeEach(() => {
    engine = new FormulaEngine()
    engine.setData('revenue', '2023', 100000)
    engine.setData('expenses', '2023', 60000)
    engine.setData('tax_rate', '2023', 0.25)
  })

  it('should parse valid formulas', () => {
    const result = engine.parseFormula('revenue - expenses')
    expect(result.isValid).toBe(true)
    expect(result.errors).toHaveLength(0)
    expect(result.ast).toBeDefined()
  })

  it('should detect invalid formulas', () => {
    const result = engine.parseFormula('revenue - (')
    expect(result.isValid).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })

  it('should validate formulas', () => {
    const result = engine.validateFormula('revenue + expenses')
    expect(result.isValid).toBe(true)
    expect(result.errors).toHaveLength(0)
  })

  it('should calculate formulas with dependencies', () => {
    const result = engine.calculateFormula('revenue - expenses', 'profit', '2023')
    
    expect(result.isValid).toBe(true)
    expect(result.value).toBe(40000)
    expect(result.dependencies).toContain('revenue')
    expect(result.dependencies).toContain('expenses')
    expect(result.steps.length).toBeGreaterThan(0)
  })

  it('should handle missing dependencies', () => {
    const result = engine.calculateFormula('revenue - missing_var', 'profit', '2023')
    
    expect(result.isValid).toBe(false)
    expect(result.errors[0]).toContain('Missing values for: missing_var')
  })

  it('should calculate complex formulas', () => {
    const result = engine.calculateFormula(
      '(revenue - expenses) * (1 - tax_rate)', 
      'net_profit', 
      '2023'
    )
    
    expect(result.isValid).toBe(true)
    expect(result.value).toBe(30000) // (100000 - 60000) * (1 - 0.25)
  })

  it('should detect circular dependencies', () => {
    // Set up circular dependency: a depends on b, b depends on a
    const cycles = engine.detectCircularDependencies('a', 'b + 1')
    engine.detectCircularDependencies('b', 'a + 1')
    
    const cyclesA = engine.detectCircularDependencies('a', 'b + 1')
    expect(cyclesA.length).toBeGreaterThan(0)
  })

  it('should determine calculation order', () => {
    // Set up dependencies: profit = revenue - expenses, net_profit = profit * (1 - tax_rate)
    engine.detectCircularDependencies('profit', 'revenue - expenses')
    engine.detectCircularDependencies('net_profit', 'profit * (1 - tax_rate)')
    
    const order = engine.getCalculationOrder(['net_profit', 'profit', 'revenue', 'expenses'])
    
    // Revenue and expenses should come before profit, profit before net_profit
    const profitIndex = order.indexOf('profit')
    const netProfitIndex = order.indexOf('net_profit')
    
    expect(profitIndex).toBeLessThan(netProfitIndex)
  })

  it('should handle function calls in formulas', () => {
    engine.setData('q1_revenue', '2023', 25000)
    engine.setData('q2_revenue', '2023', 30000)
    engine.setData('q3_revenue', '2023', 35000)
    engine.setData('q4_revenue', '2023', 40000)
    
    const result = engine.calculateFormula(
      'SUM(q1_revenue, q2_revenue, q3_revenue, q4_revenue)', 
      'total_revenue', 
      '2023'
    )
    
    expect(result.isValid).toBe(true)
    expect(result.value).toBe(130000)
  })

  it('should provide detailed calculation steps', () => {
    const result = engine.calculateFormula('revenue * tax_rate', 'tax_amount', '2023')
    
    expect(result.steps.length).toBeGreaterThan(0)
    expect(result.steps.some(step => step.description.includes('Variable revenue'))).toBe(true)
    expect(result.steps.some(step => step.description.includes('Variable tax_rate'))).toBe(true)
    expect(result.steps.some(step => step.description.includes('Binary operation'))).toBe(true)
  })

  it('should warn about unusual results', () => {
    engine.setData('large_number', '2023', 1e15)
    const result = engine.calculateFormula('large_number * 2', 'huge_result', '2023')
    
    expect(result.isValid).toBe(true)
    expect(result.warnings.length).toBeGreaterThan(0)
    expect(result.warnings[0]).toContain('unusually large')
  })

  it('should handle power operations', () => {
    engine.setData('base', '2023', 2)
    engine.setData('exponent', '2023', 3)
    
    const result = engine.calculateFormula('base ^ exponent', 'power_result', '2023')
    
    expect(result.isValid).toBe(true)
    expect(result.value).toBe(8)
  })

  it('should handle nested function calls', () => {
    engine.setData('val1', '2023', 10)
    engine.setData('val2', '2023', 20)
    engine.setData('val3', '2023', 30)
    
    const result = engine.calculateFormula('AVERAGE(SUM(val1, val2), val3)', 'nested_result', '2023')
    
    expect(result.isValid).toBe(true)
    expect(result.value).toBe(30) // AVERAGE(30, 30) = 30
  })

  it('should handle formula calculation errors gracefully', () => {
    engine.setData('zero', '2023', 0)
    engine.setData('negative', '2023', -4)
    
    // Test division by zero with graceful handling
    const divisionResult = engine.calculateFormula('revenue / zero', 'division_test', '2023')
    expect(divisionResult.isValid).toBe(true) // Should be valid with warning
    expect(divisionResult.value).toBe(Infinity)
    
    // Test square root of negative number
    const sqrtResult = engine.calculateFormula('SQRT(negative)', 'sqrt_test', '2023')
    expect(sqrtResult.isValid).toBe(false)
    expect(sqrtResult.errors[0]).toContain('Cannot calculate square root of negative number')
    
    // Test invalid power operation
    const powerResult = engine.calculateFormula('POWER(zero, negative)', 'power_test', '2023')
    expect(powerResult.isValid).toBe(false)
    expect(powerResult.errors[0]).toContain('Cannot raise zero to a negative power')
  })

  it('should provide detailed error context', () => {
    engine.setData('invalid_data', '2023', NaN)
    
    const result = engine.calculateFormula('invalid_data + 10', 'error_test', '2023')
    
    expect(result.isValid).toBe(false)
    expect(result.errors[0]).toContain('Expected a number but received')
  })

  it('should handle syntax errors with specific messages', () => {
    // Test unbalanced parentheses
    const result1 = engine.calculateFormula('revenue + (expenses', 'syntax_test1', '2023')
    expect(result1.isValid).toBe(false)
    expect(result1.errors[0]).toContain('Expected RPAREN')
    
    // Test invalid characters
    const result2 = engine.calculateFormula('revenue @ expenses', 'syntax_test2', '2023')
    expect(result2.isValid).toBe(false)
    expect(result2.errors[0]).toContain('Unexpected character')
  })

  it('should validate function argument counts', () => {
    // Test function with wrong number of arguments
    const result1 = engine.calculateFormula('POWER(revenue)', 'arg_test1', '2023')
    expect(result1.isValid).toBe(false)
    expect(result1.errors[0]).toContain('POWER function requires exactly two arguments')
    
    // Test function with too many arguments
    const result2 = engine.calculateFormula('ABS(revenue, expenses)', 'arg_test2', '2023')
    expect(result2.isValid).toBe(false)
    expect(result2.errors[0]).toContain('ABS function requires exactly one argument')
  })

  it('should handle edge cases in mathematical operations', () => {
    engine.setData('very_large', '2023', 1e200)
    engine.setData('very_small', '2023', 1e-100)
    
    // Test potential overflow
    const overflowResult = engine.calculateFormula('very_large * very_large', 'overflow_test', '2023')
    expect(overflowResult.isValid).toBe(false)
    expect(overflowResult.errors[0]).toContain('resulted in Infinity')
    
    // Test underflow (should work)
    const underflowResult = engine.calculateFormula('very_small * very_small', 'underflow_test', '2023')
    expect(underflowResult.isValid).toBe(true)
    expect(underflowResult.value).toBe(1e-200)
  })

  it('should provide fallback values for recoverable errors', () => {
    engine.setData('zero_divisor', '2023', 0)
    
    // Division by zero should provide Infinity as fallback
    const result = engine.calculateFormula('100 / zero_divisor', 'fallback_test', '2023')
    expect(result.isValid).toBe(true)
    expect(result.value).toBe(Infinity)
  })

  it('should track error history and provide debugging information', () => {
    // Create multiple errors to test error tracking
    engine.calculateFormula('SQRT(-1)', 'error1', '2023')
    engine.calculateFormula('POWER(0, -1)', 'error2', '2023')
    engine.calculateFormula('unknown_var + 10', 'error3', '2023')
    
    // The error handler should have logged these errors
    // This would be tested by checking the error handler's log
    // For now, we just verify the formulas return appropriate errors
    const result1 = engine.calculateFormula('SQRT(-1)', 'error1', '2023')
    const result2 = engine.calculateFormula('POWER(0, -1)', 'error2', '2023')
    const result3 = engine.calculateFormula('unknown_var + 10', 'error3', '2023')
    
    expect(result1.isValid).toBe(false)
    expect(result2.isValid).toBe(false)
    expect(result3.isValid).toBe(false)
    
    expect(result1.errors[0]).toContain('square root of negative number')
    expect(result2.errors[0]).toContain('Cannot raise zero to a negative power')
    expect(result3.errors[0]).toContain('Missing values for: unknown_var')
  })
})