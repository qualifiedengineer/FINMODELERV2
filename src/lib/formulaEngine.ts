import { FormulaResult, CalculationStep, DataEntry } from '@/types/financial'
import { calculationCache } from './calculationCache'
import { errorHandler, ErrorType, ErrorSeverity, FinancialError } from './errorHandling'

// Token types for formula parsing
export enum TokenType {
  NUMBER = 'NUMBER',
  IDENTIFIER = 'IDENTIFIER',
  OPERATOR = 'OPERATOR',
  FUNCTION = 'FUNCTION',
  LPAREN = 'LPAREN',
  RPAREN = 'RPAREN',
  COMMA = 'COMMA',
  EOF = 'EOF'
}

export interface Token {
  type: TokenType
  value: string
  position: number
}

// AST Node types
export interface ASTNode {
  type: string
  value?: any
  left?: ASTNode
  right?: ASTNode
  args?: ASTNode[]
  name?: string
}

export class FormulaLexer {
  private input: string
  private position: number = 0
  private currentChar: string | null = null

  constructor(input: string) {
    this.input = input.replace(/\s+/g, ' ').trim()
    this.currentChar = this.input[0] || null
  }

  private advance(): void {
    this.position++
    this.currentChar = this.position < this.input.length ? this.input[this.position] : null
  }

  private skipWhitespace(): void {
    while (this.currentChar && /\s/.test(this.currentChar)) {
      this.advance()
    }
  }

  private readNumber(): string {
    let result = ''
    while (this.currentChar && /[\d.]/.test(this.currentChar)) {
      result += this.currentChar
      this.advance()
    }
    return result
  }

  private readIdentifier(): string {
    let result = ''
    while (this.currentChar && /[a-zA-Z0-9_]/.test(this.currentChar)) {
      result += this.currentChar
      this.advance()
    }
    return result
  }

  public tokenize(): Token[] {
    const tokens: Token[] = []

    while (this.currentChar !== null) {
      this.skipWhitespace()

      if (this.currentChar === null) break

      const startPos = this.position

      if (/\d/.test(this.currentChar)) {
        const number = this.readNumber()
        tokens.push({ type: TokenType.NUMBER, value: number, position: startPos })
      } else if (/[a-zA-Z_]/.test(this.currentChar)) {
        const identifier = this.readIdentifier()
        
        // Check if it's a function (followed by parentheses)
        this.skipWhitespace()
        if (this.currentChar === '(') {
          tokens.push({ type: TokenType.FUNCTION, value: identifier, position: startPos })
        } else {
          tokens.push({ type: TokenType.IDENTIFIER, value: identifier, position: startPos })
        }
      } else if (['+', '-', '*', '/', '^', '%'].includes(this.currentChar)) {
        tokens.push({ type: TokenType.OPERATOR, value: this.currentChar, position: startPos })
        this.advance()
      } else if (['>', '<', '='].includes(this.currentChar)) {
        // Handle comparison operators
        let operator = this.currentChar
        this.advance()
        
        // Handle compound operators like >=, <=, ==
        if (this.currentChar === '=') {
          operator += '='
          this.advance()
        }
        
        tokens.push({ type: TokenType.OPERATOR, value: operator, position: startPos })
      } else if (this.currentChar === '(') {
        tokens.push({ type: TokenType.LPAREN, value: '(', position: startPos })
        this.advance()
      } else if (this.currentChar === ')') {
        tokens.push({ type: TokenType.RPAREN, value: ')', position: startPos })
        this.advance()
      } else if (this.currentChar === ',') {
        tokens.push({ type: TokenType.COMMA, value: ',', position: startPos })
        this.advance()
      } else {
        throw new Error(`Unexpected character '${this.currentChar}' at position ${this.position}`)
      }
    }

    tokens.push({ type: TokenType.EOF, value: '', position: this.position })
    return tokens
  }
}

export class FormulaParser {
  private tokens: Token[]
  private currentToken: Token
  private position: number = 0

  constructor(tokens: Token[]) {
    this.tokens = tokens
    this.currentToken = tokens[0]
  }

  private advance(): void {
    this.position++
    if (this.position < this.tokens.length) {
      this.currentToken = this.tokens[this.position]
    }
  }

