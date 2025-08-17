/**
 * Quality Metrics and Scoring System for Document Generation
 * 
 * This system provides:
 * - Comprehensive quality scoring algorithms
 * - Multi-dimensional quality assessment
 * - Benchmarking and comparison tools
 * - Quality trend analysis
 * - Automated quality gates
 */

import { describe, it, expect, beforeAll } from 'vitest'

interface QualityScore {
  overall: number
  dimensions: QualityDimensions
  metadata: QualityMetadata
}

interface QualityDimensions {
  accuracy: number
  completeness: number
  consistency: number
  usability: number
  performance: number
  industryAlignment: number
  formulaQuality: number
  structureQuality: number
}

interface QualityMetadata {
  assessmentDate: Date
  documentId: string
  documentType: string
  industry: string
  complexity: string
  assessmentMethod: 'automated' | 'hybrid' | 'manual'
  confidence: number
  benchmarkComparison?: BenchmarkComparison
}

interface BenchmarkComparison {
  industryAverage: number
  documentTypeAverage: number
  complexityAverage: number
  percentile: number
  ranking: 'excellent' | 'good' | 'average' | 'below_average' | 'poor'
}

interface QualityBenchmark {
  industry: string
  documentType: string
  complexity: string
  averageScore: number
  standardDeviation: number
  sampleSize: number
  lastUpdated: Date
}

interface QualityTrend {
  timeframe: 'daily' | 'weekly' | 'monthly'
  dataPoints: QualityDataPoint[]
  trend: 'improving' | 'stable' | 'declining'
  trendStrength: number
  projectedScore: number
}

interface QualityDataPoint {
  timestamp: Date
  score: number
  documentCount: number
  averageComplexity: string
}

interface QualityGate {
  id: string
  name: string
  description: string
  threshold: number
  dimension: keyof QualityDimensions | 'overall'
  severity: 'blocking' | 'warning' | 'info'
  enabled: boolean
}

/**
 * Quality Metrics and Scoring System
 */
class QualityMetricsSystem {
  private benchmarks: Map<string, QualityBenchmark> = new Map()
  private qualityHistory: QualityScore[] = []
  private qualityGates: QualityGate[] = []

  constructor() {
    this.initializeBenchmarks()
    this.initializeQualityGates()
  }

  /**
   * Calculate comprehensive quality score for a document
   */
  calculateQualityScore(document: any, validationResults?: any): QualityScore {
    const dimensions = this.calculateQualityDimensions(document, validationResults)
    const overall = this.calculateOverallScore(dimensions)
    
    const metadata: QualityMetadata = {
      assessmentDate: new Date(),
      documentId: document.id,
      documentType: document.documentType,
      industry: document.industry,
      complexity: document.complexity,
      assessmentMethod: 'automated',
      confidence: this.calculateConfidence(dimensions),
      benchmarkComparison: this.getBenchmarkComparison(overall, document)
    }

    const qualityScore: QualityScore = {
      overall,
      dimensions,
      metadata
    }

    // Store in history for trend analysis
    this.qualityHistory.push(qualityScore)

    return qualityScore
  }

  /**
   * Calculate individual quality dimensions
   */
  private calculateQualityDimensions(document: any, validationResults?: any): QualityDimensions {
    return {
      accuracy: this.calculateAccuracy(document, validationResults),
      completeness: this.calculateCompleteness(document),
      consistency: this.calculateConsistency(document, validationResults),
      usability: this.calculateUsability(document),
      performance: this.calculatePerformance(document),
      industryAlignment: this.calculateIndustryAlignment(document),
      formulaQuality: this.calculateFormulaQuality(document),
      structureQuality: this.calculateStructureQuality(document)
    }
  }

  /**
   * Calculate accuracy score based on formula correctness and data validation
   */
  private calculateAccuracy(document: any, validationResults?: any): number {
    let accuracyScore = 0.8 // Base score

    // Deduct for validation errors
    if (validationResults?.errors) {
      const criticalErrors = validationResults.errors.filter((e: any) => e.severity === 'critical').length
      const highErrors = validationResults.errors.filter((e: any) => e.severity === 'high').length
      const mediumErrors = validationResults.errors.filter((e: any) => e.severity === 'medium').length

      accuracyScore -= (criticalErrors * 0.3) + (highErrors * 0.15) + (mediumErrors * 0.05)
    }

    // Bonus for formula validation
    if (document.formulas?.formulas?.length > 0) {
      const formulasWithValidation = document.formulas.formulas.filter((f: any) => 
        f.expression && this.isValidFormulaSyntax(f.expression)
      ).length
      const formulaAccuracy = formulasWithValidation / document.formulas.formulas.length
      accuracyScore += formulaAccuracy * 0.2
    }

    // Industry-specific accuracy adjustments
    if (this.hasRequiredIndustryMetrics(document)) {
      accuracyScore += 0.1
    }

    return Math.max(0, Math.min(1, accuracyScore))
  }

