/**
 * Continuous Improvement System Based on User Feedback
 * 
 * This system provides:
 * - Feedback collection and analysis
 * - Pattern recognition in user issues
 * - Automated improvement suggestions
 * - A/B testing for improvements
 * - Machine learning integration for quality enhancement
 */

import { describe, it, expect, beforeAll, vi } from 'vitest'

interface UserFeedback {
  id: string
  userId: string
  documentId: string
  documentType: string
  industry: string
  complexity: string
  timestamp: Date
  rating: number // 1-5 scale
  categories: FeedbackCategory[]
  comments: string
  tags: string[]
  resolved: boolean
  priority: 'low' | 'medium' | 'high' | 'critical'
}

interface FeedbackCategory {
  category: 'accuracy' | 'completeness' | 'usability' | 'performance' | 'clarity' | 'relevance'
  rating: number
  specificIssues: string[]
}

interface FeedbackPattern {
  id: string
  pattern: string
  frequency: number
  severity: number
  affectedDocumentTypes: string[]
  affectedIndustries: string[]
  suggestedImprovements: string[]
  confidence: number
}

interface ImprovementAction {
  id: string
  type: 'template_update' | 'formula_fix' | 'structure_change' | 'validation_rule' | 'ui_enhancement'
  description: string
  targetIssue: string
  estimatedImpact: number
  implementationEffort: 'low' | 'medium' | 'high'
  status: 'proposed' | 'in_progress' | 'completed' | 'rejected'
  createdAt: Date
  completedAt?: Date
}

interface ImprovementResult {
  actionId: string
  beforeMetrics: QualityMetrics
  afterMetrics: QualityMetrics
  improvement: number
  userSatisfactionChange: number
  statisticalSignificance: number
}

interface QualityMetrics {
  averageRating: number
  completionRate: number
  errorRate: number
  userSatisfaction: number
  performanceScore: number
}

interface MLInsight {
  type: 'pattern_detection' | 'quality_prediction' | 'user_behavior' | 'optimization_suggestion'
  description: string
  confidence: number
  data: any
  actionable: boolean
  suggestedActions: string[]
}

/**
 * Continuous Improvement System
 */
class ContinuousImprovementSystem {
  private feedbackDatabase: UserFeedback[] = []
  private patterns: FeedbackPattern[] = []
  private improvementActions: ImprovementAction[] = []
  private improvementResults: ImprovementResult[] = []

  constructor() {
    this.initializeSampleData()
  }

