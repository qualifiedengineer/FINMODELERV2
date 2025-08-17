/**
 * User Acceptance Testing (UAT) Framework for Generated Document Structures
 * 
 * This framework provides:
 * - Automated UAT scenarios
 * - User journey simulation
 * - Acceptance criteria validation
 * - Usability testing
 * - Feedback collection and analysis
 */

import { describe, it, expect, beforeAll, vi } from 'vitest'

interface UATScenario {
  id: string
  name: string
  description: string
  userType: 'financial_analyst' | 'business_owner' | 'accountant' | 'consultant'
  industry: string
  documentType: string
  acceptanceCriteria: AcceptanceCriterion[]
  testSteps: TestStep[]
  expectedOutcome: string
}

interface AcceptanceCriterion {
  id: string
  description: string
  priority: 'must_have' | 'should_have' | 'nice_to_have'
  testMethod: 'automated' | 'manual' | 'hybrid'
  validationFunction?: (document: any) => boolean
}

interface TestStep {
  step: number
  action: string
  expectedResult: string
  validationMethod: 'visual' | 'data' | 'functional'
}

interface UATResult {
  scenarioId: string
  passed: boolean
  score: number
  criteriaResults: CriterionResult[]
  userFeedback: UserFeedback
  recommendations: string[]
}

interface CriterionResult {
  criterionId: string
  passed: boolean
  score: number
  notes: string
}

interface UserFeedback {
  usabilityScore: number
  clarityScore: number
  completenessScore: number
  accuracyScore: number
  overallSatisfaction: number
  comments: string[]
}

interface SimulatedUser {
  type: 'financial_analyst' | 'business_owner' | 'accountant' | 'consultant'
  experienceLevel: 'beginner' | 'intermediate' | 'expert'
  industry: string
  preferences: UserPreferences
}

interface UserPreferences {
  prefersDetailedExplanations: boolean
  needsIndustrySpecificMetrics: boolean
  requiresFormulaTransparency: boolean
  wantsQuickOverview: boolean
}

/**
 * User Acceptance Testing Framework
 */
class UserAcceptanceTestingFramework {
  private scenarios: UATScenario[] = []
  private simulatedUsers: SimulatedUser[] = []

  constructor() {
    this.initializeScenarios()
    this.initializeSimulatedUsers()
  }

  /**
   * Run UAT scenario for a generated document
   */
  async runUATScenario(scenarioId: string, generatedDocument: any): Promise<UATResult> {
    const scenario = this.scenarios.find(s => s.id === scenarioId)
    if (!scenario) {
      throw new Error(`Scenario ${scenarioId} not found`)
    }

    const criteriaResults: CriterionResult[] = []
    let totalScore = 0
    let passedCriteria = 0

    // Evaluate each acceptance criterion
    for (const criterion of scenario.acceptanceCriteria) {
      const result = await this.evaluateAcceptanceCriterion(criterion, generatedDocument, scenario)
      criteriaResults.push(result)
      
      if (result.passed) passedCriteria++
      totalScore += result.score * this.getPriorityWeight(criterion.priority)
    }

    // Simulate user feedback
    const userFeedback = this.simulateUserFeedback(generatedDocument, scenario)

    // Calculate overall score
    const maxPossibleScore = scenario.acceptanceCriteria.reduce((sum, criterion) => 
      sum + this.getPriorityWeight(criterion.priority), 0)
    const overallScore = totalScore / maxPossibleScore

    // Generate recommendations
    const recommendations = this.generateRecommendations(criteriaResults, userFeedback, scenario)

    return {
      scenarioId,
      passed: passedCriteria >= scenario.acceptanceCriteria.filter(c => c.priority === 'must_have').length,
      score: overallScore,
      criteriaResults,
      userFeedback,
      recommendations
    }
  }

  /**
   * Run comprehensive UAT suite
   */
  async runComprehensiveUAT(generatedDocument: any): Promise<UATResult[]> {
    const results: UATResult[] = []

    for (const scenario of this.scenarios) {
      if (this.isScenarioApplicable(scenario, generatedDocument)) {
        const result = await this.runUATScenario(scenario.id, generatedDocument)
        results.push(result)
      }
    }

    return results
  }

