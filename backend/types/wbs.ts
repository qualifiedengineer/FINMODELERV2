export interface WBSStructure {
  id: string
  documentType: string
  title: string
  description: string
  industry: string
  complexity: 'basic' | 'intermediate' | 'advanced'
  categories: WBSCategory[]
  metadata: WBSMetadata
  validation: WBSValidation
  version: number
  createdAt: Date
  updatedAt: Date
}

export interface WBSCategory {
  id: string
  name: string
  displayName: string
  description: string
  level: number
  parentId?: string
  children: WBSCategory[]
  lineItems: WBSLineItem[]
  order: number
  isCollapsible: boolean
  isExpanded: boolean
  categoryType: 'section' | 'subsection' | 'group'
  industrySpecific: boolean
  required: boolean
}

export interface WBSLineItem {
  id: string
  name: string
  displayName: string
  description: string
  dataType: 'currency' | 'percentage' | 'number' | 'date' | 'text'
  isCalculated: boolean
  isRequired: boolean
  category: string
  subcategory?: string
  order: number
  level: number
  formula?: string
  dependencies: string[]
  validationRules: WBSValidationRule[]
  formatting: WBSFormattingRule[]
  industryRelevance: number
  complexityLevel: 'basic' | 'intermediate' | 'advanced'
  examples?: string[]
  benchmarks?: WBSBenchmark[]
}

export interface WBSValidationRule {
  id: string
  type: 'required' | 'range' | 'format' | 'dependency' | 'custom'
  message: string
  params: Record<string, any>
  severity: 'error' | 'warning' | 'info'
}

export interface WBSFormattingRule {
  id: string
  type: 'currency' | 'percentage' | 'decimal' | 'integer' | 'date'
  decimals?: number
  showCurrency?: boolean
  currencySymbol?: string
  showPercentage?: boolean
  negativeInParentheses?: boolean
  thousandsSeparator?: boolean
}

export interface WBSBenchmark {
  industry: string
  companySize: 'startup' | 'small' | 'medium' | 'large'
  value: number
  percentile: number
  source: string
  date: Date
}

export interface WBSMetadata {
  generatedAt: Date
  generatedBy: 'ai' | 'template' | 'user'
  industry: string
  documentType: string
  complexity: string
  estimatedCompletionTime: number
  totalLineItems: number
  calculatedFields: number
  requiredFields: number
  confidence: number
  templateUsed?: string
  customizations: WBSCustomization[]
}

export interface WBSCustomization {
  id: string
  type: 'added' | 'removed' | 'modified' | 'reordered'
  target: 'category' | 'lineItem' | 'formula'
  targetId: string
  description: string
  timestamp: Date
  userId?: string
}

export interface WBSValidation {
  isValid: boolean
  errors: WBSValidationError[]
  warnings: WBSValidationWarning[]
  suggestions: WBSValidationSuggestion[]
  completeness: number
  consistency: number
  industryAlignment: number
}

export interface WBSValidationError {
  id: string
  type: 'structure' | 'formula' | 'dependency' | 'data'
  severity: 'critical' | 'major' | 'minor'
  message: string
  location: {
    categoryId?: string
    lineItemId?: string
    path: string
  }
  suggestedFix?: string
}

export interface WBSValidationWarning {
  id: string
  type: 'best_practice' | 'industry_standard' | 'optimization'
  message: string
  location: {
    categoryId?: string
    lineItemId?: string
    path: string
  }
  impact: 'low' | 'medium' | 'high'
  recommendation?: string
}

export interface WBSValidationSuggestion {
  id: string
  type: 'add_item' | 'modify_formula' | 'restructure' | 'optimize'
  title: string
  description: string
  benefit: string
  effort: 'low' | 'medium' | 'high'
  priority: number
  autoApplicable: boolean
}