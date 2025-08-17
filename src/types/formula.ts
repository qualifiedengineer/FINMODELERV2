/**
 * Types and interfaces for the AI-Powered Formula Generation Engine
 */

// Core formula types
export type FormulaType = 'sum' | 'calculation' | 'ratio' | 'percentage' | 'lookup' | 'conditional' | 'custom'
export type DataType = 'currency' | 'percentage' | 'number' | 'date' | 'text' | 'boolean'
export type Industry = 'general' | 'technology' | 'saas' | 'healthcare' | 'manufacturing' | 'retail' | 'financial-services' | 'real-estate' | 'energy' | 'agriculture' | 'hospitality'
export type ComplexityLevel = 'basic' | 'intermediate' | 'advanced'

// Formula definition
export interface GeneratedFormula {
  id: string
  lineItemId: string
  name: string
  displayName: string
  expression: string
  description: string
  dependencies: string[]
  formulaType: FormulaType
  dataType: DataType
  confidence: number
  source: 'standard' | 'industry' | 'inferred' | 'custom'
  alternatives?: string[]
  validation: FormulaValidation
  metadata: FormulaMetadata
}

// Formula validation
export interface FormulaValidation {
  isValid: boolean
  errors: FormulaError[]
  warnings: FormulaWarning[]
  suggestions: FormulaSuggestion[]
  circularReferences: string[]
  missingDependencies: string[]
}

export interface FormulaError {
  id: string
  type: 'syntax' | 'dependency' | 'circular' | 'type_mismatch' | 'validation'
  message: string
  location?: FormulaLocation
  severity: 'critical' | 'error' | 'warning'
  suggestedFix?: string
}

export interface FormulaWarning {
  id: string
  type: 'performance' | 'best_practice' | 'industry_standard' | 'complexity'
  message: string
  location?: FormulaLocation
  impact: 'high' | 'medium' | 'low'
  recommendation: string
}

export interface FormulaSuggestion {
  id: string
  type: 'optimization' | 'alternative' | 'industry_standard' | 'simplification'
  title: string
  description: string
  benefit: string
  effort: 'low' | 'medium' | 'high'
  priority: number
  autoApplicable: boolean
  suggestedFormula?: string
}

export interface FormulaLocation {
  start: number
  end: number
  line?: number
  column?: number
}

// Formula metadata
export interface FormulaMetadata {
  createdAt: Date
  updatedAt: Date
  createdBy: 'ai' | 'user' | 'system'
  industry: Industry
  complexity: ComplexityLevel
  version: number
  tags: string[]
  category: string
  subcategory?: string
  industryRelevance: number
  usageCount: number
  successRate: number
  customizations: FormulaCustomization[]
}

// Formula customization
export interface FormulaCustomization {
  id: string
  type: 'parameter' | 'expression' | 'validation' | 'formatting'
  description: string
  originalValue: any
  customValue: any
  appliedAt: Date
  appliedBy: string
  reason: string
}

// Formula dependency
export interface FormulaDependency {
  sourceId: string
  targetId: string
  type: 'direct' | 'indirect' | 'conditional'
  strength: number
  description: string
  isRequired: boolean
  validationRules: DependencyValidationRule[]
}

export interface DependencyValidationRule {
  id: string
  type: 'existence' | 'type' | 'range' | 'format'
  condition: string
  message: string
  severity: 'error' | 'warning'
}

// Formula set (collection of formulas)
export interface FormulaSet {
  id: string
  name: string
  description: string
  formulas: GeneratedFormula[]
  dependencies: FormulaDependency[]
  calculationOrder: string[]
  validationRules: FormulaSetValidationRule[]
  metadata: FormulaSetMetadata
}

export interface FormulaSetValidationRule {
  id: string
  type: 'consistency' | 'completeness' | 'circular_reference' | 'dependency'
  description: string
  validator: (formulaSet: FormulaSet) => FormulaValidationResult
}