  private expect(tokenType: TokenType): Token {
    if (this.currentToken.type !== tokenType) {
      throw new Error(`Expected ${tokenType}, got ${this.currentToken.type} at position ${this.currentToken.position}`)
    }
    const token = this.currentToken
    this.advance()
    return token
  }

  public parse(): ASTNode {
    const result = this.parseExpression()
    if (this.currentToken.type !== TokenType.EOF) {
      throw new Error(`Unexpected token ${this.currentToken.type} at position ${this.currentToken.position}`)
    }
    return result
  }

  private parseExpression(): ASTNode {
    let node = this.parseComparison()
    return node
  }

  private parseComparison(): ASTNode {
    let node = this.parseAddition()

    while (this.currentToken.type === TokenType.OPERATOR && 
           ['>', '<', '>=', '<=', '==', '='].includes(this.currentToken.value)) {
      const operator = this.currentToken.value
      this.advance()
      const right = this.parseAddition()
      node = {
        type: 'BinaryOp',
        value: operator,
        left: node,
        right: right
      }
    }

    return node
  }

  private parseAddition(): ASTNode {
    let node = this.parseTerm()

    while (this.currentToken.type === TokenType.OPERATOR && 
           ['+', '-'].includes(this.currentToken.value)) {
      const operator = this.currentToken.value
      this.advance()
      
      // Check for consecutive operators
      if (this.currentToken.type === TokenType.OPERATOR && 
          ['+', '-', '*', '/', '%', '^'].includes(this.currentToken.value)) {
        throw new Error(`Consecutive operators not allowed: ${operator} ${this.currentToken.value} at position ${this.currentToken.position}`)
      }
      
      const right = this.parseTerm()
      node = {
        type: 'BinaryOp',
        value: operator,
        left: node,
        right: right
      }
    }

    return node
  }

  private parseTerm(): ASTNode {
    let node = this.parseFactor()

    while (this.currentToken.type === TokenType.OPERATOR && 
           ['*', '/', '%'].includes(this.currentToken.value)) {
      const operator = this.currentToken.value
      this.advance()
      
      // Check for consecutive operators
      if (this.currentToken.type === TokenType.OPERATOR && 
          ['+', '-', '*', '/', '%', '^'].includes(this.currentToken.value)) {
        throw new Error(`Consecutive operators not allowed: ${operator} ${this.currentToken.value} at position ${this.currentToken.position}`)
      }
      
      const right = this.parseFactor()
      node = {
        type: 'BinaryOp',
        value: operator,
        left: node,
        right: right
      }
    }

    return node
  }

  private parseFactor(): ASTNode {
    let node = this.parsePower()

    return node
  }

  private parsePower(): ASTNode {
    let node = this.parseUnary()

    if (this.currentToken.type === TokenType.OPERATOR && this.currentToken.value === '^') {
      this.advance()
      const right = this.parseFactor()
      node = {
        type: 'BinaryOp',
        value: '^',
        left: node,
        right: right
      }
    }

    return node
  }

  private parseUnary(): ASTNode {
    if (this.currentToken.type === TokenType.OPERATOR && 
        ['+', '-'].includes(this.currentToken.value)) {
      const operator = this.currentToken.value
      this.advance()
      const operand = this.parseUnary()
      return {
        type: 'UnaryOp',
        value: operator,
        right: operand
      }
    }

    return this.parseAtom()
  }

  private parseAtom(): ASTNode {
    if (this.currentToken.type === TokenType.NUMBER) {
      const value = parseFloat(this.currentToken.value)
      this.advance()
      return { type: 'Number', value }
    }

    if (this.currentToken.type === TokenType.IDENTIFIER) {
      const name = this.currentToken.value
      this.advance()
      return { type: 'Identifier', name }
    }

    if (this.currentToken.type === TokenType.FUNCTION) {
      const functionName = this.currentToken.value
      this.advance()
      this.expect(TokenType.LPAREN)
      
      const args: ASTNode[] = []
      if (this.currentToken.type !== TokenType.RPAREN) {
        args.push(this.parseExpression())
        while (this.currentToken.type === TokenType.COMMA) {
          this.advance()
          args.push(this.parseExpression())
        }
      }
      
      this.expect(TokenType.RPAREN)
      return { type: 'Function', name: functionName, args }
    }

    if (this.currentToken.type === TokenType.LPAREN) {
      this.advance()
      const node = this.parseExpression()
      this.expect(TokenType.RPAREN)
      return node
    }

    throw new Error(`Unexpected token ${this.currentToken.type} at position ${this.currentToken.position}`)
  }
}

