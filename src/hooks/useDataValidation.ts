// Custom hook for data validation functionality

import { useState, useEffect, useCallback, useMemo } from 'react'
import { dataValidationService, DataQualityReport, DataQualityIssue } from '@/lib/dataValidation'
import { FinancialModel, DataEntry, LineItem } from '@/types/financial'
import { ValidationResult } from '@/lib/errorHandling'

export interface UseDataValidationOptions {
  autoValidate?: boolean
  validateOnChange?: boolean
  debounceMs?: number
}

export interface UseDataValidationReturn {
  // Validation state
  isValidating: boolean
  qualityReport: DataQualityReport | null
  validationErrors: ValidationResult[]
  
  // Validation methods
  validateModel: (model: FinancialModel) => Promise<DataQualityReport>
  validateEntry: (entry: DataEntry, lineItem: LineItem, allEntries?: DataEntry[]) => ValidationResult
  clearValidation: () => void
  
  // Quality metrics
  overallScore: number
  completeness: number
  accuracy: number
  consistency: number
  validity: number
  
  // Issues management
  criticalIssues: DataQualityIssue[]
  highPriorityIssues: DataQualityIssue[]
  allIssues: DataQualityIssue[]
  
  // Configuration
  updateValidationConfig: (config: any) => void
}

export const useDataValidation = (
  model?: FinancialModel,
  options: UseDataValidationOptions = {}
): UseDataValidationReturn => {
  const {
    autoValidate = true,
    validateOnChange = true,
    debounceMs = 500
  } = options

  // State
  const [isValidating, setIsValidating] = useState(false)
  const [qualityReport, setQualityReport] = useState<DataQualityReport | null>(null)
  const [validationErrors, setValidationErrors] = useState<ValidationResult[]>([])
  const [debounceTimer, setDebounceTimer] = useState<NodeJS.Timeout | null>(null)

  // Validate entire model
  const validateModel = useCallback(async (targetModel: FinancialModel): Promise<DataQualityReport> => {
    setIsValidating(true)
    
    try {
      const report = dataValidationService.generateDataQualityReport(targetModel)
      setQualityReport(report)
      return report
    } catch (error) {
      console.error('Error validating model:', error)
      throw error
    } finally {
      setIsValidating(false)
    }
  }, [])

  // Validate individual data entry
  const validateEntry = useCallback((
    entry: DataEntry,
    lineItem: LineItem,
    allEntries: DataEntry[] = []
  ): ValidationResult => {
    const periods = model?.config.periods || []
    return dataValidationService.validateDataEntry(entry, lineItem, allEntries, periods)
  }, [model])

  // Clear validation state
  const clearValidation = useCallback(() => {
    setQualityReport(null)
    setValidationErrors([])
  }, [])

  // Update validation configuration
  const updateValidationConfig = useCallback((config: any) => {
    // Update the validation service configuration
    if (config.numericRanges) {
      Object.entries(config.numericRanges).forEach(([key, rule]) => {
        dataValidationService.setNumericRangeRule(key, rule as any)
      })
    }
    
    if (config.dataTypes) {
      Object.entries(config.dataTypes).forEach(([key, rule]) => {
        dataValidationService.setDataTypeRule(key, rule as any)
      })
    }
    
    if (config.outlierDetection) {
      dataValidationService.updateOutlierDetectionConfig(config.outlierDetection)
    }
    
    if (config.requiredFields) {
      config.requiredFields.forEach((fieldId: string) => {
        dataValidationService.addRequiredField(fieldId)
      })
    }
    
    // Re-validate if model exists
    if (model && autoValidate) {
      validateModel(model)
    }
  }, [model, autoValidate, validateModel])

  // Auto-validate when model changes
  useEffect(() => {
    if (!model || !autoValidate) return

    const performValidation = () => {
      validateModel(model).catch(console.error)
    }

    if (validateOnChange && debounceMs > 0) {
      // Clear existing timer
      if (debounceTimer) {
        clearTimeout(debounceTimer)
      }
      
      // Set new timer
      const timer = setTimeout(performValidation, debounceMs)
      setDebounceTimer(timer)
      
      return () => {
        clearTimeout(timer)
      }
    } else {
      performValidation()
    }
  }, [model, autoValidate, validateOnChange, debounceMs, validateModel])

  // Cleanup debounce timer
  useEffect(() => {
    return () => {
      if (debounceTimer) {
        clearTimeout(debounceTimer)
      }
    }
  }, [debounceTimer])

  // Computed values
  const overallScore = useMemo(() => qualityReport?.overallScore || 0, [qualityReport])
  const completeness = useMemo(() => qualityReport?.completeness || 0, [qualityReport])
  const accuracy = useMemo(() => qualityReport?.accuracy || 0, [qualityReport])
  const consistency = useMemo(() => qualityReport?.consistency || 0, [qualityReport])
  const validity = useMemo(() => qualityReport?.validity || 0, [qualityReport])

  // Issues by priority
  const criticalIssues = useMemo(() => 
    qualityReport?.issues.filter(issue => issue.severity === 'critical') || []
  , [qualityReport])

  const highPriorityIssues = useMemo(() => 
    qualityReport?.issues.filter(issue => issue.severity === 'high') || []
  , [qualityReport])

  const allIssues = useMemo(() => qualityReport?.issues || [], [qualityReport])

  return {
    // Validation state
    isValidating,
    qualityReport,
    validationErrors,
    
    // Validation methods
    validateModel,
    validateEntry,
    clearValidation,
    
    // Quality metrics
    overallScore,
    completeness,
    accuracy,
    consistency,
    validity,
    
    // Issues management
    criticalIssues,
    highPriorityIssues,
    allIssues,
    
    // Configuration
    updateValidationConfig
  }
}