export interface FormulaSetMetadata {
  industry: Industry
  documentType: string
  complexity: ComplexityLevel
  totalFormulas: number
  calculatedFields: number
  dependencyCount: number
  circularReferences: number
  validationScore: number
  completenessScore: number
  consistencyScore: number
  createdAt: Date
  updatedAt: Date
}

// Formula generation request
export interface FormulaGenerationRequest {
  wbsStructure: any // WBSStructure from wbs.ts
  industry: Industry
  complexity: ComplexityLevel
  context: FormulaGenerationContext
  preferences: FormulaGenerationPreferences
}

export interface FormulaGenerationContext {
  documentType: string
  businessType: string
  timeframe: string
  analysisGoals: string[]
  existingFormulas?: GeneratedFormula[]
  customRules?: FormulaRule[]
  constraints?: FormulaConstraint[]
}

export interface FormulaGenerationPreferences {
  includeIndustryStandards: boolean
  prioritizeSimplicity: boolean
  allowComplexFormulas: boolean
  includeValidation: boolean
  includeExplanations: boolean
  maxComplexity: ComplexityLevel
  preferredFormulaTypes: FormulaType[]
  customFormulaLibrary?: string[]
}

// Formula generation result
export interface FormulaGenerationResult {
  formulaSet: FormulaSet
  confidence: number
  processingTime: number
  warnings: string[]
  suggestions: string[]
  industryStandards: FormulaStandard[]
  alternatives: AlternativeFormulaSet[]
  validationReport: FormulaValidationReport
}

// Formula standards and rules
export interface FormulaStandard {
  id: string
  name: string
  description: string
  industry: Industry
  category: string
  formula: string
  applicability: number
  source: string
  lastUpdated: Date
  examples: FormulaExample[]
}

export interface FormulaExample {
  id: string
  name: string
  description: string
  inputValues: Record<string, number>
  expectedOutput: number
  explanation: string
}

export interface FormulaRule {
  id: string
  name: string
  description: string
  condition: string
  action: string
  priority: number
  isActive: boolean
}

export interface FormulaConstraint {
  id: string
  type: 'range' | 'format' | 'dependency' | 'custom'
  field: string
  condition: string
  message: string
  severity: 'error' | 'warning'
}

// Alternative formula sets
export interface AlternativeFormulaSet {
  id: string
  name: string
  description: string
  formulaSet: FormulaSet
  confidence: number
  advantages: string[]
  disadvantages: string[]
  recommendedFor: string[]
}

// Formula validation report
export interface FormulaValidationReport {
  isValid: boolean
  overallScore: number
  errors: FormulaError[]
  warnings: FormulaWarning[]
  suggestions: FormulaSuggestion[]
  circularReferences: CircularReference[]
  dependencyAnalysis: DependencyAnalysis
  performanceAnalysis: PerformanceAnalysis
  industryAlignment: IndustryAlignment
}

export interface CircularReference {
  id: string
  path: string[]
  description: string
  severity: 'critical' | 'warning'
  suggestedResolution: string
}

export interface DependencyAnalysis {
  totalDependencies: number
  directDependencies: number
  indirectDependencies: number
  missingDependencies: string[]
  unusedFormulas: string[]
  dependencyDepth: number
  complexityScore: number
}

export interface PerformanceAnalysis {
  calculationTime: number
  memoryUsage: number
  complexityScore: number
  optimizationOpportunities: OptimizationOpportunity[]
}

export interface OptimizationOpportunity {
  id: string
  type: 'caching' | 'simplification' | 'reordering' | 'parallelization'
  description: string
  estimatedImprovement: number
  effort: 'low' | 'medium' | 'high'
  autoApplicable: boolean
}

export interface IndustryAlignment {
  score: number
  standardsUsed: string[]
  missingStandards: string[]
  customizations: string[]
  recommendations: string[]
}

// Formula validation result
export interface FormulaValidationResult {
  isValid: boolean
  errors: FormulaError[]
  warnings: FormulaWarning[]
  suggestions: FormulaSuggestion[]
  score: number
}