  /**
   * Calculate completeness score based on required sections and line items
   */
  private calculateCompleteness(document: any): number {
    const requiredSections = this.getRequiredSections(document.documentType, document.industry)
    const presentSections = this.getPresentSections(document)
    
    const sectionCompleteness = presentSections.length / Math.max(1, requiredSections.length)
    
    // Line item completeness
    const totalLineItems = this.getTotalLineItems(document)
    const expectedLineItems = this.getExpectedLineItems(document.documentType, document.complexity)
    const lineItemCompleteness = Math.min(1, totalLineItems / expectedLineItems)
    
    // Formula completeness
    const calculatedFields = this.getCalculatedFields(document)
    const formulaCompleteness = calculatedFields.length > 0 ? 
      (document.formulas?.formulas?.length || 0) / calculatedFields.length : 1
    
    // Weighted average
    return (sectionCompleteness * 0.4) + (lineItemCompleteness * 0.4) + (formulaCompleteness * 0.2)
  }

  /**
   * Calculate consistency score based on naming, structure, and relationships
   */
  private calculateConsistency(document: any, validationResults?: any): number {
    let consistencyScore = 0.9 // Base score

    // Deduct for inconsistencies
    if (validationResults?.warnings) {
      const consistencyWarnings = validationResults.warnings.filter((w: any) => 
        w.type === 'consistency' || w.message.toLowerCase().includes('inconsistent')
      ).length
      consistencyScore -= consistencyWarnings * 0.1
    }

    // Check naming consistency
    const namingConsistency = this.checkNamingConsistency(document)
    consistencyScore *= namingConsistency

    // Check structural consistency
    const structuralConsistency = this.checkStructuralConsistency(document)
    consistencyScore *= structuralConsistency

    return Math.max(0, Math.min(1, consistencyScore))
  }

  /**
   * Calculate usability score based on user experience factors
   */
  private calculateUsability(document: any): number {
    let usabilityScore = 0.7 // Base score

    // Structure clarity
    const categoryCount = document.structure?.categories?.length || 0
    if (categoryCount >= 3 && categoryCount <= 8) {
      usabilityScore += 0.1 // Good number of categories
    } else if (categoryCount > 10) {
      usabilityScore -= 0.1 // Too many categories
    }

    // Line item organization
    const avgLineItemsPerCategory = this.getAverageLineItemsPerCategory(document)
    if (avgLineItemsPerCategory >= 3 && avgLineItemsPerCategory <= 7) {
      usabilityScore += 0.1 // Good organization
    }

    // Formula explanations
    if (document.formulas?.formulas?.length > 0) {
      const formulasWithDescriptions = document.formulas.formulas.filter((f: any) => 
        f.description && f.description.length > 10
      ).length
      const explanationRatio = formulasWithDescriptions / document.formulas.formulas.length
      usabilityScore += explanationRatio * 0.2
    }

    return Math.max(0, Math.min(1, usabilityScore))
  }

  /**
   * Calculate performance score based on generation metrics
   */
  private calculatePerformance(document: any): number {
    const performanceMetrics = document.metadata?.performance
    if (!performanceMetrics) {
      return 0.8 // Default score when no metrics available
    }

    let performanceScore = 0.5

    // Generation time (lower is better)
    if (performanceMetrics.generationTime) {
      if (performanceMetrics.generationTime < 1000) { // Under 1 second
        performanceScore += 0.3
      } else if (performanceMetrics.generationTime < 5000) { // Under 5 seconds
        performanceScore += 0.2
      } else if (performanceMetrics.generationTime < 10000) { // Under 10 seconds
        performanceScore += 0.1
      }
    }

    // Memory usage (lower is better)
    if (performanceMetrics.memoryUsage) {
      if (performanceMetrics.memoryUsage < 10 * 1024 * 1024) { // Under 10MB
        performanceScore += 0.2
      } else if (performanceMetrics.memoryUsage < 50 * 1024 * 1024) { // Under 50MB
        performanceScore += 0.1
      }
    }

    return Math.max(0, Math.min(1, performanceScore))
  }

  /**
   * Calculate industry alignment score
   */
  private calculateIndustryAlignment(document: any): number {
    const industryStandards = this.getIndustryStandards(document.industry)
    let alignmentScore = 0.6 // Base score

    // Check for required industry metrics
    const requiredMetrics = industryStandards.requiredMetrics || []
    const presentMetrics = requiredMetrics.filter(metric => 
      this.hasMetric(document, metric)
    ).length
    
    if (requiredMetrics.length > 0) {
      alignmentScore += (presentMetrics / requiredMetrics.length) * 0.3
    }

    // Check for industry-specific formulas
    const standardFormulas = industryStandards.standardFormulas || []
    const presentFormulas = standardFormulas.filter(formula => 
      this.hasStandardFormula(document, formula)
    ).length

    if (standardFormulas.length > 0) {
      alignmentScore += (presentFormulas / standardFormulas.length) * 0.1
    }

    return Math.max(0, Math.min(1, alignmentScore))
  }