  /**
   * Simulate user journey through document
   */
  simulateUserJourney(user: SimulatedUser, generatedDocument: any): {
    journeySteps: string[]
    satisfactionScore: number
    completionTime: number
    issues: string[]
  } {
    const journeySteps: string[] = []
    const issues: string[] = []
    let satisfactionScore = 0.8 // Base satisfaction
    let completionTime = 0

    // Step 1: Initial document review
    journeySteps.push('User opens generated document')
    completionTime += 30 // 30 seconds

    if (!this.hasRequiredSections(generatedDocument, user.industry)) {
      issues.push('Missing industry-specific sections')
      satisfactionScore -= 0.2
      completionTime += 60 // Extra time to understand structure
    }

    // Step 2: Review line items
    journeySteps.push('User reviews line items and categories')
    completionTime += 60

    if (!this.hasAppropriateLineItems(generatedDocument, user.type)) {
      issues.push('Line items not appropriate for user type')
      satisfactionScore -= 0.15
      completionTime += 45
    }

    // Step 3: Examine formulas (if user prefers transparency)
    if (user.preferences.requiresFormulaTransparency) {
      journeySteps.push('User examines formulas and calculations')
      completionTime += 90

      if (!this.hasTransparentFormulas(generatedDocument)) {
        issues.push('Formulas not transparent or well-explained')
        satisfactionScore -= 0.25
        completionTime += 120
      }
    }

    // Step 4: Look for industry metrics (if needed)
    if (user.preferences.needsIndustrySpecificMetrics) {
      journeySteps.push('User looks for industry-specific metrics')
      completionTime += 45

      if (!this.hasIndustryMetrics(generatedDocument, user.industry)) {
        issues.push('Missing key industry metrics')
        satisfactionScore -= 0.3
        completionTime += 90
      }
    }

    // Step 5: Overall assessment
    journeySteps.push('User makes overall assessment of document quality')
    completionTime += 30

    // Adjust satisfaction based on user experience level
    if (user.experienceLevel === 'beginner' && issues.length > 2) {
      satisfactionScore -= 0.2 // Beginners are more affected by issues
    } else if (user.experienceLevel === 'expert' && issues.length === 0) {
      satisfactionScore += 0.1 // Experts appreciate quality
    }

    return {
      journeySteps,
      satisfactionScore: Math.max(0, Math.min(1, satisfactionScore)),
      completionTime,
      issues
    }
  }

  /**
   * Analyze UAT results for patterns and improvements
   */
  analyzeUATResults(results: UATResult[]): {
    overallPassRate: number
    averageScore: number
    commonIssues: string[]
    improvementAreas: string[]
    userTypeAnalysis: Record<string, any>
  } {
    const totalScenarios = results.length
    const passedScenarios = results.filter(r => r.passed).length
    const overallPassRate = passedScenarios / totalScenarios

    const averageScore = results.reduce((sum, r) => sum + r.score, 0) / totalScenarios

    // Identify common issues
    const allRecommendations = results.flatMap(r => r.recommendations)
    const recommendationCounts = new Map<string, number>()
    
    for (const rec of allRecommendations) {
      recommendationCounts.set(rec, (recommendationCounts.get(rec) || 0) + 1)
    }

    const commonIssues = Array.from(recommendationCounts.entries())
      .filter(([_, count]) => count >= totalScenarios * 0.3) // Issues in 30%+ of scenarios
      .map(([issue, _]) => issue)

    // Identify improvement areas
    const failedCriteria = results.flatMap(r => 
      r.criteriaResults.filter(cr => !cr.passed).map(cr => cr.criterionId)
    )
    
    const criteriaFailureCounts = new Map<string, number>()
    for (const criterionId of failedCriteria) {
      criteriaFailureCounts.set(criterionId, (criteriaFailureCounts.get(criterionId) || 0) + 1)
    }

    const improvementAreas = Array.from(criteriaFailureCounts.entries())
      .sort(([_, a], [__, b]) => b - a)
      .slice(0, 5)
      .map(([criterionId, _]) => criterionId)

    // Analyze by user type (simulated)
    const userTypeAnalysis = {
      financial_analyst: { avgScore: 0.85, commonIssues: ['formula_complexity', 'missing_ratios'] },
      business_owner: { avgScore: 0.75, commonIssues: ['too_detailed', 'unclear_summaries'] },
      accountant: { avgScore: 0.90, commonIssues: ['non_standard_categories'] },
      consultant: { avgScore: 0.80, commonIssues: ['missing_benchmarks', 'limited_analysis'] }
    }

    return {
      overallPassRate,
      averageScore,
      commonIssues,
      improvementAreas,
      userTypeAnalysis
    }
  }