// Formula library
export interface FormulaLibrary {
  id: string
  name: string
  description: string
  industry: Industry
  version: string
  formulas: StandardFormula[]
  rules: FormulaRule[]
  standards: FormulaStandard[]
  lastUpdated: Date
}

export interface StandardFormula {
  id: string
  name: string
  displayName: string
  description: string
  category: string
  subcategory?: string
  formula: string
  dataType: DataType
  industry: Industry
  complexity: ComplexityLevel
  dependencies: string[]
  validationRules: string[]
  examples: FormulaExample[]
  variations: FormulaVariation[]
  metadata: StandardFormulaMetadata
}

export interface FormulaVariation {
  id: string
  name: string
  description: string
  formula: string
  applicableWhen: string
  advantages: string[]
  disadvantages: string[]
}

export interface StandardFormulaMetadata {
  source: string
  reliability: number
  usageFrequency: number
  industryStandard: boolean
  regulatoryCompliance: string[]
  lastValidated: Date
  tags: string[]
}

// Formula engine interfaces
export interface FormulaEngine {
  generateFormulas(request: FormulaGenerationRequest): Promise<FormulaGenerationResult>
  validateFormula(formula: GeneratedFormula): Promise<FormulaValidationResult>
  validateFormulaSet(formulaSet: FormulaSet): Promise<FormulaValidationReport>
  optimizeFormulas(formulaSet: FormulaSet): Promise<FormulaSet>
  detectCircularReferences(formulaSet: FormulaSet): CircularReference[]
  calculateDependencies(formulaSet: FormulaSet): FormulaDependency[]
  explainFormula(formula: GeneratedFormula): Promise<FormulaExplanation>
}

export interface FormulaExplanation {
  formula: GeneratedFormula
  explanation: string
  stepByStep: ExplanationStep[]
  examples: FormulaExample[]
  industryContext: string
  bestPractices: string[]
  commonMistakes: string[]
}

export interface ExplanationStep {
  step: number
  description: string
  calculation: string
  result: string
  reasoning: string
}

// Formula calculator
export interface FormulaCalculator {
  calculate(formula: string, values: Record<string, number>): CalculationResult
  validateExpression(expression: string): ExpressionValidation
  parseFormula(formula: string): ParsedFormula
  optimizeExpression(expression: string): string
}

export interface CalculationResult {
  result: number
  isValid: boolean
  errors: string[]
  warnings: string[]
  intermediateResults: Record<string, number>
  calculationTime: number
}

export interface ExpressionValidation {
  isValid: boolean
  errors: string[]
  warnings: string[]
  suggestions: string[]
  parsedTokens: FormulaToken[]
}

export interface ParsedFormula {
  expression: string
  tokens: FormulaToken[]
  dependencies: string[]
  functions: string[]
  operators: string[]
  constants: number[]
  variables: string[]
}

export interface FormulaToken {
  type: 'variable' | 'function' | 'operator' | 'constant' | 'parenthesis'
  value: string
  position: number
  length: number
}

// Export/Import interfaces
export interface FormulaExportOptions {
  format: 'json' | 'csv' | 'excel' | 'xml'
  includeMetadata: boolean
  includeValidation: boolean
  includeExamples: boolean
  includeExplanations: boolean
}

export interface FormulaImportOptions {
  format: 'json' | 'csv' | 'excel' | 'xml'
  validateOnImport: boolean
  mergeStrategy: 'replace' | 'merge' | 'append'
  conflictResolution: 'keep_existing' | 'use_imported' | 'prompt'
}

export interface FormulaExportResult {
  success: boolean
  data: string | Buffer
  filename: string
  format: string
  metadata: {
    exportedAt: Date
    formulaCount: number
    fileSize: number
    checksum: string
  }
  error?: string
}

export interface FormulaImportResult {
  success: boolean
  importedFormulas: GeneratedFormula[]
  skippedFormulas: string[]
  errors: string[]
  warnings: string[]
  validationReport: FormulaValidationReport
}