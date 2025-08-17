import { describe, it, expect } from 'vitest'
import { ValidationUtils } from '../validation'
import { ModelConfig, LineItem, DataEntry, CustomFunction } from '@/types/financial'

describe('ValidationUtils', () => {
  describe('validateModelConfig', () => {
    it('should validate a complete model config', () => {
      const config: Partial<ModelConfig> = {
        name: 'Test Model',
        timePeriod: 'YoY',
        outputType: 'IncomeStatement',
        periods: [
          {
            id: '1',
            label: '2023',
            startDate: new Date('2023-01-01'),
            endDate: new Date('2023-12-31'),
            type: 'actual',
            sortOrder: 1
          }
        ]
      }

      const result = ValidationUtils.validateModelConfig(config)
      expect(result.isValid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    it('should require model name', () => {
      const config: Partial<ModelConfig> = {
        timePeriod: 'YoY',
        outputType: 'IncomeStatement'
      }

      const result = ValidationUtils.validateModelConfig(config)
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.field === 'name')).toBe(true)
    })

    it('should validate time period type', () => {
      const config: Partial<ModelConfig> = {
        name: 'Test Model',
        timePeriod: 'Invalid' as any,
        outputType: 'IncomeStatement'
      }

      const result = ValidationUtils.validateModelConfig(config)
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.field === 'timePeriod')).toBe(true)
    })

    it('should validate period date ranges', () => {
      const config: Partial<ModelConfig> = {
        name: 'Test Model',
        timePeriod: 'YoY',
        outputType: 'IncomeStatement',
        periods: [
          {
            id: '1',
            label: '2023',
            startDate: new Date('2023-12-31'),
            endDate: new Date('2023-01-01'), // End before start
            type: 'actual',
            sortOrder: 1
          }
        ]
      }

      const result = ValidationUtils.validateModelConfig(config)
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.field.includes('dates'))).toBe(true)
    })
  })

  describe('validateLineItem', () => {
    it('should validate a complete line item', () => {
      const lineItem: Partial<LineItem> = {
        name: 'revenue',
        displayName: 'Revenue',
        category: 'Income',
        dataType: 'currency',
        isCustom: false,
        isCalculated: false,
        isRequired: true,
        description: 'Total revenue',
        dependencies: [],
        sortOrder: 1
      }

      const result = ValidationUtils.validateLineItem(lineItem)
      expect(result.isValid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    it('should require line item name', () => {
      const lineItem: Partial<LineItem> = {
        displayName: 'Revenue',
        category: 'Income',
        dataType: 'currency'
      }

      const result = ValidationUtils.validateLineItem(lineItem)
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.field === 'name')).toBe(true)
    })

    it('should validate formula syntax', () => {
      const lineItem: Partial<LineItem> = {
        name: 'gross_profit',
        displayName: 'Gross Profit',
        category: 'Calculated',
        dataType: 'currency',
        formula: 'revenue - (' // Invalid formula with unmatched parentheses
      }

      const result = ValidationUtils.validateLineItem(lineItem)
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.field === 'formula')).toBe(true)
    })

    it('should validate data type', () => {
      const lineItem: Partial<LineItem> = {
        name: 'revenue',
        displayName: 'Revenue',
        category: 'Income',
        dataType: 'invalid' as any
      }

      const result = ValidationUtils.validateLineItem(lineItem)
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.field === 'dataType')).toBe(true)
    })

    it('should validate formatting decimals range', () => {
      const lineItem: Partial<LineItem> = {
        name: 'revenue',
        displayName: 'Revenue',
        category: 'Income',
        dataType: 'currency',
        formatting: {
          decimals: 15, // Too many decimals
          showCurrency: true,
          showPercentage: false,
          negativeInParentheses: false
        }
      }

      const result = ValidationUtils.validateLineItem(lineItem)
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.field === 'formatting.decimals')).toBe(true)
    })
  })

  describe('validateDataEntry', () => {
    it('should validate a complete data entry', () => {
      const entry: Partial<DataEntry> = {
        lineItemId: 'revenue',
        periodId: '2023',
        value: 100000,
        type: 'actual',
        confidence: 0.95,
        notes: 'Audited figure'
      }

      const result = ValidationUtils.validateDataEntry(entry)
      expect(result.isValid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    it('should require line item ID', () => {
      const entry: Partial<DataEntry> = {
        periodId: '2023',
        value: 100000,
        type: 'actual'
      }

      const result = ValidationUtils.validateDataEntry(entry)
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.field === 'lineItemId')).toBe(true)
    })

    it('should validate numeric value', () => {
      const entry: Partial<DataEntry> = {
        lineItemId: 'revenue',
        periodId: '2023',
        value: NaN,
        type: 'actual'
      }

      const result = ValidationUtils.validateDataEntry(entry)
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.field === 'value')).toBe(true)
    })

    it('should validate confidence range', () => {
      const entry: Partial<DataEntry> = {
        lineItemId: 'revenue',
        periodId: '2023',
        value: 100000,
        type: 'forecast',
        confidence: 1.5 // Invalid confidence > 1
      }

      const result = ValidationUtils.validateDataEntry(entry)
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.field === 'confidence')).toBe(true)
    })

    it('should warn about unusually large values', () => {
      const entry: Partial<DataEntry> = {
        lineItemId: 'revenue',
        periodId: '2023',
        value: 1e15, // Very large value
        type: 'actual'
      }

      const result = ValidationUtils.validateDataEntry(entry)
      expect(result.isValid).toBe(true)
      expect(result.warnings.length).toBeGreaterThan(0)
      expect(result.warnings.some(w => w.id === 'large-value')).toBe(true)
    })
  })

  describe('validateCustomFunction', () => {
    it('should validate a complete custom function', () => {
      const func: Partial<CustomFunction> = {
        name: 'growth_rate',
        displayName: 'Growth Rate',
        formula: '(current - previous) / previous * 100',
        description: 'Calculate percentage growth rate',
        category: 'Financial',
        parameters: [
          {
            name: 'current',
            type: 'number',
            description: 'Current period value',
            isRequired: true,
            validation: { allowNegative: true }
          },
          {
            name: 'previous',
            type: 'number',
            description: 'Previous period value',
            isRequired: true,
            validation: { allowNegative: true }
          }
        ]
      }

      const result = ValidationUtils.validateCustomFunction(func)
      expect(result.isValid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    it('should require function name', () => {
      const func: Partial<CustomFunction> = {
        displayName: 'Growth Rate',
        formula: '(current - previous) / previous * 100'
      }

      const result = ValidationUtils.validateCustomFunction(func)
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.field === 'name')).toBe(true)
    })

    it('should validate function name format', () => {
      const func: Partial<CustomFunction> = {
        name: '123invalid', // Cannot start with number
        displayName: 'Growth Rate',
        formula: '(current - previous) / previous * 100'
      }

      const result = ValidationUtils.validateCustomFunction(func)
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.field === 'name')).toBe(true)
    })

    it('should validate parameter validation ranges', () => {
      const func: Partial<CustomFunction> = {
        name: 'test_func',
        displayName: 'Test Function',
        formula: 'param1 + param2',
        parameters: [
          {
            name: 'param1',
            type: 'number',
            description: 'Parameter 1',
            isRequired: true,
            validation: {
              min: 100,
              max: 50, // Invalid: min > max
              allowNegative: false
            }
          }
        ]
      }

      const result = ValidationUtils.validateCustomFunction(func)
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.field.includes('validation'))).toBe(true)
    })
  })

  describe('validateFormula', () => {
    it('should validate correct formulas', () => {
      const formulas = [
        'revenue - expenses',
        '(current - previous) / previous * 100',
        'SUM(revenue, other_income)',
        'IF(revenue > 0, revenue * 0.1, 0)'
      ]

      formulas.forEach(formula => {
        const result = ValidationUtils.validateFormula(formula)
        expect(result.isValid).toBe(true)
      })
    })

    it('should detect mismatched parentheses', () => {
      const result = ValidationUtils.validateFormula('(revenue + expenses')
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.includes('parentheses'))).toBe(true)
    })

    it('should detect empty parentheses', () => {
      const result = ValidationUtils.validateFormula('revenue + ()')
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.includes('Empty parentheses'))).toBe(true)
    })

    it('should detect consecutive operators', () => {
      const result = ValidationUtils.validateFormula('revenue ++ expenses')
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.includes('Consecutive operators'))).toBe(true)
    })
  })

  describe('batch validation', () => {
    it('should validate multiple line items', () => {
      const lineItems: Partial<LineItem>[] = [
        {
          name: 'revenue',
          displayName: 'Revenue',
          category: 'Income',
          dataType: 'currency'
        },
        {
          name: 'expenses',
          displayName: 'Expenses',
          category: 'Expenses',
          dataType: 'currency'
        }
      ]

      const result = ValidationUtils.validateLineItems(lineItems)
      expect(result.isValid).toBe(true)
    })

    it('should detect duplicate line item names', () => {
      const lineItems: Partial<LineItem>[] = [
        {
          name: 'revenue',
          displayName: 'Revenue',
          category: 'Income',
          dataType: 'currency'
        },
        {
          name: 'revenue', // Duplicate name
          displayName: 'Other Revenue',
          category: 'Income',
          dataType: 'currency'
        }
      ]

      const result = ValidationUtils.validateLineItems(lineItems)
      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.message.includes('Duplicate'))).toBe(true)
    })
  })
})