  /**
   * Collect and process user feedback
   */
  collectFeedback(feedback: Omit<UserFeedback, 'id' | 'timestamp' | 'resolved' | 'priority'>): UserFeedback {
    const processedFeedback: UserFeedback = {
      ...feedback,
      id: `feedback_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date(),
      resolved: false,
      priority: this.calculateFeedbackPriority(feedback)
    }

    this.feedbackDatabase.push(processedFeedback)
    this.analyzeFeedbackPatterns()
    
    return processedFeedback
  }

  /**
   * Analyze feedback patterns to identify common issues
   */
  analyzeFeedbackPatterns(): FeedbackPattern[] {
    const patterns: Map<string, FeedbackPattern> = new Map()

    // Group feedback by common issues
    for (const feedback of this.feedbackDatabase) {
      const issues = this.extractIssues(feedback)
      
      for (const issue of issues) {
        const patternKey = this.generatePatternKey(issue, feedback.documentType, feedback.industry)
        
        if (patterns.has(patternKey)) {
          const pattern = patterns.get(patternKey)!
          pattern.frequency++
          pattern.severity = Math.max(pattern.severity, this.calculateIssueSeverity(feedback))
          
          if (!pattern.affectedDocumentTypes.includes(feedback.documentType)) {
            pattern.affectedDocumentTypes.push(feedback.documentType)
          }
          if (!pattern.affectedIndustries.includes(feedback.industry)) {
            pattern.affectedIndustries.push(feedback.industry)
          }
        } else {
          patterns.set(patternKey, {
            id: patternKey,
            pattern: issue,
            frequency: 1,
            severity: this.calculateIssueSeverity(feedback),
            affectedDocumentTypes: [feedback.documentType],
            affectedIndustries: [feedback.industry],
            suggestedImprovements: this.generateImprovementSuggestions(issue),
            confidence: 0.7 // Initial confidence
          })
        }
      }
    }

    // Update confidence based on frequency and consistency
    for (const pattern of patterns.values()) {
      pattern.confidence = this.calculatePatternConfidence(pattern)
    }

    this.patterns = Array.from(patterns.values())
      .filter(p => p.frequency >= 2) // Only keep patterns that appear multiple times
      .sort((a, b) => (b.frequency * b.severity) - (a.frequency * a.severity))

    return this.patterns
  }

  /**
   * Generate improvement actions based on feedback patterns
   */
  generateImprovementActions(): ImprovementAction[] {
    const actions: ImprovementAction[] = []

    for (const pattern of this.patterns) {
      if (pattern.confidence > 0.6 && pattern.frequency >= 3) {
        const action = this.createImprovementAction(pattern)
        if (action) {
          actions.push(action)
        }
      }
    }

    // Add actions to the database
    this.improvementActions.push(...actions)

    return actions
  }

  /**
   * Implement and track improvement actions
   */
  async implementImprovement(actionId: string): Promise<ImprovementResult> {
    const action = this.improvementActions.find(a => a.id === actionId)
    if (!action) {
      throw new Error(`Improvement action ${actionId} not found`)
    }

    // Capture before metrics
    const beforeMetrics = await this.captureQualityMetrics()

    // Simulate implementation
    action.status = 'in_progress'
    await this.simulateImplementation(action)
    action.status = 'completed'
    action.completedAt = new Date()

    // Capture after metrics
    const afterMetrics = await this.captureQualityMetrics()

    // Calculate improvement
    const result: ImprovementResult = {
      actionId,
      beforeMetrics,
      afterMetrics,
      improvement: this.calculateImprovement(beforeMetrics, afterMetrics),
      userSatisfactionChange: afterMetrics.userSatisfaction - beforeMetrics.userSatisfaction,
      statisticalSignificance: this.calculateStatisticalSignificance(beforeMetrics, afterMetrics)
    }

    this.improvementResults.push(result)
    return result
  }

  /**
   * Analyze improvement effectiveness
   */
  analyzeImprovementEffectiveness(): {
    successfulActions: ImprovementAction[]
    failedActions: ImprovementAction[]
    averageImprovement: number
    bestPractices: string[]
    lessonsLearned: string[]
  } {
    const completedActions = this.improvementActions.filter(a => a.status === 'completed')
    const results = this.improvementResults

    const successfulActions = completedActions.filter(action => {
      const result = results.find(r => r.actionId === action.id)
      return result && result.improvement > 0.05 // 5% improvement threshold
    })

    const failedActions = completedActions.filter(action => {
      const result = results.find(r => r.actionId === action.id)
      return result && result.improvement <= 0.05
    })

    const averageImprovement = results.length > 0 ? 
      results.reduce((sum, r) => sum + r.improvement, 0) / results.length : 0

    const bestPractices = this.extractBestPractices(successfulActions, results)
    const lessonsLearned = this.extractLessonsLearned(failedActions, results)

    return {
      successfulActions,
      failedActions,
      averageImprovement,
      bestPractices,
      lessonsLearned
    }
  }

  /**
   * Generate ML-powered insights
   */
  generateMLInsights(): MLInsight[] {
    const insights: MLInsight[] = []

    // Pattern detection insight
    const patternInsight = this.detectAdvancedPatterns()
    if (patternInsight) {
      insights.push(patternInsight)
    }

    // Quality prediction insight
    const qualityPrediction = this.predictQualityTrends()
    if (qualityPrediction) {
      insights.push(qualityPrediction)
    }

    // User behavior insight
    const behaviorInsight = this.analyzeUserBehavior()
    if (behaviorInsight) {
      insights.push(behaviorInsight)
    }

    // Optimization suggestions
    const optimizationInsight = this.generateOptimizationSuggestions()
    if (optimizationInsight) {
      insights.push(optimizationInsight)
    }

    return insights
  }

  /**
   * Create feedback-driven A/B tests
   */
  createFeedbackDrivenABTest(pattern: FeedbackPattern): {
    testId: string
    hypothesis: string
    variantA: string
    variantB: string
    successMetrics: string[]
    estimatedDuration: number
  } {
    const testId = `ab_test_${Date.now()}`
    
    return {
      testId,
      hypothesis: `Addressing ${pattern.pattern} will improve user satisfaction by 15%`,
      variantA: 'Current implementation',
      variantB: `Improved implementation addressing: ${pattern.suggestedImprovements.join(', ')}`,
      successMetrics: [
        'User satisfaction rating',
        'Task completion rate',
        'Error rate reduction',
        'Time to completion'
      ],
      estimatedDuration: this.estimateTestDuration(pattern)
    }
  }

  /**
   * Get feedback summary and statistics
   */
  getFeedbackSummary(): {
    totalFeedback: number
    averageRating: number
    ratingDistribution: Record<number, number>
    topIssues: string[]
    improvementTrends: any[]
    satisfactionTrend: 'improving' | 'stable' | 'declining'
  } {
    const totalFeedback = this.feedbackDatabase.length
    const averageRating = totalFeedback > 0 ? 
      this.feedbackDatabase.reduce((sum, f) => sum + f.rating, 0) / totalFeedback : 0

    // Rating distribution
    const ratingDistribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    for (const feedback of this.feedbackDatabase) {
      ratingDistribution[feedback.rating]++
    }

    // Top issues
    const topIssues = this.patterns
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 5)
      .map(p => p.pattern)

    // Improvement trends
    const improvementTrends = this.calculateImprovementTrends()

    // Satisfaction trend
    const satisfactionTrend = this.calculateSatisfactionTrend()

    return {
      totalFeedback,
      averageRating,
      ratingDistribution,
      topIssues,
      improvementTrends,
      satisfactionTrend
    }
  }

  // Private helper methods
  private initializeSampleData(): void {
    // Initialize with some sample feedback for testing
    const sampleFeedback: Omit<UserFeedback, 'id' | 'timestamp' | 'resolved' | 'priority'>[] = [
      {
        userId: 'user1',
        documentId: 'doc1',
        documentType: 'profitability-analysis',
        industry: 'saas',
        complexity: 'intermediate',
        rating: 2,
        categories: [
          {
            category: 'accuracy',
            rating: 2,
            specificIssues: ['Formula errors in SaaS metrics']
          },
          {
            category: 'completeness',
            rating: 3,
            specificIssues: ['Missing churn rate calculation']
          }
        ],
        comments: 'The SaaS metrics formulas are incorrect and missing key calculations',
        tags: ['saas', 'formulas', 'metrics']
      },
      {
        userId: 'user2',
        documentId: 'doc2',
        documentType: 'break-even-analysis',
        industry: 'manufacturing',
        complexity: 'basic',
        rating: 4,
        categories: [
          {
            category: 'usability',
            rating: 4,
            specificIssues: []
          },
          {
            category: 'clarity',
            rating: 4,
            specificIssues: []
          }
        ],
        comments: 'Good structure but could use more detailed explanations',
        tags: ['manufacturing', 'explanations']
      }
    ]

    for (const feedback of sampleFeedback) {
      this.collectFeedback(feedback)
    }
  }

  private calculateFeedbackPriority(feedback: Omit<UserFeedback, 'id' | 'timestamp' | 'resolved' | 'priority'>): 'low' | 'medium' | 'high' | 'critical' {
    if (feedback.rating <= 2) return 'high'
    if (feedback.rating === 3) return 'medium'
    return 'low'
  }

  private extractIssues(feedback: UserFeedback): string[] {
    const issues: string[] = []
    
    // Extract from comments using keyword analysis
    const keywords = [
      'formula', 'calculation', 'error', 'wrong', 'incorrect', 'missing', 
      'incomplete', 'confusing', 'unclear', 'slow', 'performance', 
      'usability', 'difficult', 'hard'
    ]

    const comment = feedback.comments.toLowerCase()
    for (const keyword of keywords) {
      if (comment.includes(keyword)) {
        issues.push(keyword)
      }
    }

    // Extract from category-specific issues
    for (const category of feedback.categories) {
      issues.push(...category.specificIssues)
    }

    return [...new Set(issues)] // Remove duplicates
  }

  private generatePatternKey(issue: string, documentType: string, industry: string): string {
    return `${issue}_${documentType}_${industry}`.toLowerCase().replace(/\s+/g, '_')
  }

  private calculateIssueSeverity(feedback: UserFeedback): number {
    // Severity based on rating and category ratings
    const baseScore = (5 - feedback.rating) / 4 // Invert rating (lower rating = higher severity)
    const categoryScore = feedback.categories.reduce((sum, cat) => sum + (5 - cat.rating), 0) / 
                         (feedback.categories.length * 4)
    
    return (baseScore + categoryScore) / 2
  }

  private generateImprovementSuggestions(issue: string): string[] {
    const suggestions: Record<string, string[]> = {
      'formula': ['Review formula accuracy', 'Add formula validation', 'Improve formula documentation'],
      'missing': ['Add missing sections', 'Include required metrics', 'Enhance completeness checks'],
      'confusing': ['Simplify language', 'Add explanations', 'Improve structure'],
      'slow': ['Optimize performance', 'Reduce generation time', 'Improve caching'],
      'error': ['Fix calculation errors', 'Add error handling', 'Improve validation']
    }

    for (const [keyword, suggestionList] of Object.entries(suggestions)) {
      if (issue.toLowerCase().includes(keyword)) {
        return suggestionList
      }
    }

    return ['General improvement needed']
  }

  private calculatePatternConfidence(pattern: FeedbackPattern): number {
    // Confidence based on frequency, consistency across document types/industries
    const frequencyScore = Math.min(1, pattern.frequency / 10) // Max confidence at 10+ occurrences
    const consistencyScore = pattern.affectedDocumentTypes.length > 1 ? 0.8 : 0.6
    const severityScore = pattern.severity

    return (frequencyScore + consistencyScore + severityScore) / 3
  }

  private createImprovementAction(pattern: FeedbackPattern): ImprovementAction | null {
    const actionType = this.determineActionType(pattern.pattern)
    if (!actionType) return null

    return {
      id: `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: actionType,
      description: `Address ${pattern.pattern} affecting ${pattern.affectedDocumentTypes.join(', ')}`,
      targetIssue: pattern.pattern,
      estimatedImpact: pattern.severity * pattern.confidence,
      implementationEffort: this.estimateImplementationEffort(actionType),
      status: 'proposed',
      createdAt: new Date()
    }
  }