export class FormulaEvaluator {
  private variables: Record<string, number>
  private functions: Record<string, (...args: number[]) => number>
  private steps: CalculationStep[] = []

  constructor(variables: Record<string, number> = {}) {
    this.variables = variables
    this.functions = this.getBuiltInFunctions()
  }

  private getBuiltInFunctions(): Record<string, (...args: number[]) => number> {
    return {
      SUM: (...args) => {
        // Handle empty arguments
        if (args.length === 0) return 0
        
        // Check for overflow potential
        const result = args.reduce((sum, val) => {
          if (!isFinite(val)) {
            throw new Error(`SUM function received invalid value: ${val}`)
          }
          return sum + val
        }, 0)
        
        if (!isFinite(result)) {
          throw new Error(`SUM function result is not finite: ${result}`)
        }
        
        return result
      },
      
      AVERAGE: (...args) => {
        if (args.length === 0) {
          throw new Error('AVERAGE function requires at least one argument')
        }
        
        const sum = args.reduce((sum, val) => {
          if (!isFinite(val)) {
            throw new Error(`AVERAGE function received invalid value: ${val}`)
          }
          return sum + val
        }, 0)
        
        const result = sum / args.length
        
        if (!isFinite(result)) {
          throw new Error(`AVERAGE function result is not finite: ${result}`)
        }
        
        return result
      },
      
      MIN: (...args) => {
        if (args.length === 0) {
          throw new Error('MIN function requires at least one argument')
        }
        
        args.forEach((val, index) => {
          if (!isFinite(val)) {
            throw new Error(`MIN function argument ${index + 1} is not a valid number: ${val}`)
          }
        })
        
        return Math.min(...args)
      },
      
      MAX: (...args) => {
        if (args.length === 0) {
          throw new Error('MAX function requires at least one argument')
        }
        
        args.forEach((val, index) => {
          if (!isFinite(val)) {
            throw new Error(`MAX function argument ${index + 1} is not a valid number: ${val}`)
          }
        })
        
        return Math.max(...args)
      },
      
      ABS: (val) => {
        if (!isFinite(val)) {
          throw new Error(`ABS function received invalid value: ${val}`)
        }
        return Math.abs(val)
      },
      
      ROUND: (val, decimals = 0) => {
        if (!isFinite(val)) {
          throw new Error(`ROUND function received invalid value: ${val}`)
        }
        if (!Number.isInteger(decimals)) {
          throw new Error(`ROUND function decimal places must be an integer: ${decimals}`)
        }
        if (decimals < -15 || decimals > 15) {
          throw new Error(`ROUND function decimal places must be between -15 and 15: ${decimals}`)
        }
        
        const multiplier = Math.pow(10, decimals)
        const result = Math.round(val * multiplier) / multiplier
        
        if (!isFinite(result)) {
          throw new Error(`ROUND function result is not finite: ${result}`)
        }
        
        return result
      },
      
      SQRT: (val) => {
        if (!isFinite(val)) {
          throw new Error(`SQRT function received invalid value: ${val}`)
        }
        if (val < 0) {
          throw new Error(`Cannot calculate square root of negative number: ${val}`)
        }
        
        const result = Math.sqrt(val)
        
        if (!isFinite(result)) {
          throw new Error(`SQRT function result is not finite: ${result}`)
        }
        
        return result
      },
      
      POWER: (base, exponent) => {
        if (!isFinite(base) || !isFinite(exponent)) {
          throw new Error(`POWER function received invalid values: base=${base}, exponent=${exponent}`)
        }
        
        // Handle special cases that would cause errors
        if (base === 0 && exponent < 0) {
          throw new Error('Cannot raise zero to a negative power (division by zero)')
        }
        
        if (base < 0 && exponent !== Math.floor(exponent)) {
          throw new Error('Cannot raise negative number to non-integer power (complex result)')
        }
        
        // Check for potential overflow before calculation
        if (Math.abs(base) > 1 && Math.abs(exponent) > 100) {
          throw new Error(`POWER function may cause overflow: ${base}^${exponent}`)
        }
        
        const result = Math.pow(base, exponent)
        
        if (!isFinite(result)) {
          throw new Error(`POWER function result is not finite: ${result}`)
        }
        
        return result
      },
      
      IF: (condition, trueValue, falseValue) => {
        if (!isFinite(trueValue) || !isFinite(falseValue)) {
          throw new Error(`IF function received invalid values: trueValue=${trueValue}, falseValue=${falseValue}`)
        }
        
        // Convert condition to boolean (0 is false, non-zero is true)
        const conditionResult = condition !== 0
        return conditionResult ? trueValue : falseValue
      },
      
      COUNT: (...args) => {
        // COUNT counts all arguments, including invalid ones
        return args.length
      },
      
      COUNTA: (...args) => {
        // COUNTA counts only finite numbers
        return args.filter(val => isFinite(val)).length
      },
      
      // Additional mathematical functions with error handling
      LOG: (val, base = Math.E) => {
        if (!isFinite(val) || !isFinite(base)) {
          throw new Error(`LOG function received invalid values: value=${val}, base=${base}`)
        }
        if (val <= 0) {
          throw new Error(`LOG function requires positive value: ${val}`)
        }
        if (base <= 0 || base === 1) {
          throw new Error(`LOG function requires positive base not equal to 1: ${base}`)
        }
        
        const result = Math.log(val) / Math.log(base)
        
        if (!isFinite(result)) {
          throw new Error(`LOG function result is not finite: ${result}`)
        }
        
        return result
      },
      
      EXP: (val) => {
        if (!isFinite(val)) {
          throw new Error(`EXP function received invalid value: ${val}`)
        }
        
        // Check for potential overflow
        if (val > 700) {
          throw new Error(`EXP function input too large (would cause overflow): ${val}`)
        }
        
        const result = Math.exp(val)
        
        if (!isFinite(result)) {
          throw new Error(`EXP function result is not finite: ${result}`)
        }
        
        return result
      }
    }
  }

