import { FieldType, FieldTypeDetectionResult } from '../types/import-export'

/**
 * Detects the field type of a column based on its values
 */
export function detectFieldType(values: any[], columnName?: string): FieldTypeDetectionResult {
  const nonEmptyValues = values.filter(v => v !== null && v !== undefined && v !== '')
  
  if (nonEmptyValues.length === 0) {
    return {
      type: 'text',
      confidence: 0.1,
      samples: [],
      patterns: [],
      reasoning: 'No non-empty values found'
    }
  }

  const samples = nonEmptyValues.slice(0, 10) // Take first 10 samples for analysis
  
  // Test for different types in order of specificity
  const typeTests = [
    testForDate,
    testForCurrency,
    testForPercentage,
    testForDecimal,
    testForInteger,
    testForText
  ]

  for (const test of typeTests) {
    const result = test(nonEmptyValues, samples, columnName)
    if (result.confidence > 0.7) {
      return result
    }
  }

  // If no type has high confidence, return the best match
  const results = typeTests.map(test => test(nonEmptyValues, samples, columnName))
  return results.reduce((best, current) => 
    current.confidence > best.confidence ? current : best
  )
}

function testForDate(values: any[], samples: any[], columnName?: string): FieldTypeDetectionResult {
  let dateCount = 0
  const patterns: string[] = []
  
  for (const value of values) {
    const str = String(value).trim()
    
    // Test various date patterns
    const datePatterns = [
      /^\d{4}-\d{2}-\d{2}$/, // YYYY-MM-DD
      /^\d{2}\/\d{2}\/\d{4}$/, // MM/DD/YYYY
      /^\d{2}-\d{2}-\d{4}$/, // MM-DD-YYYY
      /^\d{1,2}\/\d{1,2}\/\d{2,4}$/, // M/D/YY or MM/DD/YYYY
      /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{4}$/, // Mon YYYY
      /^\d{4}$/ // Just year
    ]
    
    const isDate = datePatterns.some(pattern => {
      if (pattern.test(str)) {
        patterns.push(pattern.source)
        return true
      }
      return false
    }) || !isNaN(Date.parse(str))
    
    if (isDate) dateCount++
  }
  
  const confidence = dateCount / values.length
  const nameBonus = columnName && /date|time|period|year|month|day/i.test(columnName) ? 0.2 : 0
  
  return {
    type: 'date',
    confidence: Math.min(confidence + nameBonus, 1),
    samples,
    patterns: [...new Set(patterns)],
    reasoning: `${dateCount}/${values.length} values match date patterns`
  }
}

function testForCurrency(values: any[], samples: any[], columnName?: string): FieldTypeDetectionResult {
  let currencyCount = 0
  const patterns: string[] = []
  
  for (const value of values) {
    const str = String(value).trim()
    
    // Test currency patterns
    const currencyPatterns = [
      /^\$[\d,]+\.?\d*$/, // $1,234.56
      /^[\d,]+\.?\d*\s*USD$/, // 1234.56 USD
      /^\(?\$[\d,]+\.?\d*\)?$/, // ($1,234.56) for negatives
      /^-?\$[\d,]+\.?\d*$/, // -$1,234.56
    ]
    
    const isCurrency = currencyPatterns.some(pattern => {
      if (pattern.test(str)) {
        patterns.push(pattern.source)
        return true
      }
      return false
    })
    
    if (isCurrency) currencyCount++
  }
  
  const confidence = currencyCount / values.length
  const nameBonus = columnName && /revenue|cost|expense|price|amount|total|balance|cash|income|profit|loss/i.test(columnName) ? 0.3 : 0
  
  return {
    type: 'currency',
    confidence: Math.min(confidence + nameBonus, 1),
    samples,
    patterns: [...new Set(patterns)],
    reasoning: `${currencyCount}/${values.length} values match currency patterns`
  }
}