  private determineActionType(issue: string): ImprovementAction['type'] | null {
    if (issue.includes('formula') || issue.includes('calculation')) return 'formula_fix'
    if (issue.includes('missing') || issue.includes('incomplete')) return 'template_update'
    if (issue.includes('structure') || issue.includes('organization')) return 'structure_change'
    if (issue.includes('validation') || issue.includes('error')) return 'validation_rule'
    if (issue.includes('usability') || issue.includes('confusing')) return 'ui_enhancement'
    
    return 'template_update' // Default
  }

  private estimateImplementationEffort(actionType: ImprovementAction['type']): 'low' | 'medium' | 'high' {
    const effortMap: Record<ImprovementAction['type'], 'low' | 'medium' | 'high'> = {
      'validation_rule': 'low',
      'formula_fix': 'medium',
      'template_update': 'medium',
      'structure_change': 'high',
      'ui_enhancement': 'high'
    }

    return effortMap[actionType]
  }

  private async simulateImplementation(action: ImprovementAction): Promise<void> {
    // Simulate implementation time based on effort
    const delays = { low: 100, medium: 300, high: 500 }
    await new Promise(resolve => setTimeout(resolve, delays[action.implementationEffort]))
  }

  private async captureQualityMetrics(): Promise<QualityMetrics> {
    // Simulate quality metrics capture
    return {
      averageRating: 3.5 + (Math.random() * 1.5), // 3.5-5.0
      completionRate: 0.8 + (Math.random() * 0.2), // 80-100%
      errorRate: Math.random() * 0.1, // 0-10%
      userSatisfaction: 0.7 + (Math.random() * 0.3), // 70-100%
      performanceScore: 0.75 + (Math.random() * 0.25) // 75-100%
    }
  }

