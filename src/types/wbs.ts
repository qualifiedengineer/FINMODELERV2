// Work Breakdown Structure (WBS) types and interfaces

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
  industryRelevance: number // 0-1 score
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
  estimatedCompletionTime: number // minutes
  totalLineItems: number
  calculatedFields: number
  requiredFields: number
  confidence: number // 0-1 AI generation confidence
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
  completeness: number // 0-1 score
  consistency: number // 0-1 score
  industryAlignment: number // 0-1 score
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
  priority: number // 1-10
  autoApplicable: boolean
}

// WBS Generation Request and Response types
export interface WBSGenerationRequest {
  documentType: string
  industry: string
  complexity: 'basic' | 'intermediate' | 'advanced'
  context: WBSGenerationContext
  preferences: WBSGenerationPreferences
  templateId?: string
}

export interface WBSGenerationContext {
  businessType?: string
  timeframe?: string
  analysisGoals?: string[]
  stakeholders?: string[]
  constraints?: string[]
  keyMetrics?: string[]
  existingData?: boolean
  integrationRequirements?: string[]
}

export interface WBSGenerationPreferences {
  includeIndustryStandards: boolean
  includeBenchmarks: boolean
  includeFormulas: boolean
  includeValidation: boolean
  maxDepth: number
  maxLineItems: number
  prioritizeSimplicity: boolean
  includeExamples: boolean
  currency: string
  locale: string
}

export interface WBSGenerationResult {
  structure: WBSStructure
  alternatives?: WBSStructure[]
  confidence: number
  processingTime: number
  warnings: string[]
  suggestions: string[]
  usedTemplates: string[]
  industryStandards: WBSIndustryStandard[]
}

export interface WBSIndustryStandard {
  industry: string
  category: string
  standardName: string
  description: string
  applicability: number // 0-1 score
  source: string
  lastUpdated: Date
}

// WBS Template types
export interface WBSTemplate {
  id: string
  name: string
  description: string
  documentType: string
  industry: string
  complexity: 'basic' | 'intermediate' | 'advanced'
  structure: Omit<WBSStructure, 'id' | 'createdAt' | 'updatedAt' | 'version'>
  usage: WBSTemplateUsage
  isBuiltIn: boolean
  isPublic: boolean
  createdBy?: string
  createdAt: Date
  updatedAt: Date
  version: number
}

export interface WBSTemplateUsage {
  timesUsed: number
  averageRating: number
  lastUsed?: Date
  successRate: number // 0-1 based on user feedback
  industries: string[]
  documentTypes: string[]
}

// WBS Export/Import types
export interface WBSExportOptions {
  format: 'json' | 'excel' | 'csv' | 'pdf'
  includeMetadata: boolean
  includeFormulas: boolean
  includeValidation: boolean
  includeBenchmarks: boolean
  template: boolean // Export as template
}

export interface WBSExportResult {
  format: string
  data: any // Format-specific data
  filename: string
  size: number
  checksum?: string
  metadata: {
    exportedAt: Date
    exportedBy?: string
    originalId: string
    version: number
  }
}

export interface WBSImportOptions {
  format: 'json' | 'excel' | 'csv'
  validateStructure: boolean
  mergeWithExisting: boolean
  preserveIds: boolean
  updateExisting: boolean
}

export interface WBSImportResult {
  success: boolean
  structure?: WBSStructure
  errors: WBSImportError[]
  warnings: WBSImportWarning[]
  statistics: WBSImportStatistics
}

export interface WBSImportError {
  row?: number
  column?: string
  field?: string
  message: string
  severity: 'critical' | 'major' | 'minor'
}

export interface WBSImportWarning {
  row?: number
  column?: string
  field?: string
  message: string
  suggestion?: string
}

export interface WBSImportStatistics {
  totalRows: number
  processedRows: number
  skippedRows: number
  categoriesCreated: number
  lineItemsCreated: number
  formulasCreated: number
  validationRulesCreated: number
  processingTime: number
}

// WBS Optimization types
export interface WBSOptimizationOptions {
  optimizeFor: 'simplicity' | 'completeness' | 'industry_alignment' | 'performance'
  removeRedundancy: boolean
  consolidateCategories: boolean
  optimizeFormulas: boolean
  applyBestPractices: boolean
  industryFocus?: string
}

export interface WBSOptimizationResult {
  originalStructure: WBSStructure
  optimizedStructure: WBSStructure
  changes: WBSOptimizationChange[]
  improvements: WBSOptimizationImprovement[]
  metrics: WBSOptimizationMetrics
}

export interface WBSOptimizationChange {
  type: 'removed' | 'added' | 'modified' | 'moved' | 'merged'
  target: 'category' | 'lineItem' | 'formula'
  description: string
  impact: 'low' | 'medium' | 'high'
  reason: string
}

export interface WBSOptimizationImprovement {
  metric: string
  before: number
  after: number
  improvement: number
  description: string
}

export interface WBSOptimizationMetrics {
  complexityReduction: number
  performanceImprovement: number
  industryAlignmentImprovement: number
  completenessChange: number
  userExperienceScore: number
}

// API Response types for WBS
export interface WBSApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
  timestamp: string
  requestId?: string
}

export interface WBSListResponse {
  structures: WBSStructure[]
  templates: WBSTemplate[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

// WBS Search and Filter types
export interface WBSSearchCriteria {
  query?: string
  documentType?: string
  industry?: string
  complexity?: string
  tags?: string[]
  createdAfter?: Date
  createdBefore?: Date
  minConfidence?: number
  hasFormulas?: boolean
  isTemplate?: boolean
}

export interface WBSSearchResult {
  structures: WBSStructure[]
  templates: WBSTemplate[]
  total: number
  facets: WBSSearchFacets
}

export interface WBSSearchFacets {
  documentTypes: { [key: string]: number }
  industries: { [key: string]: number }
  complexities: { [key: string]: number }
  tags: { [key: string]: number }
}