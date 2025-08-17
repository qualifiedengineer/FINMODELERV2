// Frontend Grid type definitions

export interface TimeConfiguration {
  scale: 'monthly' | 'quarterly' | 'annual'
  periods: number
  startDate: Date
  endDate: Date
  labels: string[]
  fiscalYearStart?: number
}

export interface GridColumn {
  id: string
  name: string
  displayName: string
  type: 'period' | 'calculation' | 'input' | 'metadata'
  dataType: 'currency' | 'percentage' | 'number' | 'date' | 'text'
  format: GridColumnFormat
  order: number
  isEditable: boolean
  isVisible: boolean
  width?: number
  alignment: 'left' | 'center' | 'right'
  validation?: GridColumnValidation
}

export interface GridColumnFormat {
  type: 'currency' | 'percentage' | 'decimal' | 'integer' | 'date' | 'text'
  decimals?: number
  showCurrency?: boolean
  currencySymbol?: string
  showPercentage?: boolean
  negativeInParentheses?: boolean
  thousandsSeparator?: boolean
  dateFormat?: string
  customFormat?: string
}

export interface GridColumnValidation {
  required?: boolean
  min?: number
  max?: number
  pattern?: string
  customValidator?: string
}

export interface GridRow {
  id: string
  lineItemId: string
  name: string
  displayName: string
  level: number
  category: string
  subcategory?: string
  cells: GridCell[]
  isCalculated: boolean
  isTotal: boolean
  isSection: boolean
  isCollapsible: boolean
  isExpanded: boolean
  formula?: string
  description?: string
  order: number
  parentId?: string
  children?: string[]
  metadata: GridRowMetadata
}

export interface GridCell {
  id: string
  columnId: string
  rowId: string
  value: any
  formattedValue: string
  originalValue?: any
  isEditable: boolean
  isCalculated: boolean
  isLocked: boolean
  hasError: boolean
  errorMessage?: string
  validation: CellValidation
  formula?: string
  dependencies: string[]
  lastModified?: Date
  modifiedBy?: string
  notes?: string
  confidence?: number
  source?: 'user' | 'calculated' | 'imported' | 'forecasted'
}

export interface CellValidation {
  isValid: boolean
  errors: string[]
  warnings: string[]
  suggestions: string[]
}

export interface GridRowMetadata {
  lineItemId: string
  category: string
  dataType: string
  industryRelevance: number
  complexityLevel: string
  isRequired: boolean
  benchmarks?: any[]
  tags: string[]
  customProperties: Record<string, any>
}

export interface FinancialGrid {
  id: string
  name: string
  title: string
  description: string
  documentType: string
  industry: string
  columns: GridColumn[]
  rows: GridRow[]
  metadata: GridMetadata
  configuration: GridConfiguration
  validation: GridValidation
  version: number
  createdAt: Date
  updatedAt: Date
}

export interface GridMetadata {
  wbsStructureId: string
  formulaSetId: string
  timeConfiguration: TimeConfiguration
  totalRows: number
  totalColumns: number
  calculatedCells: number
  editableCells: number
  lockedCells: number
  errorCells: number
  lastCalculation?: Date
  calculationTime?: number
  dataIntegrity: {
    balanceSheetBalanced?: boolean
    cashFlowReconciled?: boolean
    formulaConsistency: number
    dataCompleteness: number
  }
  performance: {
    renderTime?: number
    calculationTime?: number
    memoryUsage?: number
    cellCount: number
  }
  customizations: GridCustomization[]
}

export interface GridConfiguration {
  allowEditing: boolean
  allowFormulaEditing: boolean
  showFormulas: boolean
  showCalculatedIndicators: boolean
  enableRealTimeCalculation: boolean
  enableValidation: boolean
  enableExport: boolean
  enableSharing: boolean
  enableCollaboration: boolean
  autoSave: boolean
  autoSaveInterval: number
  theme: 'light' | 'dark' | 'auto'
  density: 'compact' | 'normal' | 'comfortable'
  showGridLines: boolean
  freezeHeaders: boolean
  freezeFirstColumn: boolean
  enableVirtualScrolling: boolean
  pageSize?: number
}

export interface GridValidation {
  isValid: boolean
  errors: GridValidationError[]
  warnings: GridValidationWarning[]
  suggestions: GridValidationSuggestion[]
  balanceSheetCheck?: {
    isBalanced: boolean
    difference: number
    details: string
  }
  cashFlowCheck?: {
    isReconciled: boolean
    difference: number
    details: string
  }
  formulaIntegrity: {
    circularReferences: string[]
    missingDependencies: string[]
    invalidFormulas: string[]
  }
}

export interface GridValidationError {
  id: string
  type: 'formula' | 'data' | 'structure' | 'balance' | 'dependency'
  severity: 'critical' | 'major' | 'minor'
  message: string
  location: {
    rowId?: string
    columnId?: string
    cellId?: string
    path: string
  }
  suggestedFix?: string
}

export interface GridValidationWarning {
  id: string
  type: 'best_practice' | 'performance' | 'data_quality' | 'industry_standard'
  message: string
  location: {
    rowId?: string
    columnId?: string
    cellId?: string
    path: string
  }
  impact: 'low' | 'medium' | 'high'
  recommendation?: string
}

export interface GridValidationSuggestion {
  id: string
  type: 'optimization' | 'enhancement' | 'correction' | 'best_practice'
  title: string
  description: string
  benefit: string
  effort: 'low' | 'medium' | 'high'
  priority: number
  autoApplicable: boolean
}

export interface GridCustomization {
  id: string
  type: 'column_added' | 'column_removed' | 'column_modified' | 'row_added' | 'row_removed' | 'row_modified' | 'formula_changed' | 'format_changed'
  target: string
  description: string
  timestamp: Date
  userId?: string
  originalValue?: any
  newValue?: any
}

export interface GridGenerationOptions {
  timeConfiguration: TimeConfiguration
  includeMetadata: boolean
  enableRealTimeCalculation: boolean
  enableValidation: boolean
  applyIndustryStandards: boolean
  optimizeForPerformance: boolean
  includeExampleData: boolean
  customizations?: GridCustomization[]
}

export interface GridGenerationResult {
  grid: FinancialGrid
  warnings: string[]
  suggestions: string[]
  performance: {
    generationTime: number
    cellsGenerated: number
    formulasApplied: number
    validationsPassed: number
  }
  alternatives?: FinancialGrid[]
}

// API Response types
export interface GridApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
  timestamp: string
  requestId?: string
}

// Grid Export types
export interface GridExportOptions {
  format: 'excel' | 'csv' | 'json' | 'pdf'
  includeMetadata: boolean
  includeFormulas: boolean
  includeValidation: boolean
  includeFormatting: boolean
  companyName?: string
  reportTitle?: string
  includeCharts?: boolean
  pageOrientation?: 'portrait' | 'landscape'
}

export interface GridExportResult {
  success: boolean
  data: any
  filename: string
  format: string
  size?: number
  downloadUrl?: string
  error?: string
}