  private calculateImprovement(before: QualityMetrics, after: QualityMetrics): number {
    // Calculate weighted improvement across all metrics
    const weights = {
      averageRating: 0.3,
      completionRate: 0.2,
      errorRate: -0.2, // Negative because lower is better
      userSatisfaction: 0.3,
      performanceScore: 0.2
    }

    let improvement = 0
    improvement += (after.averageRating - before.averageRating) / 5 * weights.averageRating
    improvement += (after.completionRate - before.completionRate) * weights.completionRate
    improvement += (before.errorRate - after.errorRate) * Math.abs(weights.errorRate) // Improvement when error rate decreases
    improvement += (after.userSatisfaction - before.userSatisfaction) * weights.userSatisfaction
    improvement += (after.performanceScore - before.performanceScore) * weights.performanceScore

    return improvement
  }

  private calculateStatisticalSignificance(before: QualityMetrics, after: QualityMetrics): number {
    // Simplified statistical significance calculation
    const sampleSize = 50 // Assume 50 samples
    const improvement = this.calculateImprovement(before, after)
    const standardError = 0.1 // Assume 10% standard error
    
    const zScore = Math.abs(improvement) / standardError
    return Math.min(0.99, zScore / 3) // Convert to confidence level (0-0.99)
  }

  private extractBestPractices(successfulActions: ImprovementAction[], results: ImprovementResult[]): string[] {
    const practices: string[] = []

    // Analyze successful actions for patterns
    const successfulTypes = successfulActions.map(a => a.type)
    const typeFrequency = successfulTypes.reduce((acc, type) => {
      acc[type] = (acc[type] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    for (const [type, frequency] of Object.entries(typeFrequency)) {
      if (frequency >= 2) {
        practices.push(`${type.replace('_', ' ')} improvements tend to be successful`)
      }
    }

    // Analyze high-impact improvements
    const highImpactResults = results.filter(r => r.improvement > 0.15)
    if (highImpactResults.length > 0) {
      practices.push('Focus on high-impact improvements for better results')
    }

    return practices
  }

  private extractLessonsLearned(failedActions: ImprovementAction[], results: ImprovementResult[]): string[] {
    const lessons: string[] = []

    if (failedActions.length > 0) {
      const failedTypes = failedActions.map(a => a.type)
      const uniqueFailedTypes = [...new Set(failedTypes)]
      
      for (const type of uniqueFailedTypes) {
        lessons.push(`${type.replace('_', ' ')} improvements may need different approaches`)
      }
    }

    const lowImpactResults = results.filter(r => r.improvement < 0.05)
    if (lowImpactResults.length > results.length * 0.3) {
      lessons.push('Consider more targeted improvements for better impact')
    }

    return lessons
  }

  private detectAdvancedPatterns(): MLInsight | null {
    // Simulate ML pattern detection
    if (this.patterns.length > 3) {
      return {
        type: 'pattern_detection',
        description: 'Detected correlation between industry type and specific formula issues',
        confidence: 0.85,
        data: {
          correlation: 'SaaS industry shows 3x higher formula error rates',
          affectedMetrics: ['MRR', 'ARR', 'Churn Rate']
        },
        actionable: true,
        suggestedActions: [
          'Create SaaS-specific formula validation rules',
          'Develop industry-specific templates',
          'Add SaaS metric explanations'
        ]
      }
    }
    return null
  }

  private predictQualityTrends(): MLInsight | null {
    // Simulate quality trend prediction
    return {
      type: 'quality_prediction',
      description: 'Predicted 12% improvement in user satisfaction over next quarter',
      confidence: 0.78,
      data: {
        currentTrend: 'improving',
        projectedImprovement: 0.12,
        keyFactors: ['Formula accuracy improvements', 'Better industry alignment']
      },
      actionable: true,
      suggestedActions: [
        'Continue focus on formula accuracy',
        'Expand industry-specific features'
      ]
    }
  }

  private analyzeUserBehavior(): MLInsight | null {
    // Simulate user behavior analysis
    return {
      type: 'user_behavior',
      description: 'Users spend 40% more time on documents with formula explanations',
      confidence: 0.82,
      data: {
        engagementIncrease: 0.4,
        completionRateIncrease: 0.15,
        satisfactionIncrease: 0.25
      },
      actionable: true,
      suggestedActions: [
        'Add formula explanations to all calculated fields',
        'Create interactive formula tutorials'
      ]
    }
  }

  private generateOptimizationSuggestions(): MLInsight | null {
    // Simulate optimization suggestions
    return {
      type: 'optimization_suggestion',
      description: 'Optimizing document structure could reduce generation time by 30%',
      confidence: 0.75,
      data: {
        currentGenerationTime: 2.5,
        optimizedGenerationTime: 1.75,
        performanceGain: 0.3
      },
      actionable: true,
      suggestedActions: [
        'Implement lazy loading for complex calculations',
        'Optimize template structure',
        'Add performance caching'
      ]
    }
  }

  private estimateTestDuration(pattern: FeedbackPattern): number {
    // Estimate A/B test duration in days based on pattern frequency and severity
    const baseDuration = 14 // 2 weeks minimum
    const frequencyFactor = Math.min(2, pattern.frequency / 5) // More frequent = longer test
    const severityFactor = pattern.severity * 1.5
    
    return Math.ceil(baseDuration * frequencyFactor * severityFactor)
  }

  private calculateImprovementTrends(): any[] {
    // Simulate improvement trends over time
    return [
      { month: 'Jan', improvement: 0.05 },
      { month: 'Feb', improvement: 0.08 },
      { month: 'Mar', improvement: 0.12 },
      { month: 'Apr', improvement: 0.15 }
    ]
  }

  private calculateSatisfactionTrend(): 'improving' | 'stable' | 'declining' {
    // Analyze recent feedback for satisfaction trend
    const recentFeedback = this.feedbackDatabase
      .filter(f => f.timestamp > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)) // Last 30 days
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())

    if (recentFeedback.length < 4) return 'stable'

    const firstHalf = recentFeedback.slice(0, Math.floor(recentFeedback.length / 2))
    const secondHalf = recentFeedback.slice(Math.floor(recentFeedback.length / 2))

    const firstAvg = firstHalf.reduce((sum, f) => sum + f.rating, 0) / firstHalf.length
    const secondAvg = secondHalf.reduce((sum, f) => sum + f.rating, 0) / secondHalf.length

    const difference = secondAvg - firstAvg

    if (difference > 0.3) return 'improving'
    if (difference < -0.3) return 'declining'
    return 'stable'
  }
}

describe('Continuous Improvement System', () => {
  let improvementSystem: ContinuousImprovementSystem

  beforeAll(() => {
    improvementSystem = new ContinuousImprovementSystem()
  })

  describe('Feedback Collection and Analysis', () => {
    it('should collect and process user feedback correctly', () => {
      const feedback = {
        userId: 'test_user_1',
        documentId: 'test_doc_1',
        documentType: 'profitability-analysis',
        industry: 'saas',
        complexity: 'intermediate',
        rating: 2,
        categories: [
          {
            category: 'accuracy' as const,
            rating: 1,
            specificIssues: ['Incorrect MRR calculation', 'Missing ARR formula']
          },
          {
            category: 'completeness' as const,
            rating: 3,
            specificIssues: ['Missing churn analysis']
          }
        ],
        comments: 'The SaaS formulas are completely wrong and missing key metrics',
        tags: ['saas', 'formulas', 'accuracy']
      }

      const processedFeedback = improvementSystem.collectFeedback(feedback)

      expect(processedFeedback.id).toBeDefined()
      expect(processedFeedback.timestamp).toBeInstanceOf(Date)
      expect(processedFeedback.priority).toBe('high') // Low rating should result in high priority
      expect(processedFeedback.resolved).toBe(false)
    })

    it('should analyze feedback patterns correctly', () => {
      // Add multiple similar feedback items
      const feedbackItems = [
        {
          userId: 'user1',
          documentId: 'doc1',
          documentType: 'profitability-analysis',
          industry: 'saas',
          complexity: 'intermediate',
          rating: 2,
          categories: [{ category: 'accuracy' as const, rating: 2, specificIssues: ['Formula errors'] }],
          comments: 'Formula calculations are incorrect',
          tags: ['formulas']
        },
        {
          userId: 'user2',
          documentId: 'doc2',
          documentType: 'profitability-analysis',
          industry: 'saas',
          complexity: 'basic',
          rating: 2,
          categories: [{ category: 'accuracy' as const, rating: 2, specificIssues: ['Wrong formulas'] }],
          comments: 'The formulas used are wrong for SaaS metrics',
          tags: ['formulas', 'saas']
        },
        {
          userId: 'user3',
          documentId: 'doc3',
          documentType: 'profitability-analysis',
          industry: 'saas',
          complexity: 'advanced',
          rating: 3,
          categories: [{ category: 'accuracy' as const, rating: 2, specificIssues: ['Formula issues'] }],
          comments: 'Some formula problems need to be fixed',
          tags: ['formulas']
        }
      ]

      for (const feedback of feedbackItems) {
        improvementSystem.collectFeedback(feedback)
      }

      const patterns = improvementSystem.analyzeFeedbackPatterns()

      expect(patterns.length).toBeGreaterThan(0)
      expect(patterns.some(p => p.pattern.includes('formula'))).toBe(true)
      expect(patterns[0].frequency).toBeGreaterThanOrEqual(2)
      expect(patterns[0].affectedDocumentTypes).toContain('profitability-analysis')
      expect(patterns[0].affectedIndustries).toContain('saas')
    })

    it('should calculate feedback priority correctly', () => {
      const highPriorityFeedback = {
        userId: 'user1',
        documentId: 'doc1',
        documentType: 'break-even-analysis',
        industry: 'manufacturing',
        complexity: 'basic',
        rating: 1, // Very low rating
        categories: [{ category: 'accuracy' as const, rating: 1, specificIssues: ['Critical errors'] }],
        comments: 'This is completely broken',
        tags: ['critical']
      }

      const lowPriorityFeedback = {
        userId: 'user2',
        documentId: 'doc2',
        documentType: 'roi-analysis',
        industry: 'healthcare',
        complexity: 'intermediate',
        rating: 5, // High rating
        categories: [{ category: 'usability' as const, rating: 4, specificIssues: [] }],
        comments: 'Great work, just minor suggestions',
        tags: ['suggestions']
      }

      const highPriority = improvementSystem.collectFeedback(highPriorityFeedback)
      const lowPriority = improvementSystem.collectFeedback(lowPriorityFeedback)

      expect(highPriority.priority).toBe('high')
      expect(lowPriority.priority).toBe('low')
    })
  })

  describe('Improvement Action Generation', () => {
    it('should generate improvement actions from patterns', () => {
      // First create some patterns by adding feedback
      const feedbackItems = [
        {
          userId: 'user1', documentId: 'doc1', documentType: 'profitability-analysis',
          industry: 'saas', complexity: 'intermediate', rating: 2,
          categories: [{ category: 'accuracy' as const, rating: 2, specificIssues: ['Formula errors'] }],
          comments: 'Formula calculations are wrong', tags: ['formulas']
        },
        {
          userId: 'user2', documentId: 'doc2', documentType: 'profitability-analysis',
          industry: 'saas', complexity: 'basic', rating: 2,
          categories: [{ category: 'accuracy' as const, rating: 2, specificIssues: ['Formula errors'] }],
          comments: 'Formulas need fixing', tags: ['formulas']
        },
        {
          userId: 'user3', documentId: 'doc3', documentType: 'profitability-analysis',
          industry: 'saas', complexity: 'advanced', rating: 2,
          categories: [{ category: 'accuracy' as const, rating: 2, specificIssues: ['Formula errors'] }],
          comments: 'Formula problems persist', tags: ['formulas']
        }
      ]

      for (const feedback of feedbackItems) {
        improvementSystem.collectFeedback(feedback)
      }

      const actions = improvementSystem.generateImprovementActions()

      expect(actions.length).toBeGreaterThan(0)
      expect(actions[0].type).toBe('formula_fix')
      expect(actions[0].status).toBe('proposed')
      expect(actions[0].estimatedImpact).toBeGreaterThan(0)
      expect(['low', 'medium', 'high']).toContain(actions[0].implementationEffort)
    })

    it('should prioritize actions by impact and frequency', () => {
      // Add feedback for different issues with varying frequency
      const highFrequencyIssue = Array(5).fill(null).map((_, i) => ({
        userId: `user${i}`, documentId: `doc${i}`, documentType: 'profitability-analysis',
        industry: 'saas', complexity: 'intermediate', rating: 1,
        categories: [{ category: 'accuracy' as const, rating: 1, specificIssues: ['Critical formula error'] }],
        comments: 'Critical formula error needs immediate fix', tags: ['critical', 'formula']
      }))

      const lowFrequencyIssue = [{
        userId: 'user_low', documentId: 'doc_low', documentType: 'roi-analysis',
        industry: 'healthcare', complexity: 'basic', rating: 3,
        categories: [{ category: 'usability' as const, rating: 3, specificIssues: ['Minor UI issue'] }],
        comments: 'Small usability improvement needed', tags: ['ui']
      }]

      for (const feedback of [...highFrequencyIssue, ...lowFrequencyIssue]) {
        improvementSystem.collectFeedback(feedback)
      }

      const actions = improvementSystem.generateImprovementActions()
      
      // High frequency, high severity issues should be prioritized
      expect(actions.length).toBeGreaterThan(0)
      if (actions.length > 1) {
        expect(actions[0].estimatedImpact).toBeGreaterThanOrEqual(actions[1].estimatedImpact)
      }
    })
  })

  describe('Improvement Implementation and Tracking', () => {
    it('should implement and track improvement results', async () => {
      // Create an improvement action
      const feedback = {
        userId: 'test_user', documentId: 'test_doc', documentType: 'profitability-analysis',
        industry: 'saas', complexity: 'intermediate', rating: 2,
        categories: [{ category: 'accuracy' as const, rating: 2, specificIssues: ['Formula error'] }],
        comments: 'Formula needs fixing', tags: ['formula']
      }

      improvementSystem.collectFeedback(feedback)
      const actions = improvementSystem.generateImprovementActions()
      
      if (actions.length > 0) {
        const result = await improvementSystem.implementImprovement(actions[0].id)

        expect(result.actionId).toBe(actions[0].id)
        expect(result.beforeMetrics).toBeDefined()
        expect(result.afterMetrics).toBeDefined()
        expect(result.improvement).toBeDefined()
        expect(result.statisticalSignificance).toBeGreaterThanOrEqual(0)
        expect(result.statisticalSignificance).toBeLessThanOrEqual(1)
      }
    })

    it('should analyze improvement effectiveness', async () => {
      // Create and implement multiple improvements
      const feedbackItems = Array(3).fill(null).map((_, i) => ({
        userId: `user${i}`, documentId: `doc${i}`, documentType: 'profitability-analysis',
        industry: 'saas', complexity: 'intermediate', rating: 2,
        categories: [{ category: 'accuracy' as const, rating: 2, specificIssues: ['Formula error'] }],
        comments: 'Formula needs fixing', tags: ['formula']
      }))

      for (const feedback of feedbackItems) {
        improvementSystem.collectFeedback(feedback)
      }

      const actions = improvementSystem.generateImprovementActions()
      
      // Implement first action if available
      if (actions.length > 0) {
        await improvementSystem.implementImprovement(actions[0].id)
        
        const effectiveness = improvementSystem.analyzeImprovementEffectiveness()

        expect(effectiveness.successfulActions).toBeDefined()
        expect(effectiveness.failedActions).toBeDefined()
        expect(effectiveness.averageImprovement).toBeGreaterThanOrEqual(0)
        expect(effectiveness.bestPractices).toBeDefined()
        expect(effectiveness.lessonsLearned).toBeDefined()
      }
    })
  })

  describe('ML Insights Generation', () => {
    it('should generate ML-powered insights', () => {
      // Add sufficient feedback to trigger insights
      const feedbackItems = Array(5).fill(null).map((_, i) => ({
        userId: `user${i}`, documentId: `doc${i}`, documentType: 'profitability-analysis',
        industry: 'saas', complexity: 'intermediate', rating: 2,
        categories: [{ category: 'accuracy' as const, rating: 2, specificIssues: ['Formula error'] }],
        comments: 'SaaS formula calculations are incorrect', tags: ['saas', 'formula']
      }))

      for (const feedback of feedbackItems) {
        improvementSystem.collectFeedback(feedback)
      }

      const insights = improvementSystem.generateMLInsights()

      expect(insights.length).toBeGreaterThan(0)
      expect(insights.some(i => i.type === 'pattern_detection')).toBe(true)
      expect(insights.some(i => i.actionable === true)).toBe(true)
      
      for (const insight of insights) {
        expect(insight.confidence).toBeGreaterThan(0)
        expect(insight.confidence).toBeLessThanOrEqual(1)
        expect(insight.description).toBeDefined()
        expect(insight.suggestedActions).toBeDefined()
      }
    })

    it('should provide actionable insights with specific recommendations', () => {
      const insights = improvementSystem.generateMLInsights()

      const actionableInsights = insights.filter(i => i.actionable)
      expect(actionableInsights.length).toBeGreaterThan(0)

      for (const insight of actionableInsights) {
        expect(insight.suggestedActions.length).toBeGreaterThan(0)
        expect(insight.suggestedActions.every(action => typeof action === 'string')).toBe(true)
      }
    })
  })

  describe('A/B Testing Framework', () => {
    it('should create feedback-driven A/B tests', () => {
      // Create a pattern first
      const feedbackItems = Array(3).fill(null).map((_, i) => ({
        userId: `user${i}`, documentId: `doc${i}`, documentType: 'profitability-analysis',
        industry: 'saas', complexity: 'intermediate', rating: 2,
        categories: [{ category: 'accuracy' as const, rating: 2, specificIssues: ['Formula error'] }],
        comments: 'Formula calculations are wrong', tags: ['formula']
      }))

      for (const feedback of feedbackItems) {
        improvementSystem.collectFeedback(feedback)
      }

      const patterns = improvementSystem.analyzeFeedbackPatterns()
      
      if (patterns.length > 0) {
        const abTest = improvementSystem.createFeedbackDrivenABTest(patterns[0])

        expect(abTest.testId).toBeDefined()
        expect(abTest.hypothesis).toContain('improve')
        expect(abTest.variantA).toBeDefined()
        expect(abTest.variantB).toBeDefined()
        expect(abTest.successMetrics.length).toBeGreaterThan(0)
        expect(abTest.estimatedDuration).toBeGreaterThan(0)
      }
    })
  })

  describe('Feedback Summary and Statistics', () => {
    it('should provide comprehensive feedback summary', () => {
      // Add diverse feedback
      const feedbackItems = [
        {
          userId: 'user1', documentId: 'doc1', documentType: 'profitability-analysis',
          industry: 'saas', complexity: 'intermediate', rating: 5,
          categories: [{ category: 'accuracy' as const, rating: 5, specificIssues: [] }],
          comments: 'Excellent work', tags: ['excellent']
        },
        {
          userId: 'user2', documentId: 'doc2', documentType: 'break-even-analysis',
          industry: 'manufacturing', complexity: 'basic', rating: 3,
          categories: [{ category: 'usability' as const, rating: 3, specificIssues: ['Minor issues'] }],
          comments: 'Good but could be better', tags: ['improvement']
        },
        {
          userId: 'user3', documentId: 'doc3', documentType: 'roi-analysis',
          industry: 'healthcare', complexity: 'advanced', rating: 1,
          categories: [{ category: 'accuracy' as const, rating: 1, specificIssues: ['Major errors'] }],
          comments: 'Needs significant improvement', tags: ['errors']
        }
      ]

      for (const feedback of feedbackItems) {
        improvementSystem.collectFeedback(feedback)
      }

      const summary = improvementSystem.getFeedbackSummary()

      expect(summary.totalFeedback).toBeGreaterThan(0)
      expect(summary.averageRating).toBeGreaterThan(0)
      expect(summary.averageRating).toBeLessThanOrEqual(5)
      expect(Object.keys(summary.ratingDistribution)).toHaveLength(5)
      expect(summary.topIssues).toBeDefined()
      expect(summary.improvementTrends).toBeDefined()
      expect(['improving', 'stable', 'declining']).toContain(summary.satisfactionTrend)
    })

    it('should track satisfaction trends correctly', () => {
      // Add feedback with improving trend
      const improvingFeedback = [
        { rating: 2, timestamp: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000) }, // 20 days ago
        { rating: 3, timestamp: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000) }, // 15 days ago
        { rating: 4, timestamp: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000) }, // 10 days ago
        { rating: 5, timestamp: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) }   // 5 days ago
      ].map((item, i) => ({
        userId: `trend_user${i}`, documentId: `trend_doc${i}`, documentType: 'profitability-analysis',
        industry: 'saas', complexity: 'intermediate', rating: item.rating,
        categories: [{ category: 'accuracy' as const, rating: item.rating, specificIssues: [] }],
        comments: 'Feedback', tags: []
      }))

      // Manually set timestamps to simulate trend
      for (let i = 0; i < improvingFeedback.length; i++) {
        const feedback = improvementSystem.collectFeedback(improvingFeedback[i])
        // Simulate different timestamps
        feedback.timestamp = new Date(Date.now() - (20 - i * 5) * 24 * 60 * 60 * 1000)
      }

      const summary = improvementSystem.getFeedbackSummary()
      
      // With improving ratings over time, trend should be improving or stable
      expect(['improving', 'stable']).toContain(summary.satisfactionTrend)
    })
  })

  describe('Integration and End-to-End Workflow', () => {
    it('should handle complete improvement workflow', async () => {
      // Step 1: Collect feedback identifying an issue
      const problemFeedback = Array(4).fill(null).map((_, i) => ({
        userId: `workflow_user${i}`, documentId: `workflow_doc${i}`,
        documentType: 'profitability-analysis', industry: 'saas', complexity: 'intermediate',
        rating: 2, categories: [{ category: 'accuracy' as const, rating: 2, specificIssues: ['Formula error'] }],
        comments: 'SaaS formulas are incorrect and need fixing', tags: ['formula', 'saas']
      }))

      for (const feedback of problemFeedback) {
        improvementSystem.collectFeedback(feedback)
      }

      // Step 2: Analyze patterns
      const patterns = improvementSystem.analyzeFeedbackPatterns()
      expect(patterns.length).toBeGreaterThan(0)

      // Step 3: Generate improvement actions
      const actions = improvementSystem.generateImprovementActions()
      expect(actions.length).toBeGreaterThan(0)

      // Step 4: Implement improvement
      if (actions.length > 0) {
        const result = await improvementSystem.implementImprovement(actions[0].id)
        expect(result.improvement).toBeDefined()

        // Step 5: Analyze effectiveness
        const effectiveness = improvementSystem.analyzeImprovementEffectiveness()
        expect(effectiveness.averageImprovement).toBeGreaterThanOrEqual(0)

        // Step 6: Generate insights
        const insights = improvementSystem.generateMLInsights()
        expect(insights.length).toBeGreaterThan(0)

        // Step 7: Create A/B test for further validation
        if (patterns.length > 0) {
          const abTest = improvementSystem.createFeedbackDrivenABTest(patterns[0])
          expect(abTest.testId).toBeDefined()
        }

        console.log('Complete improvement workflow executed successfully:')
        console.log('- Patterns identified:', patterns.length)
        console.log('- Actions generated:', actions.length)
        console.log('- Improvement achieved:', result.improvement.toFixed(3))
        console.log('- Insights generated:', insights.length)
      }
    })
  })
})