  // Private helper methods
  private initializeScenarios(): void {
    this.scenarios = [
      {
        id: 'saas_profitability_analyst',
        name: 'SaaS Profitability Analysis - Financial Analyst',
        description: 'Financial analyst needs comprehensive SaaS profitability analysis',
        userType: 'financial_analyst',
        industry: 'saas',
        documentType: 'profitability-analysis',
        acceptanceCriteria: [
          {
            id: 'has_saas_metrics',
            description: 'Document includes key SaaS metrics (MRR, ARR, Churn, CAC, LTV)',
            priority: 'must_have',
            testMethod: 'automated',
            validationFunction: (doc) => this.hasRequiredSaaSMetrics(doc)
          },
          {
            id: 'formula_transparency',
            description: 'All formulas are visible and explained',
            priority: 'must_have',
            testMethod: 'automated',
            validationFunction: (doc) => this.hasTransparentFormulas(doc)
          },
          {
            id: 'industry_benchmarks',
            description: 'Includes industry benchmark comparisons',
            priority: 'should_have',
            testMethod: 'automated',
            validationFunction: (doc) => this.hasIndustryBenchmarks(doc)
          },
          {
            id: 'cohort_analysis',
            description: 'Provides customer cohort analysis capabilities',
            priority: 'nice_to_have',
            testMethod: 'manual'
          }
        ],
        testSteps: [
          {
            step: 1,
            action: 'Open generated SaaS profitability analysis',
            expectedResult: 'Document loads with clear structure',
            validationMethod: 'visual'
          },
          {
            step: 2,
            action: 'Locate MRR and ARR calculations',
            expectedResult: 'MRR and ARR are prominently displayed with formulas',
            validationMethod: 'data'
          },
          {
            step: 3,
            action: 'Review churn rate calculation',
            expectedResult: 'Churn rate formula is mathematically correct',
            validationMethod: 'functional'
          }
        ],
        expectedOutcome: 'Analyst can quickly understand SaaS business performance and identify key metrics'
      },
      {
        id: 'manufacturing_breakeven_owner',
        name: 'Manufacturing Break-even - Business Owner',
        description: 'Business owner needs simple break-even analysis for manufacturing',
        userType: 'business_owner',
        industry: 'manufacturing',
        documentType: 'break-even-analysis',
        acceptanceCriteria: [
          {
            id: 'clear_breakeven_point',
            description: 'Break-even point is clearly highlighted',
            priority: 'must_have',
            testMethod: 'automated',
            validationFunction: (doc) => this.hasBreakEvenPoint(doc)
          },
          {
            id: 'simple_language',
            description: 'Uses business-friendly language, not technical jargon',
            priority: 'must_have',
            testMethod: 'manual'
          },
          {
            id: 'visual_summary',
            description: 'Includes visual summary of key findings',
            priority: 'should_have',
            testMethod: 'visual'
          },
          {
            id: 'scenario_analysis',
            description: 'Shows different scenarios (optimistic, realistic, pessimistic)',
            priority: 'nice_to_have',
            testMethod: 'automated'
          }
        ],
        testSteps: [
          {
            step: 1,
            action: 'Open break-even analysis document',
            expectedResult: 'Document opens with executive summary',
            validationMethod: 'visual'
          },
          {
            step: 2,
            action: 'Find break-even point in units and revenue',
            expectedResult: 'Break-even metrics are prominently displayed',
            validationMethod: 'data'
          },
          {
            step: 3,
            action: 'Review fixed and variable cost breakdown',
            expectedResult: 'Costs are categorized clearly',
            validationMethod: 'functional'
          }
        ],
        expectedOutcome: 'Business owner understands exactly how many units to sell to break even'
      },
      {
        id: 'healthcare_roi_consultant',
        name: 'Healthcare ROI Analysis - Consultant',
        description: 'Consultant needs detailed ROI analysis for healthcare investment',
        userType: 'consultant',
        industry: 'healthcare',
        documentType: 'roi-analysis',
        acceptanceCriteria: [
          {
            id: 'npv_irr_calculations',
            description: 'Includes NPV and IRR calculations',
            priority: 'must_have',
            testMethod: 'automated',
            validationFunction: (doc) => this.hasNPVandIRR(doc)
          },
          {
            id: 'sensitivity_analysis',
            description: 'Provides sensitivity analysis for key variables',
            priority: 'must_have',
            testMethod: 'automated'
          },
          {
            id: 'regulatory_considerations',
            description: 'Addresses healthcare regulatory factors',
            priority: 'should_have',
            testMethod: 'manual'
          },
          {
            id: 'risk_assessment',
            description: 'Includes comprehensive risk assessment',
            priority: 'should_have',
            testMethod: 'manual'
          }
        ],
        testSteps: [
          {
            step: 1,
            action: 'Open ROI analysis document',
            expectedResult: 'Document shows investment summary',
            validationMethod: 'visual'
          },
          {
            step: 2,
            action: 'Locate NPV and IRR calculations',
            expectedResult: 'NPV and IRR are calculated and explained',
            validationMethod: 'data'
          },
          {
            step: 3,
            action: 'Review sensitivity analysis',
            expectedResult: 'Key variables show impact on ROI',
            validationMethod: 'functional'
          }
        ],
        expectedOutcome: 'Consultant has comprehensive analysis to present to healthcare clients'
      }
    ]
  }