  public evaluate(ast: ASTNode): number {
    this.steps = []
    const result = this.evaluateNode(ast)
    return result
  }

  public getSteps(): CalculationStep[] {
    return this.steps
  }

  private evaluateNode(node: ASTNode): number {
    switch (node.type) {
      case 'Number':
        // Validate numeric value
        if (!isFinite(node.value)) {
          const error = errorHandler.createError(
            ErrorType.INVALID_OPERATION,
            `Invalid number: ${node.value}`,
            { value: node.value }
          )
          throw new Error(error.userFriendlyMessage)
        }
        return node.value

      case 'Identifier':
        if (!(node.name! in this.variables)) {
          const error = errorHandler.createError(
            ErrorType.MISSING_DEPENDENCY,
            `Undefined variable: ${node.name}`,
            { dependency: node.name }
          )
          throw new Error(error.userFriendlyMessage)
        }
        const value = this.variables[node.name!]
        
        // Validate variable value
        if (!isFinite(value)) {
          const error = errorHandler.createError(
            ErrorType.INVALID_DATA_TYPE,
            `Invalid value for variable ${node.name}: ${value}`,
            { variable: node.name, value }
          )
          throw new Error(error.userFriendlyMessage)
        }
        
        this.addStep(`Variable ${node.name}`, node.name!, { [node.name!]: value }, value)
        return value

      case 'BinaryOp':
        const left = this.evaluateNode(node.left!)
        const right = this.evaluateNode(node.right!)
        let result: number

        // Validate operands (but allow division by zero to be handled gracefully)
        if (node.value !== '/') {
          const validation = errorHandler.validateNumericOperation(
            node.value,
            [left, right],
            { operator: node.value }
          )
          
          if (!validation.isValid) {
            throw new Error(validation.errors[0]?.userFriendlyMessage || 'Invalid operation')
          }
        }

        switch (node.value) {
          case '+':
            result = left + right
            break
          case '-':
            result = left - right
            break
          case '*':
            result = left * right
            break
          case '/':
            // Use enhanced division by zero handling
            const divisionResult = errorHandler.handleDivisionByZero(left, right, {
              operator: '/',
              formula: `${left} / ${right}`
            })
            if (divisionResult.error) {
              // Log the error but continue with safe value
              console.warn('Division by zero handled:', divisionResult.error.userFriendlyMessage)
            }
            result = divisionResult.value
            break
          case '^':
            // Validate power operation
            if (left === 0 && right < 0) {
              const error = errorHandler.createError(
                ErrorType.INVALID_OPERATION,
                'Cannot raise zero to a negative power',
                { base: left, exponent: right }
              )
              throw new Error(error.userFriendlyMessage)
            }
            if (left < 0 && right !== Math.floor(right)) {
              const error = errorHandler.createError(
                ErrorType.INVALID_OPERATION,
                'Cannot raise negative number to non-integer power',
                { base: left, exponent: right }
              )
              throw new Error(error.userFriendlyMessage)
            }
            result = Math.pow(left, right)
            break
          case '%':
            if (right === 0) {
              const error = errorHandler.createError(
                ErrorType.DIVISION_BY_ZERO,
                'Modulo by zero',
                { dividend: left, divisor: right }
              )
              throw new Error(error.userFriendlyMessage)
            }
            result = left % right
            break
          case '>':
            result = left > right ? 1 : 0
            break
          case '<':
            result = left < right ? 1 : 0
            break
          case '>=':
            result = left >= right ? 1 : 0
            break
          case '<=':
            result = left <= right ? 1 : 0
            break
          case '==':
          case '=':
            result = left === right ? 1 : 0
            break
          default:
            const error = errorHandler.createError(
              ErrorType.INVALID_FORMULA,
              `Unknown operator: ${node.value}`,
              { operator: node.value }
            )
            throw new Error(error.userFriendlyMessage)
        }

        // Validate result (but allow Infinity and NaN from division by zero)
        if (!isFinite(result) && !(node.value === '/' && (result === Infinity || result === -Infinity || isNaN(result)))) {
          const error = errorHandler.createError(
            ErrorType.INVALID_OPERATION,
            `Operation ${left} ${node.value} ${right} resulted in ${result}`,
            { left, right, operator: node.value, result }
          )
          throw new Error(error.userFriendlyMessage)
        }

        this.addStep(
          `Binary operation: ${left} ${node.value} ${right}`,
          `${left} ${node.value} ${right}`,
          { left, right },
          result
        )
        return result

      case 'UnaryOp':
        const operand = this.evaluateNode(node.right!)
        
        // Validate unary operand
        if (!isFinite(operand)) {
          const error = errorHandler.createError(
            ErrorType.INVALID_OPERATION,
            `Invalid operand for unary ${node.value}: ${operand}`,
            { operator: node.value, operand }
          )
          throw new Error(error.userFriendlyMessage)
        }
        
        const unaryResult = node.value === '-' ? -operand : operand
        this.addStep(
          `Unary operation: ${node.value}${operand}`,
          `${node.value}${operand}`,
          { operand },
          unaryResult
        )
        return unaryResult

      case 'Function':
        const functionName = node.name!.toUpperCase()
        if (!(functionName in this.functions)) {
          const error = errorHandler.createError(
            ErrorType.INVALID_FORMULA,
            `Unknown function: ${functionName}`,
            { functionName }
          )
          throw new Error(error.userFriendlyMessage)
        }

        const args = node.args!.map(arg => this.evaluateNode(arg))
        
        // Validate function arguments
        const argValidation = this.validateFunctionArgs(functionName, args)
        if (!argValidation.isValid) {
          throw new Error(argValidation.error)
        }
        
        let funcResult: number
        try {
          funcResult = this.functions[functionName](...args)
        } catch (error) {
          const funcError = errorHandler.createError(
            ErrorType.INVALID_OPERATION,
            `Function ${functionName} execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
            { functionName, args, error: error instanceof Error ? error.message : 'Unknown error' }
          )
          throw new Error(funcError.userFriendlyMessage)
        }
        
        // Validate function result
        if (!isFinite(funcResult)) {
          const error = errorHandler.createError(
            ErrorType.INVALID_OPERATION,
            `Function ${functionName} returned invalid result: ${funcResult}`,
            { functionName, args, result: funcResult }
          )
          throw new Error(error.userFriendlyMessage)
        }
        
        this.addStep(
          `Function ${functionName}(${args.join(', ')})`,
          `${functionName}(${args.join(', ')})`,
          args.reduce((acc, val, idx) => ({ ...acc, [`arg${idx + 1}`]: val }), {}),
          funcResult
        )
        return funcResult

      default:
        const error = errorHandler.createError(
          ErrorType.INVALID_FORMULA,
          `Unknown node type: ${node.type}`,
          { nodeType: node.type }
        )
        throw new Error(error.userFriendlyMessage)
    }
  }

  private validateFunctionArgs(functionName: string, args: number[]): { isValid: boolean; error?: string } {
    // Validate all arguments are finite numbers
    for (let i = 0; i < args.length; i++) {
      if (!isFinite(args[i])) {
        const error = errorHandler.createError(
          ErrorType.INVALID_OPERATION,
          `Function ${functionName} argument ${i + 1} is not a valid number: ${args[i]}`,
          { functionName, argumentIndex: i + 1, argumentValue: args[i] }
        )
        return {
          isValid: false,
          error: error.userFriendlyMessage
        }
      }
    }

    // Function-specific validations with enhanced error handling
    switch (functionName) {
      case 'AVERAGE':
        if (args.length === 0) {
          const error = errorHandler.createError(
            ErrorType.INVALID_OPERATION,
            'AVERAGE function requires at least one argument',
            { functionName, argumentCount: args.length }
          )
          return { isValid: false, error: error.userFriendlyMessage }
        }
        // Check for all zero values which would be unusual
        if (args.every(arg => arg === 0)) {
          console.warn('AVERAGE function called with all zero values - result will be zero')
        }
        break
        
      case 'SQRT':
        if (args.length !== 1) {
          const error = errorHandler.createError(
            ErrorType.INVALID_OPERATION,
            'SQRT function requires exactly one argument',
            { functionName, argumentCount: args.length, expectedCount: 1 }
          )
          return { isValid: false, error: error.userFriendlyMessage }
        }
        if (args[0] < 0) {
          const error = errorHandler.createError(
            ErrorType.INVALID_OPERATION,
            'Cannot calculate square root of negative number',
            { functionName, value: args[0] }
          )
          return { isValid: false, error: error.userFriendlyMessage }
        }
        break
        
      case 'POWER':
        if (args.length !== 2) {
          const error = errorHandler.createError(
            ErrorType.INVALID_OPERATION,
            'POWER function requires exactly two arguments (base and exponent)',
            { functionName, argumentCount: args.length, expectedCount: 2 }
          )
          return { isValid: false, error: error.userFriendlyMessage }
        }
        if (args[0] === 0 && args[1] < 0) {
          const error = errorHandler.createError(
            ErrorType.INVALID_OPERATION,
            'Cannot raise zero to a negative power (would result in division by zero)',
            { functionName, base: args[0], exponent: args[1] }
          )
          return { isValid: false, error: error.userFriendlyMessage }
        }
        if (args[0] < 0 && args[1] !== Math.floor(args[1])) {
          const error = errorHandler.createError(
            ErrorType.INVALID_OPERATION,
            'Cannot raise negative number to non-integer power (would result in complex number)',
            { functionName, base: args[0], exponent: args[1] }
          )
          return { isValid: false, error: error.userFriendlyMessage }
        }
        // Check for potential overflow
        if (Math.abs(args[0]) > 1 && Math.abs(args[1]) > 100) {
          console.warn(`POWER function may cause overflow: ${args[0]}^${args[1]}`)
        }
        break
        
      case 'ROUND':
        if (args.length < 1 || args.length > 2) {
          const error = errorHandler.createError(
            ErrorType.INVALID_OPERATION,
            'ROUND function requires 1 or 2 arguments (value and optional decimal places)',
            { functionName, argumentCount: args.length, expectedRange: '1-2' }
          )
          return { isValid: false, error: error.userFriendlyMessage }
        }
        if (args.length === 2) {
          if (!Number.isInteger(args[1])) {
            const error = errorHandler.createError(
              ErrorType.INVALID_OPERATION,
              'ROUND function decimal places must be an integer',
              { functionName, decimalPlaces: args[1] }
            )
            return { isValid: false, error: error.userFriendlyMessage }
          }
          if (args[1] < -15 || args[1] > 15) {
            const error = errorHandler.createError(
              ErrorType.OUT_OF_RANGE,
              'ROUND function decimal places must be between -15 and 15',
              { functionName, decimalPlaces: args[1], validRange: '-15 to 15' }
            )
            return { isValid: false, error: error.userFriendlyMessage }
          }
        }
        break
        
      case 'IF':
        if (args.length !== 3) {
          const error = errorHandler.createError(
            ErrorType.INVALID_OPERATION,
            'IF function requires exactly three arguments (condition, true_value, false_value)',
            { functionName, argumentCount: args.length, expectedCount: 3 }
          )
          return { isValid: false, error: error.userFriendlyMessage }
        }
        break
        
      case 'MIN':
      case 'MAX':
        if (args.length === 0) {
          const error = errorHandler.createError(
            ErrorType.INVALID_OPERATION,
            `${functionName} function requires at least one argument`,
            { functionName, argumentCount: args.length }
          )
          return { isValid: false, error: error.userFriendlyMessage }
        }
        break
        
      case 'COUNT':
      case 'COUNTA':
        // These functions can accept any number of arguments, including zero
        break
        
      case 'ABS':
        if (args.length !== 1) {
          const error = errorHandler.createError(
            ErrorType.INVALID_OPERATION,
            'ABS function requires exactly one argument',
            { functionName, argumentCount: args.length, expectedCount: 1 }
          )
          return { isValid: false, error: error.userFriendlyMessage }
        }
        break
        
      default:
        // For unknown functions, just validate argument count is reasonable
        if (args.length > 10) {
          console.warn(`Function ${functionName} called with ${args.length} arguments - this may be excessive`)
        }
        break
    }

    return { isValid: true }
  }

  private addStep(description: string, formula: string, inputs: Record<string, number>, result: number): void {
    this.steps.push({
      description,
      formula,
      inputs,
      result
    })
  }
}

export class FormulaEngine {
  private dataEntries: Record<string, Record<string, number>> = {}
  private dependencies: Record<string, Set<string>> = {}

  public setData(lineItemId: string, periodId: string, value: number): void {
    if (!this.dataEntries[lineItemId]) {
      this.dataEntries[lineItemId] = {}
    }
    this.dataEntries[lineItemId][periodId] = value
  }

  public getData(lineItemId: string, periodId: string): number | undefined {
    return this.dataEntries[lineItemId]?.[periodId]
  }

  public parseFormula(formula: string): { isValid: boolean; errors: string[]; ast?: ASTNode } {
    try {
      const lexer = new FormulaLexer(formula)
      const tokens = lexer.tokenize()
      const parser = new FormulaParser(tokens)
      const ast = parser.parse()
      
      return { isValid: true, errors: [], ast }
    } catch (error) {
      return { 
        isValid: false, 
        errors: [error instanceof Error ? error.message : 'Unknown parsing error'] 
      }
    }
  }

  public validateFormula(formula: string): { isValid: boolean; errors: string[] } {
    const parseResult = this.parseFormula(formula)
    if (!parseResult.isValid) {
      return parseResult
    }

    // Additional semantic validation
    const errors: string[] = []
    
    try {
      this.extractDependencies(parseResult.ast!)
    } catch (error) {
      errors.push(error instanceof Error ? error.message : 'Dependency validation error')
    }

    return { isValid: errors.length === 0, errors }
  }

  public calculateFormula(
    formula: string, 
    lineItemId: string, 
    periodId: string, 
    context: Record<string, number> = {}
  ): FormulaResult {
    const startTime = Date.now()
    
    // Check cache first
    const cachedResult = calculationCache.get(formula, lineItemId, periodId, context)
    if (cachedResult) {
      return cachedResult
    }
    
    try {
      const parseResult = this.parseFormula(formula)
      if (!parseResult.isValid) {
        return {
          value: 0,
          formula,
          steps: [],
          dependencies: [],
          isValid: false,
          errors: parseResult.errors,
          warnings: [],
          lastCalculated: new Date()
        }
      }

      // Extract dependencies
      const dependencies = this.extractDependencies(parseResult.ast!)
      
      // Build variable context
      const variables: Record<string, number> = { ...context }
      const missingDependencies: string[] = []

      for (const dep of dependencies) {
        const value = this.getData(dep, periodId) ?? context[dep]
        if (value !== undefined) {
          variables[dep] = value
        } else {
          missingDependencies.push(dep)
        }
      }

      if (missingDependencies.length > 0) {
        return {
          value: 0,
          formula,
          steps: [],
          dependencies: Array.from(dependencies),
          isValid: false,
          errors: [`Missing values for: ${missingDependencies.join(', ')}`],
          warnings: [],
          lastCalculated: new Date()
        }
      }

      // Evaluate the formula
      const evaluator = new FormulaEvaluator(variables)
      const result = evaluator.evaluate(parseResult.ast!)
      const steps = evaluator.getSteps()

      // Check for warnings
      const warnings: string[] = []
      if (!isFinite(result)) {
        warnings.push('Result is not a finite number')
      }
      if (Math.abs(result) > 1e12) {
        warnings.push('Result is unusually large')
      }

      const formulaResult = {
        value: result,
        formula,
        steps,
        dependencies: Array.from(dependencies),
        isValid: true,
        errors: [],
        warnings,
        lastCalculated: new Date()
      }

      // Cache the result
      calculationCache.set(formula, lineItemId, periodId, context, formulaResult)

      return formulaResult

    } catch (error) {
      return {
        value: 0,
        formula,
        steps: [],
        dependencies: [],
        isValid: false,
        errors: [error instanceof Error ? error.message : 'Calculation error'],
        warnings: [],
        lastCalculated: new Date()
      }
    }
  }

  private extractDependencies(ast: ASTNode): Set<string> {
    const dependencies = new Set<string>()

    const traverse = (node: ASTNode): void => {
      if (node.type === 'Identifier') {
        dependencies.add(node.name!)
      } else if (node.left) {
        traverse(node.left)
      }
      
      if (node.right) {
        traverse(node.right)
      }
      
      if (node.args) {
        node.args.forEach(arg => traverse(arg))
      }
    }

    traverse(ast)
    return dependencies
  }

  public detectCircularDependencies(lineItemId: string, formula: string): string[] {
    const parseResult = this.parseFormula(formula)
    if (!parseResult.isValid) {
      return []
    }

    const dependencies = this.extractDependencies(parseResult.ast!)
    const visited = new Set<string>()
    const recursionStack = new Set<string>()
    const cycles: string[] = []

    const dfs = (current: string, path: string[]): void => {
      if (recursionStack.has(current)) {
        const cycleStart = path.indexOf(current)
        cycles.push(path.slice(cycleStart).concat(current).join(' -> '))
        return
      }

      if (visited.has(current)) {
        return
      }

      visited.add(current)
      recursionStack.add(current)

      const currentDeps = this.dependencies[current] || new Set()
      for (const dep of currentDeps) {
        dfs(dep, [...path, current])
      }

      recursionStack.delete(current)
    }

    // Update dependencies for this line item
    this.dependencies[lineItemId] = dependencies

    // Check for cycles starting from this line item
    dfs(lineItemId, [])

    return cycles
  }

  public getCalculationOrder(lineItems: string[]): string[] {
    const visited = new Set<string>()
    const result: string[] = []

    const dfs = (lineItemId: string): void => {
      if (visited.has(lineItemId)) {
        return
      }

      visited.add(lineItemId)

      const deps = this.dependencies[lineItemId] || new Set()
      for (const dep of deps) {
        if (lineItems.includes(dep)) {
          dfs(dep)
        }
      }

      result.push(lineItemId)
    }

    for (const lineItemId of lineItems) {
      dfs(lineItemId)
    }

    return result
  }
}