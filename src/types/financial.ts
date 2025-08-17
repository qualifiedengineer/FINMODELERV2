// Core financial data types and interfaces

export type TimePeriodType = 'YoY' | 'MoM' | 'QoQ' | 'WoW'
export type DataType = 'currency' | 'percentage' | 'number'
export type EntryType = 'forecast' | 'actual'
export type OutputType = 
  | 'IncomeStatement' 
  | 'BalanceSheet' 
  | 'CashFlow' 
  | 'Custom' 
  | 'BreakEven' 
  | 'Forecasting' 
  | 'CapEx' 
  | 'WorkingCapital' 
  | 'Depreciation' 
  | 'TaxPlanning' 
  | 'LoanAmortization'

export interface TimePeriod {
  id: string
  label: string
  startDate: string
  endDate: string
  type: EntryType
  sortOrder: number
}

export interface ModelConfig {
  id: string
  name: string
  description?: string
  timePeriod: TimePeriodType
  outputType: OutputType
  periods: TimePeriod[]
  createdAt: string
  updatedAt: string
  version: number
}

export interface LineItem {
  id: string
  name: string
  displayName: string
  category: string
  subcategory?: string
  isCustom: boolean
  formula?: string
  description: string
  dataType: DataType
  dependencies: string[]
  isCalculated: boolean
  isRequired: boolean
  sortOrder: number
  formatting?: {
    decimals: number
    showCurrency: boolean
    showPercentage: boolean
    negativeInParentheses: boolean
  }
}

export interface DataEntry {
  id: string
  lineItemId: string
  periodId: string
  value: number
  type: EntryType
  confidence?: number
  notes?: string
  source?: string
  lastModified: string
  modifiedBy?: string
  isLocked: boolean
}

export interface CalculationStep {
  description: string
  formula: string
  inputs: Record<string, number>
  result: number
  intermediateResults?: Record<string, number>
}

export interface FormulaResult {
  value: number
  formula: string
  steps: CalculationStep[]
  dependencies: string[]
  isValid: boolean
  errors: string[]
  warnings: string[]
  lastCalculated: Date
}

export interface CustomFunction {
  id: string
  name: string
  displayName: string
  formula: string
  description: string
  parameters: FunctionParameter[]
  examples: CalculationExample[]
  category: string
  isBuiltIn: boolean
  createdAt: Date
  updatedAt: Date
}

export interface FunctionParameter {
  name: string
  type: DataType
  description: string
  isRequired: boolean
  defaultValue?: number
  validation?: {
    min?: number
    max?: number
    allowNegative: boolean
  }
}

export interface CalculationExample {
  description: string
  inputs: Record<string, number>
  formula: string
  result: number
  steps: string[]
  explanation: string
}

export interface FinancialModel {
  id: string
  config: ModelConfig
  lineItems: LineItem[]
  data: DataEntry[]
  customFunctions: CustomFunction[]
  calculationResults: Record<string, FormulaResult>
  analysis?: AnalysisResult
  metadata: ModelMetadata
}

export interface ModelMetadata {
  totalDataPoints: number
  lastCalculated?: Date
  calculationTime?: number
  dataQualityScore?: number
  completenessPercentage: number
  hasErrors: boolean
  hasWarnings: boolean
}

export interface AnalysisResult {
  ratios: FinancialRatio[]
  trends: TrendAnalysis[]
  variances: VarianceAnalysis[]
  insights: AIInsight[]
  warnings: ValidationWarning[]
  recommendations: string[]
  generatedAt: Date
}

export interface FinancialRatio {
  id: string
  name: string
  value: number
  formula: string
  interpretation: string
  benchmark?: number
  industryAverage?: number
  category: string
  isGood: boolean | null
}

export interface TrendAnalysis {
  lineItemId: string
  periods: string[]
  values: number[]
  growthRates: number[]
  trend: 'increasing' | 'decreasing' | 'stable' | 'volatile'
  confidence: number
  seasonality?: {
    detected: boolean
    pattern?: string
  }
}

export interface VarianceAnalysis {
  lineItemId: string
  periodId: string
  forecast: number
  actual: number
  variance: number
  variancePercentage: number
  isSignificant: boolean
  explanation?: string
}

export interface AIInsight {
  id: string
  type: 'insight' | 'warning' | 'recommendation' | 'anomaly'
  title: string
  description: string
  confidence: number
  relatedLineItems: string[]
  relatedPeriods: string[]
  actionable: boolean
  priority: 'low' | 'medium' | 'high'
}

export interface ValidationWarning {
  id: string
  type: 'data_quality' | 'calculation_error' | 'missing_data' | 'inconsistency'
  severity: 'info' | 'warning' | 'error'
  message: string
  lineItemId?: string
  periodId?: string
  suggestedFix?: string
}

// Template definitions for different financial statement types
export interface StatementTemplate {
  outputType: OutputType
  name: string
  description: string
  categories: CategoryTemplate[]
  defaultPeriods: number
  requiredInputs: string[]
}

export interface CategoryTemplate {
  name: string
  displayName: string
  sortOrder: number
  lineItems: LineItemTemplate[]
}

export interface LineItemTemplate {
  name: string
  displayName: string
  dataType: DataType
  isRequired: boolean
  formula?: string
  description: string
  category: string
  subcategory?: string
}

// API response types
export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
  timestamp: string
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

// Validation types
export interface ValidationRule {
  field: string
  type: 'required' | 'numeric' | 'range' | 'format' | 'custom'
  message: string
  params?: Record<string, any>
}

export interface ValidationResult {
  isValid: boolean
  errors: ValidationError[]
  warnings: ValidationWarning[]
}

export interface ValidationError {
  field: string
  message: string
  value?: any
}