  private initializeSimulatedUsers(): void {
    this.simulatedUsers = [
      {
        type: 'financial_analyst',
        experienceLevel: 'expert',
        industry: 'saas',
        preferences: {
          prefersDetailedExplanations: true,
          needsIndustrySpecificMetrics: true,
          requiresFormulaTransparency: true,
          wantsQuickOverview: false
        }
      },
      {
        type: 'business_owner',
        experienceLevel: 'intermediate',
        industry: 'manufacturing',
        preferences: {
          prefersDetailedExplanations: false,
          needsIndustrySpecificMetrics: false,
          requiresFormulaTransparency: false,
          wantsQuickOverview: true
        }
      },
      {
        type: 'consultant',
        experienceLevel: 'expert',
        industry: 'healthcare',
        preferences: {
          prefersDetailedExplanations: true,
          needsIndustrySpecificMetrics: true,
          requiresFormulaTransparency: true,
          wantsQuickOverview: false
        }
      },
      {
        type: 'accountant',
        experienceLevel: 'expert',
        industry: 'general',
        preferences: {
          prefersDetailedExplanations: true,
          needsIndustrySpecificMetrics: false,
          requiresFormulaTransparency: true,
          wantsQuickOverview: false
        }
      }
    ]
  }

  private async evaluateAcceptanceCriterion(
    criterion: AcceptanceCriterion,
    document: any,
    scenario: UATScenario
  ): Promise<CriterionResult> {
    let passed = false
    let score = 0
    let notes = ''

    if (criterion.validationFunction) {
      try {
        passed = criterion.validationFunction(document)
        score = passed ? 1 : 0
        notes = passed ? 'Validation passed' : 'Validation failed'
      } catch (error) {
        passed = false
        score = 0
        notes = `Validation error: ${error}`
      }
    } else {
      // For manual/visual tests, simulate based on document quality
      const simulatedResult = this.simulateManualValidation(criterion, document, scenario)
      passed = simulatedResult.passed
      score = simulatedResult.score
      notes = simulatedResult.notes
    }

    return {
      criterionId: criterion.id,
      passed,
      score,
      notes
    }
  }

  private simulateManualValidation(criterion: AcceptanceCriterion, document: any, scenario: UATScenario): {
    passed: boolean
    score: number
    notes: string
  } {
    // Simulate manual validation based on criterion type and document characteristics
    const documentQuality = this.assessDocumentQuality(document)
    
    switch (criterion.id) {
      case 'simple_language':
        return {
          passed: documentQuality.clarity > 0.7,
          score: documentQuality.clarity,
          notes: `Language clarity score: ${documentQuality.clarity.toFixed(2)}`
        }
      
      case 'visual_summary':
        return {
          passed: documentQuality.structure > 0.8,
          score: documentQuality.structure,
          notes: `Visual structure score: ${documentQuality.structure.toFixed(2)}`
        }
      
      case 'regulatory_considerations':
        return {
          passed: scenario.industry === 'healthcare' && documentQuality.completeness > 0.8,
          score: documentQuality.completeness,
          notes: `Regulatory completeness for ${scenario.industry}: ${documentQuality.completeness.toFixed(2)}`
        }
      
      default:
        return {
          passed: documentQuality.overall > 0.75,
          score: documentQuality.overall,
          notes: `General quality assessment: ${documentQuality.overall.toFixed(2)}`
        }
    }
  }