  /**
   * Calculate formula quality score
   */
  private calculateFormulaQuality(document: any): number {
    if (!document.formulas?.formulas?.length) {
      return 0.5 // Neutral score for no formulas
    }

    let qualityScore = 0
    const formulas = document.formulas.formulas

    for (const formula of formulas) {
      let formulaScore = 0.5

      // Syntax correctness
      if (this.isValidFormulaSyntax(formula.expression)) {
        formulaScore += 0.2
      }

      // Has description
      if (formula.description && formula.description.length > 5) {
        formulaScore += 0.15
      }

      // Appropriate complexity
      const complexity = this.getFormulaComplexity(formula.expression)
      if (complexity >= 0.3 && complexity <= 0.8) { // Not too simple, not too complex
        formulaScore += 0.1
      }

      // Dependencies are reasonable
      if (formula.dependencies && formula.dependencies.length > 0 && formula.dependencies.length <= 5) {
        formulaScore += 0.05
      }

      qualityScore += formulaScore
    }

    return qualityScore / formulas.length
  }

  /**
   * Calculate structure quality score
   */
  private calculateStructureQuality(document: any): number {
    let structureScore = 0.5

    const categories = document.structure?.categories || []
    
    // Appropriate number of categories
    if (categories.length >= 3 && categories.length <= 8) {
      structureScore += 0.2
    }

    // Categories have appropriate line items
    let totalLineItems = 0
    let categoriesWithGoodItemCount = 0

    for (const category of categories) {
      const itemCount = category.lineItems?.length || 0
      totalLineItems += itemCount

      if (itemCount >= 2 && itemCount <= 10) {
        categoriesWithGoodItemCount++
      }
    }

    if (categories.length > 0) {
      structureScore += (categoriesWithGoodItemCount / categories.length) * 0.2
    }

    // Hierarchical organization
    const hasHierarchy = categories.some((cat: any) => 
      cat.lineItems?.some((item: any) => item.level > 1)
    )
    if (hasHierarchy) {
      structureScore += 0.1
    }

    return Math.max(0, Math.min(1, structureScore))
  }

  /**
   * Calculate overall score from dimensions
   */
  private calculateOverallScore(dimensions: QualityDimensions): number {
    const weights = {
      accuracy: 0.25,
      completeness: 0.20,
      consistency: 0.15,
      usability: 0.15,
      performance: 0.05,
      industryAlignment: 0.10,
      formulaQuality: 0.05,
      structureQuality: 0.05
    }

    return Object.entries(weights).reduce((total, [dimension, weight]) => {
      return total + (dimensions[dimension as keyof QualityDimensions] * weight)
    }, 0)
  }

  /**
   * Get benchmark comparison for a score
   */
  private getBenchmarkComparison(score: number, document: any): BenchmarkComparison {
    const benchmarkKey = `${document.industry}-${document.documentType}-${document.complexity}`
    const benchmark = this.benchmarks.get(benchmarkKey)

    if (!benchmark) {
      return {
        industryAverage: 0.75,
        documentTypeAverage: 0.75,
        complexityAverage: 0.75,
        percentile: 50,
        ranking: 'average'
      }
    }

    const percentile = this.calculatePercentile(score, benchmark.averageScore, benchmark.standardDeviation)
    const ranking = this.getRanking(percentile)

    return {
      industryAverage: benchmark.averageScore,
      documentTypeAverage: benchmark.averageScore,
      complexityAverage: benchmark.averageScore,
      percentile,
      ranking
    }
  }

  /**
   * Analyze quality trends over time
   */
  analyzeQualityTrends(timeframe: 'daily' | 'weekly' | 'monthly' = 'weekly'): QualityTrend {
    const dataPoints = this.aggregateQualityData(timeframe)
    const trend = this.calculateTrend(dataPoints)
    const trendStrength = this.calculateTrendStrength(dataPoints)
    const projectedScore = this.projectFutureScore(dataPoints, trend)

    return {
      timeframe,
      dataPoints,
      trend,
      trendStrength,
      projectedScore
    }
  }

  /**
   * Evaluate quality gates
   */
  evaluateQualityGates(qualityScore: QualityScore): {
    passed: boolean
    results: Array<{ gate: QualityGate; passed: boolean; actualValue: number }>
  } {
    const results: Array<{ gate: QualityGate; passed: boolean; actualValue: number }> = []
    let allPassed = true

    for (const gate of this.qualityGates.filter(g => g.enabled)) {
      const actualValue = gate.dimension === 'overall' ? 
        qualityScore.overall : 
        qualityScore.dimensions[gate.dimension]

      const passed = actualValue >= gate.threshold
      
      if (!passed && gate.severity === 'blocking') {
        allPassed = false
      }

      results.push({ gate, passed, actualValue })
    }

    return { passed: allPassed, results }
  }

  /**
   * Generate quality improvement recommendations
   */
  generateImprovementRecommendations(qualityScore: QualityScore): string[] {
    const recommendations: string[] = []
    const dimensions = qualityScore.dimensions

    if (dimensions.accuracy < 0.8) {
      recommendations.push('Review and validate all formulas for mathematical correctness')
      recommendations.push('Add more comprehensive error checking and validation')
    }

    if (dimensions.completeness < 0.7) {
      recommendations.push('Add missing required sections for this document type')
      recommendations.push('Include more comprehensive line items and metrics')
    }

    if (dimensions.consistency < 0.8) {
      recommendations.push('Standardize naming conventions across all sections')
      recommendations.push('Ensure consistent structure and organization')
    }

    if (dimensions.usability < 0.7) {
      recommendations.push('Simplify document structure and improve navigation')
      recommendations.push('Add more detailed explanations and descriptions')
    }

    if (dimensions.industryAlignment < 0.6) {
      recommendations.push('Include more industry-specific metrics and standards')
      recommendations.push('Align formulas with industry best practices')
    }

    if (dimensions.formulaQuality < 0.7) {
      recommendations.push('Improve formula documentation and explanations')
      recommendations.push('Optimize formula complexity and readability')
    }

    if (dimensions.structureQuality < 0.7) {
      recommendations.push('Reorganize document structure for better clarity')
      recommendations.push('Balance the number of categories and line items')
    }

    return recommendations
  }

