export interface FormulaSet {
  id: string
  formulas: GeneratedFormula[]
  metadata: FormulaMetadata
  validation: FormulaValidation
}

export interface GeneratedFormula {
  lineItemId: string
  lineItemName: string
  formula: string
  dependencies: string[]
  description: string
  validation: FormulaValidationRule
  industryRelevance: number
  confidence: number
  industryStandard?: IndustryStandard
}

export interface FormulaMetadata {
  generatedAt: Date
  industry: string
  complexity: string
  totalFormulas: number
  confidence: number
  fallback?: boolean
}

export interface FormulaValidation {
  isValid: boolean
  errors: FormulaValidationError[]
  warnings: FormulaValidationWarning[]
  suggestions: FormulaValidationSuggestion[]
  completeness: number
  accuracy: number
}

export interface FormulaValidationRule {
  required: boolean
  type: 'currency' | 'percentage' | 'number' | 'date' | 'text'
  min?: number
  max?: number
  pattern?: string
}

export interface FormulaValidationError {
  type: string
  message: string
  lineItemId?: string
}

export interface FormulaValidationWarning {
  type: string
  message: string
  lineItemId?: string
}

export interface FormulaValidationSuggestion {
  type: string
  title: string
  description: string
  benefit: string
  effort: 'low' | 'medium' | 'high'
  priority: number
  autoApplicable: boolean
}

export interface IndustryStandard {
  name: string
  description: string
  target: string
}