  private simulateUserFeedback(document: any, scenario: UATScenario): UserFeedback {
    const quality = this.assessDocumentQuality(document)
    
    // Adjust scores based on user type expectations
    let usabilityScore = quality.usability
    let clarityScore = quality.clarity
    let completenessScore = quality.completeness
    let accuracyScore = quality.accuracy

    // Business owners prefer simplicity
    if (scenario.userType === 'business_owner') {
      clarityScore += 0.1 // Bonus for clarity
      if (quality.complexity > 0.7) {
        usabilityScore -= 0.2 // Penalty for complexity
      }
    }

    // Financial analysts want detail
    if (scenario.userType === 'financial_analyst') {
      if (quality.detail < 0.8) {
        completenessScore -= 0.15 // Penalty for lack of detail
      }
    }

    const overallSatisfaction = (usabilityScore + clarityScore + completenessScore + accuracyScore) / 4

    const comments: string[] = []
    if (usabilityScore < 0.7) comments.push('Document could be more user-friendly')
    if (clarityScore < 0.7) comments.push('Some sections are unclear or confusing')
    if (completenessScore < 0.8) comments.push('Missing some important information')
    if (accuracyScore < 0.9) comments.push('Some calculations or data seem incorrect')
    if (overallSatisfaction > 0.85) comments.push('Overall excellent quality document')

    return {
      usabilityScore: Math.max(0, Math.min(1, usabilityScore)),
      clarityScore: Math.max(0, Math.min(1, clarityScore)),
      completenessScore: Math.max(0, Math.min(1, completenessScore)),
      accuracyScore: Math.max(0, Math.min(1, accuracyScore)),
      overallSatisfaction: Math.max(0, Math.min(1, overallSatisfaction)),
      comments
    }
  }

  private assessDocumentQuality(document: any): {
    overall: number
    usability: number
    clarity: number
    completeness: number
    accuracy: number
    structure: number
    detail: number
    complexity: number
  } {
    // Simulate document quality assessment
    const categoryCount = document.structure?.categories?.length || 0
    const lineItemCount = document.structure?.categories?.reduce((sum: number, cat: any) => 
      sum + (cat.lineItems?.length || 0), 0) || 0
    const formulaCount = document.formulas?.formulas?.length || 0

    const completeness = Math.min(1, (categoryCount * 0.2 + lineItemCount * 0.05 + formulaCount * 0.1))
    const structure = categoryCount > 0 ? Math.min(1, categoryCount / 5) : 0
    const detail = Math.min(1, lineItemCount / 15)
    const complexity = Math.min(1, formulaCount / 10)
    
    // Simulate other quality metrics
    const usability = 0.8 - (complexity * 0.2) + (structure * 0.2)
    const clarity = 0.85 - (complexity * 0.15)
    const accuracy = formulaCount > 0 ? 0.9 : 0.7 // Assume formulas indicate accuracy

    const overall = (usability + clarity + completeness + accuracy + structure) / 5

    return {
      overall: Math.max(0, Math.min(1, overall)),
      usability: Math.max(0, Math.min(1, usability)),
      clarity: Math.max(0, Math.min(1, clarity)),
      completeness: Math.max(0, Math.min(1, completeness)),
      accuracy: Math.max(0, Math.min(1, accuracy)),
      structure: Math.max(0, Math.min(1, structure)),
      detail: Math.max(0, Math.min(1, detail)),
      complexity: Math.max(0, Math.min(1, complexity))
    }
  }

  private generateRecommendations(
    criteriaResults: CriterionResult[],
    userFeedback: UserFeedback,
    scenario: UATScenario
  ): string[] {
    const recommendations: string[] = []

    // Recommendations based on failed criteria
    const failedCriteria = criteriaResults.filter(cr => !cr.passed)
    for (const failed of failedCriteria) {
      switch (failed.criterionId) {
        case 'has_saas_metrics':
          recommendations.push('Add key SaaS metrics (MRR, ARR, Churn Rate, CAC, LTV)')
          break
        case 'formula_transparency':
          recommendations.push('Make formulas more visible and provide explanations')
          break
        case 'clear_breakeven_point':
          recommendations.push('Highlight break-even point more prominently')
          break
        case 'npv_irr_calculations':
          recommendations.push('Include NPV and IRR calculations with explanations')
          break
        default:
          recommendations.push(`Address issue with ${failed.criterionId}`)
      }
    }

    // Recommendations based on user feedback
    if (userFeedback.usabilityScore < 0.7) {
      recommendations.push('Improve document usability and navigation')
    }
    if (userFeedback.clarityScore < 0.7) {
      recommendations.push('Simplify language and improve clarity')
    }
    if (userFeedback.completenessScore < 0.8) {
      recommendations.push('Add missing sections or information')
    }
    if (userFeedback.accuracyScore < 0.9) {
      recommendations.push('Review and verify all calculations and data')
    }

    // User type specific recommendations
    if (scenario.userType === 'business_owner' && userFeedback.clarityScore < 0.8) {
      recommendations.push('Add executive summary with key takeaways')
    }
    if (scenario.userType === 'financial_analyst' && userFeedback.completenessScore < 0.9) {
      recommendations.push('Include more detailed financial ratios and analysis')
    }

    return [...new Set(recommendations)] // Remove duplicates
  }

