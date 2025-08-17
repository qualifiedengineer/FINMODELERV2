export interface TimeConfiguration {
  scale: 'monthly' | 'quarterly' | 'annual'
  periods: number
  startDate: Date
  endDate: Date
  labels: string[]
  fiscalYearStart?: number
}

export interface GridGenerationOptions {
  timeConfiguration: TimeConfiguration
  includeMetadata?: boolean
  enableRealTimeCalculation?: boolean
  enableValidation?: boolean
  applyIndustryStandards?: boolean
  optimizeForPerformance?: boolean
  includeExampleData?: boolean
  customizations?: any[]
}

export interface GridColumn {
  id: string
  name: string
  displayName: string
  type: 'period' | 'calculation' | 'input' | 'metadata'
  dataType: 'currency' | 'percentage' | 'number' | 'date' | 'text'
  order: number
  isEditable: boolean
  isVisible: boolean
  width?: number
  alignment: 'left' | 'center' | 'right'
}

export interface GridRow {
  id: string
  lineItemId: string
  name: string
  displayName: string
  description: string
  category: string
  level: number
  isCalculated: boolean
  isRequired: boolean
  dataType: string
  order: number
  cells: GridCell[]
  formula?: string
  dependencies?: string[]
}

export interface GridCell {
  id: string
  rowId: string
  columnId: string
  value: any
  displayValue: string
  isEditable: boolean
  isCalculated: boolean
  hasError: boolean
  errorMessage?: string
  formula?: string
  lastUpdated: Date
  updatedBy?: string
}

export interface FinancialGrid {
  id: string
  title: string
  description: string
  documentType: string
  industry: string
  complexity: string
  columns: GridColumn[]
  rows: GridRow[]
  metadata: GridMetadata
  timeConfiguration: TimeConfiguration
  createdAt: Date
  updatedAt: Date
}

export interface GridMetadata {
  totalRows: number
  totalColumns: number
  calculatedCells: number
  inputCells: number
  errorCells: number
  lastCalculation: Date
  performance: GridPerformance
}

export interface GridPerformance {
  generationTime: number
  calculationTime: number
  memoryUsage: number
  optimizationLevel: string
}