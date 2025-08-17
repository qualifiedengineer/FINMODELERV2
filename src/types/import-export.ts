// Types for data import/export functionality

export interface ImportedData {
  columns: string[]
  rows: ImportedRow[]
  metadata: ImportMetadata
}

export interface ImportedRow {
  name: string
  values: (string | number)[]
  originalRowIndex: number
  detectedType: FieldType
  recommendedCategory: FieldCategory
  confidence: number
}

export interface ImportMetadata {
  fileName: string
  fileSize: number
  importDate: Date
  totalRows: number
  totalColumns: number
  detectedFormat: 'excel' | 'csv'
  hasHeaders: boolean
  encoding?: string
}

export type FieldType = 'date' | 'decimal' | 'currency' | 'text' | 'percentage' | 'integer'

export type FieldCategory = 
  | 'revenue' 
  | 'cost' 
  | 'expense' 
  | 'asset' 
  | 'liability' 
  | 'equity' 
  | 'cash_flow_operating'
  | 'cash_flow_investing' 
  | 'cash_flow_financing'
  | 'transaction_date'
  | 'identifier'
  | 'description'
  | 'other'

export interface FieldTypeDetectionResult {
  type: FieldType
  confidence: number
  samples: any[]
  patterns: string[]
  reasoning: string
}

export interface FieldCategorizationResult {
  category: FieldCategory
  confidence: number
  reasoning: string
  suggestedMapping?: string
}

export interface ImportValidationResult {
  isValid: boolean
  errors: ImportError[]
  warnings: ImportWarning[]
  suggestions: ImportSuggestion[]
  processedData?: ImportedData
}

export interface ImportError {
  type: 'format' | 'data' | 'structure' | 'validation'
  message: string
  row?: number
  column?: number
  severity: 'error' | 'warning'
}

export interface ImportWarning {
  type: 'data_quality' | 'format' | 'mapping'
  message: string
  row?: number
  column?: number
  suggestion?: string
}

export interface ImportSuggestion {
  type: 'mapping' | 'format' | 'data_transformation'
  message: string
  action: string
  confidence: number
}

export interface ExportOptions {
  format: 'excel' | 'csv' | 'json' | 'pdf'
  includeFormulas: boolean
  includeMetadata: boolean
  dateFormat?: string
  currencyFormat?: string
  decimalPlaces?: number
  sheetName?: string
}

export interface JSONExportOptions extends Partial<ExportOptions> {
  includeConfiguration?: boolean
  includeValidation?: boolean
  includeRelationships?: boolean
  includeCalculationChain?: boolean
  apiCompatible?: boolean
  schemaVersion?: string
  companyName?: string
}

export interface FinancialModelJSON {
  $schema: string
  version: string
  formatVersion: string
  metadata?: {
    exportDate: string
    exportTool: string
    exportVersion: string
    modelId: string
    modelName: string
    description: string
    tags: string[]
    checksum: string
    fileSize: number
    options: any
  }
  configuration?: {
    statementType: string
    industry?: string
    timeScale?: string
    companySize?: string
    baseCurrency: string
    units: string
    fiscalYearEnd: string
    createdDate: string
    lastModified: string
  }
  data: {
    timePeriods: TimePeriod[]
    lineItems: LineItem[]
    categories: CategoryStructure[]
    relationships?: LineItemRelationship[]
    calculationChain?: CalculationNode[]
  }
  statementInfo?: {
    type: string
    title: string
    industry?: string
    template: TemplateInfo
    keyMetrics: KeyMetric[]
    balanceCheck?: BalanceSheetValidation
  }
  api?: {
    version: string
    endpoints: Record<string, string>
    compatibility: Record<string, boolean>
  }
  validation?: {
    isValid: boolean
    errors: ValidationError[]
    warnings: ValidationWarning[]
    lastValidated: string
    validationRules: ValidationRule[]
    integrityChecks: IntegrityCheck[]
  }
}

export interface TimePeriod {
  id: string
  name: string
  type: 'historical' | 'projected' | 'ttm'
  order: number
  isHistorical: boolean
  isProjected: boolean
  fiscalPeriod?: string
}