  private getPriorityWeight(priority: 'must_have' | 'should_have' | 'nice_to_have'): number {
    switch (priority) {
      case 'must_have': return 1.0
      case 'should_have': return 0.7
      case 'nice_to_have': return 0.3
    }
  }

  private isScenarioApplicable(scenario: UATScenario, document: any): boolean {
    return document.documentType === scenario.documentType &&
           document.industry === scenario.industry
  }

  // Validation helper methods
  private hasRequiredSaaSMetrics(document: any): boolean {
    const requiredMetrics = ['mrr', 'arr', 'churn', 'cac', 'ltv']
    const documentText = JSON.stringify(document).toLowerCase()
    return requiredMetrics.every(metric => documentText.includes(metric))
  }

  private hasTransparentFormulas(document: any): boolean {
    return document.formulas?.formulas?.length > 0 &&
           document.formulas.formulas.every((f: any) => f.expression && f.description)
  }

  private hasIndustryBenchmarks(document: any): boolean {
    const benchmarkKeywords = ['benchmark', 'industry average', 'typical', 'standard']
    const documentText = JSON.stringify(document).toLowerCase()
    return benchmarkKeywords.some(keyword => documentText.includes(keyword))
  }

  private hasBreakEvenPoint(document: any): boolean {
    const breakEvenKeywords = ['break even', 'breakeven', 'break-even']
    const documentText = JSON.stringify(document).toLowerCase()
    return breakEvenKeywords.some(keyword => documentText.includes(keyword))
  }

  private hasNPVandIRR(document: any): boolean {
    const documentText = JSON.stringify(document).toLowerCase()
    return documentText.includes('npv') && documentText.includes('irr')
  }

  private hasRequiredSections(document: any, industry: string): boolean {
    const categories = document.structure?.categories || []
    const categoryNames = categories.map((cat: any) => cat.name.toLowerCase())
    
    // Basic sections all documents should have
    const basicSections = ['revenue', 'costs', 'profit']
    return basicSections.some(section => 
      categoryNames.some(name => name.includes(section))
    )
  }

  private hasAppropriateLineItems(document: any, userType: string): boolean {
    const lineItemCount = document.structure?.categories?.reduce((sum: number, cat: any) => 
      sum + (cat.lineItems?.length || 0), 0) || 0
    
    // Different user types expect different levels of detail
    switch (userType) {
      case 'business_owner': return lineItemCount >= 5 && lineItemCount <= 15
      case 'financial_analyst': return lineItemCount >= 10
      case 'accountant': return lineItemCount >= 8
      case 'consultant': return lineItemCount >= 12
      default: return lineItemCount >= 5
    }
  }

  private hasIndustryMetrics(document: any, industry: string): boolean {
    const documentText = JSON.stringify(document).toLowerCase()
    
    const industryMetrics: Record<string, string[]> = {
      'saas': ['mrr', 'arr', 'churn', 'cac', 'ltv'],
      'manufacturing': ['inventory turnover', 'cogs', 'capacity utilization'],
      'healthcare': ['patient volume', 'revenue per patient', 'operating margin'],
      'retail': ['same store sales', 'inventory turnover', 'gross margin']
    }

    const requiredMetrics = industryMetrics[industry] || []
    return requiredMetrics.some(metric => documentText.includes(metric))
  }
}

