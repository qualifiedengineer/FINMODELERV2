// Comprehensive tests for data validation and quality checks

import { describe, it, expect, beforeEach } from 'vitest'
import { DataValidationService } from '../dataValidation'
import { DataEntry, LineItem, TimePeriod, FinancialModel } from '@/types/financial'
import { ErrorType, ErrorSeverity } from '../errorHandling'

describe('DataValidationService', () => {
  let validationService: DataValidationService
  let mockLineItem: LineItem
  let mockDataEntry: DataEntry
  let mockTimePeriods: TimePeriod[]

  beforeEach(() => {
    validationService = new DataValidationService({
      outlierDetection: {
        method: 'zscore',
        threshold: 2,
        minDataPoints: 3
      },
      crossPeriodValidation: true,
      businessRuleValidation: true
    })

    mockLineItem = {
      id: 'li1',
      name: 'Revenue',
      displayName: 'Total Revenue',
      category: 'Income',
      isCustom: false,
      description: 'Total revenue from sales',
      dataType: 'currency',
      dependencies: [],
      isCalculated: false,
      isRequired: true,
      sortOrder: 1,
      formatting: {
        decimals: 2,
        showCurrency: true,
        showPercentage: false,
        negativeInParentheses: false
      }
    }

    mockDataEntry = {
      id: 'de1',
      lineItemId: 'li1',
      periodId: 'p1',
      value: 100000,
      type: 'actual',
      lastModified: new Date(),
      isLocked: false
    }

    mockTimePeriods = [
      {
        id: 'p1',
        label: 'Q1 2024',
        startDate: new Date('2024-01-01'),
        endDate: new Date('2024-03-31'),
        type: 'actual',
        sortOrder: 1
      },
      {
        id: 'p2',
        label: 'Q2 2024',
        startDate: new Date('2024-04-01'),
        endDate: new Date('2024-06-30'),
        type: 'actual',
        sortOrder: 2
      }
    ]
  }) 
 describe('validateDataEntry', () => {
    it('should validate a correct data entry', () => {
      const result = validationService.validateDataEntry(
        mockDataEntry,
        mockLineItem,
        [],
        mockTimePeriods
      )

      expect(result.isValid).toBe(true)
      expect(result.errors).toHaveLength(0)
      expect(result.dataQualityScore).toBeGreaterThan(90)
    })

    it('should detect invalid data types', () => {
      const invalidEntry = {
        ...mockDataEntry,
        value: 'not a number' as any
      }

      const result = validationService.validateDataEntry(
        invalidEntry,
        mockLineItem,
        [],
        mockTimePeriods
      )

      expect(result.isValid).toBe(false)
      expect(result.errors.length).toBeGreaterThan(0)
      expect(result.errors.some(e => e.type === ErrorType.INVALID_DATA_TYPE)).toBe(true)
    })

    it('should detect missing required fields', () => {
      const missingEntry = {
        ...mockDataEntry,
        value: null as any
      }

      const result = validationService.validateDataEntry(
        missingEntry,
        mockLineItem,
        [],
        mockTimePeriods
      )

      expect(result.isValid).toBe(false)
      expect(result.errors).toHaveLength(1)
      expect(result.errors[0].type).toBe(ErrorType.REQUIRED_FIELD_MISSING)
    })

    it('should allow null values for optional fields', () => {
      const optionalLineItem = {
        ...mockLineItem,
        isRequired: false
      }

      const nullEntry = {
        ...mockDataEntry,
        value: null as any
      }

      const result = validationService.validateDataEntry(
        nullEntry,
        optionalLineItem,
        [],
        mockTimePeriods
      )

      expect(result.isValid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })
  })

  describe('validateNumericRange', () => {
    it('should validate values within acceptable range', () => {
      const result = validationService.validateNumericRange(mockDataEntry, mockLineItem)

      expect(result.isValid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    it('should detect negative revenue values', () => {
      validationService.setNumericRangeRule('li1', {
        allowNegative: false,
        allowZero: true,
        min: 0
      })

      const negativeEntry = {
        ...mockDataEntry,
        value: -50000
      }

      const result = validationService.validateNumericRange(negativeEntry, mockLineItem)

      expect(result.isValid).toBe(false)
      expect(result.errors.length).toBeGreaterThan(0)
      expect(result.errors.some(e => e.type === ErrorType.INVALID_DATA_TYPE)).toBe(true)
    })

    it('should detect values outside specified range', () => {
      validationService.setNumericRangeRule('li1', {
        allowNegative: true,
        allowZero: true,
        min: 0,
        max: 50000
      })

      const outOfRangeEntry = {
        ...mockDataEntry,
        value: 100000
      }

      const result = validationService.validateNumericRange(outOfRangeEntry, mockLineItem)

      expect(result.isValid).toBe(false)
      expect(result.errors.some(e => e.type === ErrorType.OUT_OF_RANGE)).toBe(true)
    })
  })
})