export interface LineItem {
  id: string
  name: string
  displayName: string
  category: string
  subcategory?: string | null
  type: 'calculated' | 'input'
  dataType: string
  isTotal: boolean
  isSubtotal: boolean
  level: number
  order: number
  description?: string | null
  values: LineItemValue[]
  formula?: FormulaInfo
  validation?: ValidationInfo
}

export interface LineItemValue {
  periodId: string
  value: number | string
  formattedValue: string
  isCalculated: boolean
  lastUpdated: string
}

export interface FormulaInfo {
  expression: string
  dependencies: string[]
  calculationMethod: string
  lastCalculated: string
}

export interface ValidationInfo {
  required: boolean
  dataType: string
  minValue?: number | null
  maxValue?: number | null
  allowNegative: boolean
  customRules: string[]
}

export interface CategoryStructure {
  id: string
  name: string
  displayName: string
  type: 'section' | 'category' | 'subcategory'
  parent?: string | null
  children: string[]
  order: number
  lineItems: string[]
}

export interface LineItemRelationship {
  id: string
  type: 'dependency' | 'calculation' | 'reference'
  source: string
  target: string
  description: string
  strength: number
}

export interface CalculationNode {
  id: string
  lineItemId: string
  dependencies: string[]
  dependents: string[]
  calculationOrder: number
  isCircular: boolean
}

export interface TemplateInfo {
  name: string
  version: string
  sections: string[]
  totalLineItems: number
  calculatedFields: number
}

export interface KeyMetric {
  name: string
  value: number | string
  formattedValue: string
  description: string
  category: string
  isKPI: boolean
}

export interface BalanceSheetValidation {
  assetsTotal: number
  liabilitiesAndEquityTotal: number
  difference: number
  isBalanced: boolean
  tolerance: number
}

export interface ValidationError {
  code: string
  message: string
  severity: 'error' | 'warning'
  lineItem?: string
  period?: string
}

export interface ValidationWarning {
  code: string
  message: string
  suggestion: string
  lineItem?: string
  period?: string
}

export interface ValidationRule {
  id: string
  name: string
  description: string
  type: 'required' | 'range' | 'formula' | 'relationship'
  parameters: Record<string, any>
}

export interface IntegrityCheck {
  name: string
  status: 'passed' | 'failed' | 'warning'
  message: string
  details?: any
}

export interface CSVExportOptions extends Partial<ExportOptions> {
  delimiter?: ',' | ';' | '\t' | '|'
  quoteChar?: '"' | "'"
  escapeChar?: '"' | '\\'
  lineTerminator?: '\n' | '\r\n' | '\r'
  encoding?: 'utf-8' | 'utf-16' | 'iso-8859-1' | 'windows-1252'
  includeHeaders?: boolean
  includeCompanyInfo?: boolean
  includeTimestamp?: boolean
  sanitizeData?: boolean
  batchExport?: boolean
  timePeriods?: 'all' | 'historical' | 'projected' | number[]
  companyName?: string
  numberFormat?: 'standard' | 'accounting' | 'scientific'
}

export type CSVDialect = 'excel' | 'unix' | 'excel-tab' | 'custom'

export interface CSVDialectConfig {
  delimiter: string
  quoteChar: string
  escapeChar: string
  lineTerminator: string
  quoting: 'minimal' | 'all' | 'non-numeric' | 'none'
  skipInitialSpace: boolean
}

export interface ExportResult {
  success: boolean
  fileName: string
  fileSize: number
  downloadUrl?: string
  error?: string
}

export interface TemplateDefinition {
  name: string
  description: string
  statementType: 'income-statement' | 'balance-sheet' | 'cash-flow-statement'
  columns: TemplateColumn[]
  sampleData: any[][]
  instructions: string
}

export interface TemplateColumn {
  name: string
  type: FieldType
  category: FieldCategory
  required: boolean
  description: string
  example: string
  validation?: {
    min?: number
    max?: number
    pattern?: string
  }
}

export interface ImportMapping {
  sourceColumn: string
  targetField: string
  transformation?: 'none' | 'currency_to_number' | 'percentage_to_decimal' | 'date_parse'
  defaultValue?: any
}

export interface ImportConfiguration {
  hasHeaders: boolean
  startRow: number
  endRow?: number
  mappings: ImportMapping[]
  skipEmptyRows: boolean
  validateData: boolean
  autoDetectTypes: boolean
}