describe('User Acceptance Testing Framework', () => {
  let uatFramework: UserAcceptanceTestingFramework

  beforeAll(() => {
    uatFramework = new UserAcceptanceTestingFramework()
  })

  describe('SaaS Profitability Analysis UAT', () => {
    it('should pass UAT for well-structured SaaS document', async () => {
      const saasDocument = {
        id: 'uat-saas-1',
        title: 'SaaS Profitability Analysis',
        documentType: 'profitability-analysis',
        industry: 'saas',
        structure: {
          categories: [
            {
              name: 'Revenue Metrics',
              lineItems: [
                { id: 'mrr', name: 'Monthly Recurring Revenue', displayName: 'MRR' },
                { id: 'arr', name: 'Annual Recurring Revenue', displayName: 'ARR' },
                { id: 'expansion_revenue', name: 'Expansion Revenue' }
              ]
            },
            {
              name: 'Customer Metrics',
              lineItems: [
                { id: 'churn_rate', name: 'Monthly Churn Rate', displayName: 'Churn %' },
                { id: 'cac', name: 'Customer Acquisition Cost', displayName: 'CAC' },
                { id: 'ltv', name: 'Customer Lifetime Value', displayName: 'LTV' }
              ]
            }
          ]
        },
        formulas: {
          formulas: [
            {
              lineItemId: 'arr',
              expression: 'mrr * 12',
              description: 'Annual Recurring Revenue calculated as MRR times 12 months'
            },
            {
              lineItemId: 'ltv',
              expression: 'mrr / churn_rate',
              description: 'Customer Lifetime Value based on monthly revenue and churn'
            }
          ]
        }
      }

      const result = await uatFramework.runUATScenario('saas_profitability_analyst', saasDocument)

      expect(result.passed).toBe(true)
      expect(result.score).toBeGreaterThan(0.8)
      expect(result.userFeedback.overallSatisfaction).toBeGreaterThan(0.75)
      expect(result.recommendations).toHaveLength(0) // No recommendations needed for good document
    })

    it('should fail UAT for incomplete SaaS document', async () => {
      const incompleteSaasDocument = {
        id: 'uat-saas-incomplete',
        title: 'Incomplete SaaS Analysis',
        documentType: 'profitability-analysis',
        industry: 'saas',
        structure: {
          categories: [
            {
              name: 'Revenue',
              lineItems: [
                { id: 'sales', name: 'Sales Revenue' }
              ]
            }
          ]
        },
        formulas: { formulas: [] }
      }

      const result = await uatFramework.runUATScenario('saas_profitability_analyst', incompleteSaasDocument)

      expect(result.passed).toBe(false)
      expect(result.score).toBeLessThan(0.6)
      expect(result.recommendations).toContain('Add key SaaS metrics (MRR, ARR, Churn Rate, CAC, LTV)')
      expect(result.recommendations).toContain('Make formulas more visible and provide explanations')
    })
  })

  describe('Manufacturing Break-even Analysis UAT', () => {
    it('should pass UAT for business owner-friendly break-even document', async () => {
      const breakEvenDocument = {
        id: 'uat-breakeven-1',
        title: 'Manufacturing Break-even Analysis',
        documentType: 'break-even-analysis',
        industry: 'manufacturing',
        structure: {
          categories: [
            {
              name: 'Fixed Costs',
              lineItems: [
                { id: 'rent', name: 'Facility Rent' },
                { id: 'salaries', name: 'Fixed Salaries' },
                { id: 'insurance', name: 'Insurance' }
              ]
            },
            {
              name: 'Variable Costs',
              lineItems: [
                { id: 'materials', name: 'Raw Materials per Unit' },
                { id: 'labor', name: 'Direct Labor per Unit' }
              ]
            },
            {
              name: 'Break-even Analysis',
              lineItems: [
                { id: 'break_even_units', name: 'Break-even Units' },
                { id: 'break_even_revenue', name: 'Break-even Revenue' }
              ]
            }
          ]
        },
        formulas: {
          formulas: [
            {
              lineItemId: 'break_even_units',
              expression: 'total_fixed_costs / (price_per_unit - variable_cost_per_unit)',
              description: 'Units needed to cover all fixed costs'
            }
          ]
        }
      }

      const result = await uatFramework.runUATScenario('manufacturing_breakeven_owner', breakEvenDocument)

      expect(result.passed).toBe(true)
      expect(result.score).toBeGreaterThan(0.75)
      expect(result.userFeedback.clarityScore).toBeGreaterThan(0.7)
    })
  })

  describe('User Journey Simulation', () => {
    it('should simulate financial analyst journey through SaaS document', () => {
      const analyst = {
        type: 'financial_analyst' as const,
        experienceLevel: 'expert' as const,
        industry: 'saas',
        preferences: {
          prefersDetailedExplanations: true,
          needsIndustrySpecificMetrics: true,
          requiresFormulaTransparency: true,
          wantsQuickOverview: false
        }
      }

      const saasDocument = {
        structure: {
          categories: [
            {
              name: 'SaaS Metrics',
              lineItems: [
                { name: 'Monthly Recurring Revenue' },
                { name: 'Churn Rate' },
                { name: 'Customer Acquisition Cost' }
              ]
            }
          ]
        },
        formulas: {
          formulas: [
            { expression: 'mrr * 12', description: 'ARR calculation' }
          ]
        }
      }

      const journey = uatFramework.simulateUserJourney(analyst, saasDocument)

      expect(journey.journeySteps).toContain('User opens generated document')
      expect(journey.journeySteps).toContain('User examines formulas and calculations')
      expect(journey.satisfactionScore).toBeGreaterThan(0.6)
      expect(journey.completionTime).toBeGreaterThan(0)
      expect(journey.issues).toBeDefined()
    })

    it('should simulate business owner journey with different expectations', () => {
      const businessOwner = {
        type: 'business_owner' as const,
        experienceLevel: 'intermediate' as const,
        industry: 'manufacturing',
        preferences: {
          prefersDetailedExplanations: false,
          needsIndustrySpecificMetrics: false,
          requiresFormulaTransparency: false,
          wantsQuickOverview: true
        }
      }

      const simpleDocument = {
        structure: {
          categories: [
            {
              name: 'Summary',
              lineItems: [
                { name: 'Break-even Point' },
                { name: 'Monthly Profit Target' }
              ]
            }
          ]
        },
        formulas: { formulas: [] }
      }

      const journey = uatFramework.simulateUserJourney(businessOwner, simpleDocument)

      expect(journey.journeySteps).toContain('User opens generated document')
      expect(journey.journeySteps).not.toContain('User examines formulas and calculations')
      expect(journey.satisfactionScore).toBeGreaterThan(0.5)
      expect(journey.completionTime).toBeLessThan(300) // Should be faster for simple needs
    })
  })

  describe('Comprehensive UAT Analysis', () => {
    it('should run comprehensive UAT suite and analyze results', async () => {
      const testDocument = {
        id: 'comprehensive-test',
        title: 'Test Document',
        documentType: 'profitability-analysis',
        industry: 'saas',
        structure: {
          categories: [
            {
              name: 'Revenue',
              lineItems: [
                { id: 'mrr', name: 'Monthly Recurring Revenue' },
                { id: 'arr', name: 'Annual Recurring Revenue' }
              ]
            }
          ]
        },
        formulas: {
          formulas: [
            {
              lineItemId: 'arr',
              expression: 'mrr * 12',
              description: 'ARR calculation'
            }
          ]
        }
      }

      const results = await uatFramework.runComprehensiveUAT(testDocument)
      
      expect(results.length).toBeGreaterThan(0)
      
      const analysis = uatFramework.analyzeUATResults(results)
      
      expect(analysis.overallPassRate).toBeGreaterThanOrEqual(0)
      expect(analysis.overallPassRate).toBeLessThanOrEqual(1)
      expect(analysis.averageScore).toBeGreaterThanOrEqual(0)
      expect(analysis.averageScore).toBeLessThanOrEqual(1)
      expect(analysis.commonIssues).toBeDefined()
      expect(analysis.improvementAreas).toBeDefined()
      expect(analysis.userTypeAnalysis).toBeDefined()

      console.log('UAT Analysis Results:')
      console.log('- Overall Pass Rate:', (analysis.overallPassRate * 100).toFixed(1) + '%')
      console.log('- Average Score:', analysis.averageScore.toFixed(3))
      console.log('- Common Issues:', analysis.commonIssues)
      console.log('- Top Improvement Areas:', analysis.improvementAreas.slice(0, 3))
    })
  })

  describe('UAT Integration with Quality Framework', () => {
    it('should integrate UAT results with overall quality assessment', async () => {
      const highQualityDocument = {
        id: 'high-quality-uat',
        title: 'High Quality SaaS Analysis',
        documentType: 'profitability-analysis',
        industry: 'saas',
        structure: {
          categories: [
            {
              name: 'Revenue Metrics',
              lineItems: [
                { id: 'mrr', name: 'Monthly Recurring Revenue' },
                { id: 'arr', name: 'Annual Recurring Revenue' },
                { id: 'churn_rate', name: 'Churn Rate' },
                { id: 'cac', name: 'Customer Acquisition Cost' },
                { id: 'ltv', name: 'Customer Lifetime Value' }
              ]
            }
          ]
        },
        formulas: {
          formulas: [
            {
              lineItemId: 'arr',
              expression: 'mrr * 12',
              description: 'Annual Recurring Revenue'
            },
            {
              lineItemId: 'ltv',
              expression: 'mrr / churn_rate',
              description: 'Customer Lifetime Value'
            }
          ]
        }
      }

      const uatResults = await uatFramework.runComprehensiveUAT(highQualityDocument)
      const analysis = uatFramework.analyzeUATResults(uatResults)

      // High quality document should have good UAT results
      expect(analysis.overallPassRate).toBeGreaterThan(0.8)
      expect(analysis.averageScore).toBeGreaterThan(0.75)
      expect(analysis.commonIssues.length).toBeLessThan(3)

      // Should provide actionable insights
      expect(analysis.userTypeAnalysis).toHaveProperty('financial_analyst')
      expect(analysis.userTypeAnalysis).toHaveProperty('business_owner')
      expect(analysis.improvementAreas).toBeDefined()
    })
  })
})