function testForPercentage(values: any[], samples: any[], columnName?: string): FieldTypeDetectionResult {
  let percentageCount = 0
  const patterns: string[] = []
  
  for (const value of values) {
    const str = String(value).trim()
    
    // Test percentage patterns
    const percentagePatterns = [
      /^\d+\.?\d*%$/, // 25.5%
      /^-?\d+\.?\d*%$/, // -25.5%
      /^0\.\d+$/, // 0.255 (decimal percentage)
    ]
    
    const isPercentage = percentagePatterns.some(pattern => {
      if (pattern.test(str)) {
        patterns.push(pattern.source)
        return true
      }
      return false
    })
    
    if (isPercentage) percentageCount++
  }
  
  const confidence = percentageCount / values.length
  const nameBonus = columnName && /rate|percent|growth|margin|ratio|tax/i.test(columnName) ? 0.2 : 0
  
  return {
    type: 'percentage',
    confidence: Math.min(confidence + nameBonus, 1),
    samples,
    patterns: [...new Set(patterns)],
    reasoning: `${percentageCount}/${values.length} values match percentage patterns`
  }
}

function testForDecimal(values: any[], samples: any[], columnName?: string): FieldTypeDetectionResult {
  let decimalCount = 0
  const patterns: string[] = []
  
  for (const value of values) {
    const str = String(value).trim()
    
    // Test decimal patterns
    const decimalPatterns = [
      /^-?\d+\.\d+$/, // 123.45
      /^-?\d{1,3}(,\d{3})*\.\d+$/, // 1,234.56
    ]
    
    const isDecimal = decimalPatterns.some(pattern => {
      if (pattern.test(str)) {
        patterns.push(pattern.source)
        return true
      }
      return false
    }) || (!isNaN(parseFloat(str)) && str.includes('.'))
    
    if (isDecimal) decimalCount++
  }
  
  const confidence = decimalCount / values.length
  
  return {
    type: 'decimal',
    confidence,
    samples,
    patterns: [...new Set(patterns)],
    reasoning: `${decimalCount}/${values.length} values are decimal numbers`
  }
}

function testForInteger(values: any[], samples: any[], columnName?: string): FieldTypeDetectionResult {
  let integerCount = 0
  const patterns: string[] = []
  
  for (const value of values) {
    const str = String(value).trim()
    
    // Test integer patterns
    const integerPatterns = [
      /^-?\d+$/, // 123
      /^-?\d{1,3}(,\d{3})*$/, // 1,234
    ]
    
    const isInteger = integerPatterns.some(pattern => {
      if (pattern.test(str)) {
        patterns.push(pattern.source)
        return true
      }
      return false
    }) || (!isNaN(parseInt(str)) && !str.includes('.'))
    
    if (isInteger) integerCount++
  }
  
  const confidence = integerCount / values.length
  
  return {
    type: 'integer',
    confidence,
    samples,
    patterns: [...new Set(patterns)],
    reasoning: `${integerCount}/${values.length} values are integers`
  }
}

function testForText(values: any[], samples: any[], columnName?: string): FieldTypeDetectionResult {
  // Text is the fallback type
  return {
    type: 'text',
    confidence: 0.5,
    samples,
    patterns: ['.*'],
    reasoning: 'Default text type for non-numeric data'
  }
}

/**
 * Converts a value to the specified field type
 */
export function convertToFieldType(value: any, targetType: FieldType): any {
  if (value === null || value === undefined || value === '') {
    return null
  }

  const str = String(value).trim()

  switch (targetType) {
    case 'date':
      const date = new Date(str)
      return isNaN(date.getTime()) ? null : date
    
    case 'currency':
      // Remove currency symbols and parse as number
      const currencyValue = str.replace(/[$,\(\)]/g, '').replace(/USD|EUR|GBP/gi, '').trim()
      const isNegative = str.includes('(') || str.startsWith('-')
      const parsed = parseFloat(currencyValue)
      return isNaN(parsed) ? null : (isNegative ? -Math.abs(parsed) : parsed)
    
    case 'percentage':
      if (str.includes('%')) {
        return parseFloat(str.replace('%', '')) / 100
      }
      const num = parseFloat(str)
      return isNaN(num) ? null : (num > 1 ? num / 100 : num)
    
    case 'decimal':
      const decimal = parseFloat(str.replace(/,/g, ''))
      return isNaN(decimal) ? null : decimal
    
    case 'integer':
      const integer = parseInt(str.replace(/,/g, ''))
      return isNaN(integer) ? null : integer
    
    case 'text':
    default:
      return str
  }
}