  // Helper methods and initialization
  private initializeBenchmarks(): void {
    // Initialize with sample benchmarks (in real system, load from database)
    this.benchmarks.set('saas-profitability-analysis-intermediate', {
      industry: 'saas',
      documentType: 'profitability-analysis',
      complexity: 'intermediate',
      averageScore: 0.82,
      standardDeviation: 0.12,
      sampleSize: 150,
      lastUpdated: new Date()
    })

    this.benchmarks.set('manufacturing-break-even-analysis-basic', {
      industry: 'manufacturing',
      documentType: 'break-even-analysis',
      complexity: 'basic',
      averageScore: 0.78,
      standardDeviation: 0.15,
      sampleSize: 89,
      lastUpdated: new Date()
    })

    this.benchmarks.set('healthcare-roi-analysis-advanced', {
      industry: 'healthcare',
      documentType: 'roi-analysis',
      complexity: 'advanced',
      averageScore: 0.85,
      standardDeviation: 0.10,
      sampleSize: 67,
      lastUpdated: new Date()
    })
  }

  private initializeQualityGates(): void {
    this.qualityGates = [
      {
        id: 'minimum_overall_quality',
        name: 'Minimum Overall Quality',
        description: 'Document must meet minimum overall quality threshold',
        threshold: 0.70,
        dimension: 'overall',
        severity: 'blocking',
        enabled: true
      },
      {
        id: 'accuracy_gate',
        name: 'Accuracy Gate',
        description: 'Document must be mathematically accurate',
        threshold: 0.85,
        dimension: 'accuracy',
        severity: 'blocking',
        enabled: true
      },
      {
        id: 'completeness_gate',
        name: 'Completeness Gate',
        description: 'Document must be reasonably complete',
        threshold: 0.75,
        dimension: 'completeness',
        severity: 'warning',
        enabled: true
      },
      {
        id: 'usability_gate',
        name: 'Usability Gate',
        description: 'Document must be user-friendly',
        threshold: 0.70,
        dimension: 'usability',
        severity: 'warning',
        enabled: true
      }
    ]
  }

  private calculateConfidence(dimensions: QualityDimensions): number {
    // Calculate confidence based on consistency of dimension scores
    const scores = Object.values(dimensions)
    const average = scores.reduce((sum, score) => sum + score, 0) / scores.length
    const variance = scores.reduce((sum, score) => sum + Math.pow(score - average, 2), 0) / scores.length
    const standardDeviation = Math.sqrt(variance)
    
    // Lower standard deviation = higher confidence
    return Math.max(0.5, 1 - (standardDeviation * 2))
  }

  private calculatePercentile(score: number, average: number, stdDev: number): number {
    // Simple percentile calculation using normal distribution approximation
    const zScore = (score - average) / stdDev
    return Math.max(0, Math.min(100, 50 + (zScore * 34.13))) // Approximate percentile
  }

  private getRanking(percentile: number): 'excellent' | 'good' | 'average' | 'below_average' | 'poor' {
    if (percentile >= 90) return 'excellent'
    if (percentile >= 75) return 'good'
    if (percentile >= 40) return 'average'
    if (percentile >= 25) return 'below_average'
    return 'poor'
  }

  private aggregateQualityData(timeframe: 'daily' | 'weekly' | 'monthly'): QualityDataPoint[] {
    // Simulate aggregated data (in real system, query from database)
    const dataPoints: QualityDataPoint[] = []
    const now = new Date()
    const periods = timeframe === 'daily' ? 30 : timeframe === 'weekly' ? 12 : 6

    for (let i = periods; i >= 0; i--) {
      const timestamp = new Date(now)
      if (timeframe === 'daily') {
        timestamp.setDate(timestamp.getDate() - i)
      } else if (timeframe === 'weekly') {
        timestamp.setDate(timestamp.getDate() - (i * 7))
      } else {
        timestamp.setMonth(timestamp.getMonth() - i)
      }

      dataPoints.push({
        timestamp,
        score: 0.75 + (Math.random() * 0.2) - 0.1, // Simulate scores around 0.75
        documentCount: Math.floor(Math.random() * 50) + 10,
        averageComplexity: ['basic', 'intermediate', 'advanced'][Math.floor(Math.random() * 3)]
      })
    }

    return dataPoints
  }