// Hook for validating individual fields in real-time
export const useFieldValidation = (
  entry: DataEntry | null,
  lineItem: LineItem | null,
  allEntries: DataEntry[] = []
) => {
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null)
  const [isValidating, setIsValidating] = useState(false)

  const validateField = useCallback(async () => {
    if (!entry || !lineItem) {
      setValidationResult(null)
      return
    }

    setIsValidating(true)
    
    try {
      const result = dataValidationService.validateDataEntry(entry, lineItem, allEntries)
      setValidationResult(result)
    } catch (error) {
      console.error('Error validating field:', error)
      setValidationResult({
        isValid: false,
        errors: [],
        warnings: [],
        suggestions: [],
        dataQualityScore: 0
      })
    } finally {
      setIsValidating(false)
    }
  }, [entry, lineItem, allEntries])

  useEffect(() => {
    validateField()
  }, [validateField])

  return {
    validationResult,
    isValidating,
    isValid: validationResult?.isValid ?? true,
    errors: validationResult?.errors ?? [],
    warnings: validationResult?.warnings ?? [],
    dataQualityScore: validationResult?.dataQualityScore ?? 100
  }
}

// Hook for batch validation of multiple entries
export const useBatchValidation = () => {
  const [isValidating, setIsValidating] = useState(false)
  const [results, setResults] = useState<Map<string, ValidationResult>>(new Map())

  const validateBatch = useCallback(async (
    entries: Array<{ entry: DataEntry; lineItem: LineItem }>,
    allEntries: DataEntry[] = []
  ) => {
    setIsValidating(true)
    const newResults = new Map<string, ValidationResult>()

    try {
      for (const { entry, lineItem } of entries) {
        const result = dataValidationService.validateDataEntry(entry, lineItem, allEntries)
        newResults.set(entry.id, result)
      }
      
      setResults(newResults)
    } catch (error) {
      console.error('Error in batch validation:', error)
    } finally {
      setIsValidating(false)
    }
  }, [])

  const getValidationResult = useCallback((entryId: string) => {
    return results.get(entryId)
  }, [results])

  const clearResults = useCallback(() => {
    setResults(new Map())
  }, [])

  return {
    isValidating,
    validateBatch,
    getValidationResult,
    clearResults,
    totalValidated: results.size,
    validEntries: Array.from(results.values()).filter(r => r.isValid).length,
    invalidEntries: Array.from(results.values()).filter(r => !r.isValid).length
  }
}