import { OllamaService } from './OllamaService'
import { FormulaLexer, FormulaParser, FormulaEvaluator } from '@/lib/formulaEngine'

export interface FormulaGenerationRequest {
  lineItemName: string
  category: string
  subcategory?: string
  industry: string
  statementType: 'income-statement' | 'balance-sheet' | 'cash-flow-statement' | 'saas-model'
  companySize: string
  existingLineItems: LineItemDefinition[]
  context?: Record<string, any>
}

export interface LineItemDefinition {
  name: string
  displayName: string
  category: string
  subcategory?: string
  dataType: 'currency' | 'percentage' | 'number'
  isCalculated: boolean
  formula?: string
  dependencies?: string[]
  description?: string
}

export interface GeneratedFormula {
  formula: string
  explanation: string
  dependencies: string[]
  confidence: number
  alternativeFormulas: string[]
  validationRules: ValidationRule[]
  industrySpecific: boolean
  calculationMethod: 'sum' | 'calculation' | 'ratio' | 'percentage' | 'lookup' | 'complex'
  examples: string[]
}