  private calculateTrend(dataPoints: QualityDataPoint[]): 'improving' | 'stable' | 'declining' {
    if (dataPoints.length < 2) return 'stable'

    const firstHalf = dataPoints.slice(0, Math.floor(dataPoints.length / 2))
    const secondHalf = dataPoints.slice(Math.floor(dataPoints.length / 2))

    const firstAvg = firstHalf.reduce((sum, dp) => sum + dp.score, 0) / firstHalf.length
    const secondAvg = secondHalf.reduce((sum, dp) => sum + dp.score, 0) / secondHalf.length

    const difference = secondAvg - firstAvg

    if (difference > 0.05) return 'improving'
    if (difference < -0.05) return 'declining'
    return 'stable'
  }

  private calculateTrendStrength(dataPoints: QualityDataPoint[]): number {
    if (dataPoints.length < 2) return 0

    // Calculate linear regression slope as trend strength
    const n = dataPoints.length
    const sumX = dataPoints.reduce((sum, _, i) => sum + i, 0)
    const sumY = dataPoints.reduce((sum, dp) => sum + dp.score, 0)
    const sumXY = dataPoints.reduce((sum, dp, i) => sum + (i * dp.score), 0)
    const sumXX = dataPoints.reduce((sum, _, i) => sum + (i * i), 0)

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX)
    return Math.abs(slope) // Return absolute value as strength
  }

  private projectFutureScore(dataPoints: QualityDataPoint[], trend: string): number {
    if (dataPoints.length === 0) return 0.75

    const currentScore = dataPoints[dataPoints.length - 1].score
    const trendStrength = this.calculateTrendStrength(dataPoints)

    switch (trend) {
      case 'improving':
        return Math.min(1, currentScore + (trendStrength * 5))
      case 'declining':
        return Math.max(0, currentScore - (trendStrength * 5))
      default:
        return currentScore
    }
  }

  // Additional helper methods (simplified implementations)
  private isValidFormulaSyntax(expression: string): boolean {
    try {
      // Basic syntax validation
      const validPattern = /^[a-zA-Z0-9_\-+*/().\s]+$/
      return validPattern.test(expression) && this.hasBalancedParentheses(expression)
    } catch {
      return false
    }
  }

  private hasBalancedParentheses(expression: string): boolean {
    let balance = 0
    for (const char of expression) {
      if (char === '(') balance++
      if (char === ')') balance--
      if (balance < 0) return false
    }
    return balance === 0
  }

  private hasRequiredIndustryMetrics(document: any): boolean {
    const industryMetrics = this.getIndustryStandards(document.industry).requiredMetrics || []
    return industryMetrics.some(metric => this.hasMetric(document, metric))
  }

  private hasMetric(document: any, metric: string): boolean {
    const documentText = JSON.stringify(document).toLowerCase()
    return documentText.includes(metric.toLowerCase())
  }

  private hasStandardFormula(document: any, formula: any): boolean {
    if (!document.formulas?.formulas) return false
    return document.formulas.formulas.some((f: any) => 
      f.expression.toLowerCase().includes(formula.pattern.toLowerCase())
    )
  }

  private getRequiredSections(documentType: string, industry: string): string[] {
    const sections: Record<string, string[]> = {
      'profitability-analysis': ['Revenue', 'Costs', 'Profit', 'Metrics'],
      'break-even-analysis': ['Fixed Costs', 'Variable Costs', 'Break-even Point'],
      'cash-flow-forecast': ['Operating', 'Investing', 'Financing'],
      'roi-analysis': ['Investment', 'Returns', 'NPV', 'IRR']
    }
    return sections[documentType] || []
  }

  private getPresentSections(document: any): string[] {
    return document.structure?.categories?.map((cat: any) => cat.name) || []
  }

  private getTotalLineItems(document: any): number {
    return document.structure?.categories?.reduce((sum: number, cat: any) => 
      sum + (cat.lineItems?.length || 0), 0) || 0
  }

  private getExpectedLineItems(documentType: string, complexity: string): number {
    const base = { basic: 8, intermediate: 15, advanced: 25 }
    return base[complexity as keyof typeof base] || 10
  }

  private getCalculatedFields(document: any): any[] {
    return document.structure?.categories?.flatMap((cat: any) => 
      cat.lineItems?.filter((item: any) => item.isCalculated) || []
    ) || []
  }

  private checkNamingConsistency(document: any): number {
    // Simplified naming consistency check
    return 0.9 // Assume good consistency for now
  }

  private checkStructuralConsistency(document: any): number {
    // Simplified structural consistency check
    return 0.85 // Assume good consistency for now
  }

  private getAverageLineItemsPerCategory(document: any): number {
    const categories = document.structure?.categories || []
    if (categories.length === 0) return 0
    
    const totalItems = categories.reduce((sum: number, cat: any) => 
      sum + (cat.lineItems?.length || 0), 0)
    return totalItems / categories.length
  }

  private getIndustryStandards(industry: string): { requiredMetrics: string[]; standardFormulas: any[] } {
    const standards: Record<string, any> = {
      'saas': {
        requiredMetrics: ['mrr', 'arr', 'churn', 'cac', 'ltv'],
        standardFormulas: [
          { pattern: 'mrr.*12', metric: 'arr' },
          { pattern: 'churned.*starting', metric: 'churn' }
        ]
      },
      'manufacturing': {
        requiredMetrics: ['cogs', 'inventory_turnover', 'capacity_utilization'],
        standardFormulas: [
          { pattern: 'materials.*labor', metric: 'cogs' }
        ]
      }
    }
    return standards[industry] || { requiredMetrics: [], standardFormulas: [] }
  }

  private getFormulaComplexity(expression: string): number {
    // Simple complexity measure based on operators and parentheses
    const operators = (expression.match(/[+\-*/]/g) || []).length
    const parentheses = (expression.match(/[()]/g) || []).length
    const variables = (expression.match(/[a-zA-Z][a-zA-Z0-9_]*/g) || []).length
    
    return Math.min(1, (operators + parentheses + variables) / 20)
  }
}

describe('Quality Metrics and Scoring System', () => {
  let qualitySystem: QualityMetricsSystem

  beforeAll(() => {
    qualitySystem = new QualityMetricsSystem()
  })

  describe('Quality Score Calculation', () => {
    it('should calculate comprehensive quality score for high-quality SaaS document', () => {
      const highQualitySaaSDoc = {
        id: 'quality-test-1',
        documentType: 'profitability-analysis',
        industry: 'saas',
        complexity: 'intermediate',
        structure: {
          categories: [
            {
              name: 'Revenue Metrics',
              lineItems: [
                { id: 'mrr', name: 'Monthly Recurring Revenue', isCalculated: false },
                { id: 'arr', name: 'Annual Recurring Revenue', isCalculated: true },
                { id: 'expansion_revenue', name: 'Expansion Revenue', isCalculated: false }
              ]
            },
            {
              name: 'Customer Metrics',
              lineItems: [
                { id: 'churn_rate', name: 'Monthly Churn Rate', isCalculated: true },
                { id: 'cac', name: 'Customer Acquisition Cost', isCalculated: false },
                { id: 'ltv', name: 'Customer Lifetime Value', isCalculated: true }
              ]
            },
            {
              name: 'Profitability',
              lineItems: [
                { id: 'gross_margin', name: 'Gross Margin', isCalculated: true },
                { id: 'net_profit', name: 'Net Profit', isCalculated: true }
              ]
            }
          ]
        },
        formulas: {
          formulas: [
            {
              lineItemId: 'arr',
              expression: 'mrr * 12',
              description: 'Annual Recurring Revenue calculated as MRR times 12 months',
              dependencies: ['mrr']
            },
            {
              lineItemId: 'ltv',
              expression: 'mrr / churn_rate',
              description: 'Customer Lifetime Value based on monthly revenue and churn',
              dependencies: ['mrr', 'churn_rate']
            },
            {
              lineItemId: 'gross_margin',
              expression: '(total_revenue - cogs) / total_revenue',
              description: 'Gross margin percentage',
              dependencies: ['total_revenue', 'cogs']
            }
          ]
        },
        metadata: {
          performance: {
            generationTime: 800,
            memoryUsage: 5 * 1024 * 1024 // 5MB
          }
        }
      }

      const qualityScore = qualitySystem.calculateQualityScore(highQualitySaaSDoc)

      expect(qualityScore.overall).toBeGreaterThan(0.80)
      expect(qualityScore.dimensions.accuracy).toBeGreaterThan(0.85)
      expect(qualityScore.dimensions.completeness).toBeGreaterThan(0.75)
      expect(qualityScore.dimensions.industryAlignment).toBeGreaterThan(0.80)
      expect(qualityScore.dimensions.formulaQuality).toBeGreaterThan(0.70)
      expect(qualityScore.metadata.confidence).toBeGreaterThan(0.70)
      expect(qualityScore.metadata.benchmarkComparison?.ranking).toMatch(/excellent|good/)
    })

    it('should calculate lower score for incomplete document', () => {
      const incompleteDoc = {
        id: 'quality-test-2',
        documentType: 'profitability-analysis',
        industry: 'saas',
        complexity: 'basic',
        structure: {
          categories: [
            {
              name: 'Revenue',
              lineItems: [
                { id: 'sales', name: 'Sales Revenue', isCalculated: false }
              ]
            }
          ]
        },
        formulas: { formulas: [] },
        metadata: {}
      }

      const qualityScore = qualitySystem.calculateQualityScore(incompleteDoc)

      expect(qualityScore.overall).toBeLessThan(0.70)
      expect(qualityScore.dimensions.completeness).toBeLessThan(0.60)
      expect(qualityScore.dimensions.industryAlignment).toBeLessThan(0.70)
      expect(qualityScore.dimensions.formulaQuality).toBeLessThan(0.60)
    })

    it('should handle documents with validation errors', () => {
      const docWithErrors = {
        id: 'quality-test-3',
        documentType: 'break-even-analysis',
        industry: 'manufacturing',
        complexity: 'intermediate',
        structure: {
          categories: [
            {
              name: 'Costs',
              lineItems: [
                { id: 'fixed_costs', name: 'Fixed Costs' },
                { id: 'variable_costs', name: 'Variable Costs' }
              ]
            }
          ]
        },
        formulas: {
          formulas: [
            {
              lineItemId: 'break_even',
              expression: 'fixed_costs / (price - variable_cost', // Missing closing parenthesis
              description: 'Break-even calculation'
            }
          ]
        }
      }

      const validationResults = {
        errors: [
          { severity: 'critical', message: 'Formula syntax error' },
          { severity: 'high', message: 'Missing required section' }
        ],
        warnings: [
          { type: 'consistency', message: 'Inconsistent naming' }
        ]
      }

      const qualityScore = qualitySystem.calculateQualityScore(docWithErrors, validationResults)

      expect(qualityScore.overall).toBeLessThan(0.65)
      expect(qualityScore.dimensions.accuracy).toBeLessThan(0.70)
      expect(qualityScore.dimensions.consistency).toBeLessThan(0.80)
    })
  })

  describe('Quality Dimensions', () => {
    it('should calculate accuracy dimension correctly', () => {
      const accurateDoc = {
        id: 'accuracy-test',
        documentType: 'roi-analysis',
        industry: 'healthcare',
        complexity: 'advanced',
        structure: {
          categories: [
            {
              name: 'Investment Analysis',
              lineItems: [
                { id: 'npv', name: 'Net Present Value', isCalculated: true },
                { id: 'irr', name: 'Internal Rate of Return', isCalculated: true }
              ]
            }
          ]
        },
        formulas: {
          formulas: [
            {
              lineItemId: 'npv',
              expression: 'sum(cash_flows / (1 + discount_rate)^periods)',
              description: 'NPV calculation with proper discounting'
            }
          ]
        }
      }

      const qualityScore = qualitySystem.calculateQualityScore(accurateDoc)
      expect(qualityScore.dimensions.accuracy).toBeGreaterThan(0.80)
    })

    it('should calculate completeness dimension correctly', () => {
      const completeDoc = {
        id: 'completeness-test',
        documentType: 'cash-flow-forecast',
        industry: 'technology',
        complexity: 'intermediate',
        structure: {
          categories: [
            {
              name: 'Operating Activities',
              lineItems: [
                { id: 'net_income', name: 'Net Income' },
                { id: 'depreciation', name: 'Depreciation' },
                { id: 'working_capital', name: 'Working Capital Changes' }
              ]
            },
            {
              name: 'Investing Activities',
              lineItems: [
                { id: 'capex', name: 'Capital Expenditures' },
                { id: 'acquisitions', name: 'Acquisitions' }
              ]
            },
            {
              name: 'Financing Activities',
              lineItems: [
                { id: 'debt_issuance', name: 'Debt Issuance' },
                { id: 'equity_raise', name: 'Equity Raised' }
              ]
            }
          ]
        },
        formulas: {
          formulas: [
            {
              lineItemId: 'operating_cash_flow',
              expression: 'net_income + depreciation + working_capital',
              description: 'Operating cash flow calculation'
            }
          ]
        }
      }

      const qualityScore = qualitySystem.calculateQualityScore(completeDoc)
      expect(qualityScore.dimensions.completeness).toBeGreaterThan(0.75)
    })

    it('should calculate usability dimension correctly', () => {
      const usableDoc = {
        id: 'usability-test',
        documentType: 'profitability-analysis',
        industry: 'retail',
        complexity: 'basic',
        structure: {
          categories: [
            {
              name: 'Revenue Streams',
              lineItems: [
                { id: 'product_sales', name: 'Product Sales' },
                { id: 'service_revenue', name: 'Service Revenue' },
                { id: 'total_revenue', name: 'Total Revenue', isCalculated: true }
              ]
            },
            {
              name: 'Cost Structure',
              lineItems: [
                { id: 'cogs', name: 'Cost of Goods Sold' },
                { id: 'operating_expenses', name: 'Operating Expenses' },
                { id: 'total_costs', name: 'Total Costs', isCalculated: true }
              ]
            },
            {
              name: 'Profitability Metrics',
              lineItems: [
                { id: 'gross_profit', name: 'Gross Profit', isCalculated: true },
                { id: 'net_profit', name: 'Net Profit', isCalculated: true },
                { id: 'profit_margin', name: 'Profit Margin %', isCalculated: true }
              ]
            }
          ]
        },
        formulas: {
          formulas: [
            {
              lineItemId: 'total_revenue',
              expression: 'product_sales + service_revenue',
              description: 'Sum of all revenue streams for comprehensive total'
            },
            {
              lineItemId: 'gross_profit',
              expression: 'total_revenue - cogs',
              description: 'Gross profit after deducting direct costs of goods sold'
            },
            {
              lineItemId: 'profit_margin',
              expression: 'net_profit / total_revenue',
              description: 'Net profit margin as percentage of total revenue'
            }
          ]
        }
      }

      const qualityScore = qualitySystem.calculateQualityScore(usableDoc)
      expect(qualityScore.dimensions.usability).toBeGreaterThan(0.70)
      expect(qualityScore.dimensions.structureQuality).toBeGreaterThan(0.70)
    })
  })

  describe('Quality Gates', () => {
    it('should evaluate quality gates correctly', () => {
      const qualityScore = {
        overall: 0.85,
        dimensions: {
          accuracy: 0.90,
          completeness: 0.80,
          consistency: 0.85,
          usability: 0.75,
          performance: 0.80,
          industryAlignment: 0.85,
          formulaQuality: 0.80,
          structureQuality: 0.75
        },
        metadata: {
          assessmentDate: new Date(),
          documentId: 'gate-test-1',
          documentType: 'profitability-analysis',
          industry: 'saas',
          complexity: 'intermediate',
          assessmentMethod: 'automated' as const,
          confidence: 0.85
        }
      }

      const gateResults = qualitySystem.evaluateQualityGates(qualityScore)

      expect(gateResults.passed).toBe(true)
      expect(gateResults.results).toHaveLength(4) // 4 quality gates defined
      expect(gateResults.results.every(r => r.passed)).toBe(true)
    })

    it('should fail quality gates for poor quality document', () => {
      const poorQualityScore = {
        overall: 0.60,
        dimensions: {
          accuracy: 0.65,
          completeness: 0.50,
          consistency: 0.70,
          usability: 0.60,
          performance: 0.70,
          industryAlignment: 0.55,
          formulaQuality: 0.50,
          structureQuality: 0.60
        },
        metadata: {
          assessmentDate: new Date(),
          documentId: 'gate-test-2',
          documentType: 'break-even-analysis',
          industry: 'manufacturing',
          complexity: 'basic',
          assessmentMethod: 'automated' as const,
          confidence: 0.70
        }
      }

      const gateResults = qualitySystem.evaluateQualityGates(poorQualityScore)

      expect(gateResults.passed).toBe(false)
      expect(gateResults.results.some(r => !r.passed && r.gate.severity === 'blocking')).toBe(true)
    })
  })

  describe('Quality Trends Analysis', () => {
    it('should analyze quality trends over time', () => {
      const trends = qualitySystem.analyzeQualityTrends('weekly')

      expect(trends.timeframe).toBe('weekly')
      expect(trends.dataPoints).toHaveLength(13) // 12 weeks + current
      expect(trends.trend).toMatch(/improving|stable|declining/)
      expect(trends.trendStrength).toBeGreaterThanOrEqual(0)
      expect(trends.projectedScore).toBeGreaterThanOrEqual(0)
      expect(trends.projectedScore).toBeLessThanOrEqual(1)
    })

    it('should calculate different trends for different timeframes', () => {
      const dailyTrends = qualitySystem.analyzeQualityTrends('daily')
      const monthlyTrends = qualitySystem.analyzeQualityTrends('monthly')

      expect(dailyTrends.dataPoints.length).toBeGreaterThan(monthlyTrends.dataPoints.length)
      expect(dailyTrends.timeframe).toBe('daily')
      expect(monthlyTrends.timeframe).toBe('monthly')
    })
  })

  describe('Improvement Recommendations', () => {
    it('should generate relevant improvement recommendations', () => {
      const lowQualityScore = {
        overall: 0.65,
        dimensions: {
          accuracy: 0.70,
          completeness: 0.60,
          consistency: 0.75,
          usability: 0.65,
          performance: 0.80,
          industryAlignment: 0.55,
          formulaQuality: 0.60,
          structureQuality: 0.65
        },
        metadata: {
          assessmentDate: new Date(),
          documentId: 'recommendations-test',
          documentType: 'profitability-analysis',
          industry: 'saas',
          complexity: 'intermediate',
          assessmentMethod: 'automated' as const,
          confidence: 0.75
        }
      }

      const recommendations = qualitySystem.generateImprovementRecommendations(lowQualityScore)

      expect(recommendations).toContain('Add missing required sections for this document type')
      expect(recommendations).toContain('Include more industry-specific metrics and standards')
      expect(recommendations).toContain('Improve formula documentation and explanations')
      expect(recommendations).toContain('Simplify document structure and improve navigation')
      expect(recommendations.length).toBeGreaterThan(3)
    })

    it('should generate fewer recommendations for high-quality documents', () => {
      const highQualityScore = {
        overall: 0.90,
        dimensions: {
          accuracy: 0.95,
          completeness: 0.90,
          consistency: 0.90,
          usability: 0.85,
          performance: 0.90,
          industryAlignment: 0.90,
          formulaQuality: 0.85,
          structureQuality: 0.85
        },
        metadata: {
          assessmentDate: new Date(),
          documentId: 'high-quality-test',
          documentType: 'profitability-analysis',
          industry: 'saas',
          complexity: 'advanced',
          assessmentMethod: 'automated' as const,
          confidence: 0.90
        }
      }

      const recommendations = qualitySystem.generateImprovementRecommendations(highQualityScore)

      expect(recommendations.length).toBeLessThan(3) // Should have few or no recommendations
    })
  })

  describe('Benchmark Comparison', () => {
    it('should provide accurate benchmark comparisons', () => {
      const testDoc = {
        id: 'benchmark-test',
        documentType: 'profitability-analysis',
        industry: 'saas',
        complexity: 'intermediate'
      }

      const qualityScore = qualitySystem.calculateQualityScore(testDoc)
      const benchmark = qualityScore.metadata.benchmarkComparison

      expect(benchmark).toBeDefined()
      expect(benchmark!.industryAverage).toBeGreaterThan(0)
      expect(benchmark!.percentile).toBeGreaterThanOrEqual(0)
      expect(benchmark!.percentile).toBeLessThanOrEqual(100)
      expect(['excellent', 'good', 'average', 'below_average', 'poor']).toContain(benchmark!.ranking)
    })
  })
})