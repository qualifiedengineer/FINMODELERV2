/**
 * Service for collecting and learning from user feedback on classification results
 */
export interface ClassificationFeedback {
  id: string
  originalPrompt: string
  aiClassification: {
    documentType: string
    industry: string
    complexity: string
    confidence: number
  }
  userFeedback: {
    isAccurate: boolean
    correctDocumentType?: string
    correctIndustry?: string
    correctComplexity?: string
    comments?: string
  }
  timestamp: Date
  userId?: string
}

export interface ClassificationImprovement {
  pattern: string
  documentType: string
  industry: string
  confidence: number
  feedbackCount: number
  accuracy: number
}

export class ClassificationFeedbackService {
  private feedbackHistory: ClassificationFeedback[] = []
  private improvements: ClassificationImprovement[] = []

  constructor() {
    this.loadFeedbackHistory()
  }

  /**
   * Record user feedback on a classification result
   */
  async recordFeedback(feedback: Omit<ClassificationFeedback, 'id' | 'timestamp'>): Promise<void> {
    const feedbackRecord: ClassificationFeedback = {
      ...feedback,
      id: `feedback_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date()
    }

    this.feedbackHistory.push(feedbackRecord)
    await this.saveFeedbackHistory()
    
    // Update improvements based on feedback
    this.updateImprovements(feedbackRecord)
    
    console.log('Classification feedback recorded:', feedbackRecord)
  }

  /**
   * Get classification improvements based on user feedback
   */
  getImprovements(prompt: string): ClassificationImprovement[] {
    const normalizedPrompt = prompt.toLowerCase()
    
    return this.improvements.filter(improvement => 
      normalizedPrompt.includes(improvement.pattern.toLowerCase())
    ).sort((a, b) => b.confidence - a.confidence)
  }

  /**
   * Get accuracy statistics for the classification system
   */
  getAccuracyStats(): {
    totalFeedback: number
    accurateClassifications: number
    accuracyRate: number
    commonMisclassifications: Array<{
      aiType: string
      correctType: string
      count: number
    }>
  } {
    const totalFeedback = this.feedbackHistory.length
    const accurateClassifications = this.feedbackHistory.filter(f => f.userFeedback.isAccurate).length
    const accuracyRate = totalFeedback > 0 ? accurateClassifications / totalFeedback : 0

    // Find common misclassifications
    const misclassifications = this.feedbackHistory
      .filter(f => !f.userFeedback.isAccurate && f.userFeedback.correctDocumentType)
      .reduce((acc, f) => {
        const key = `${f.aiClassification.documentType}->${f.userFeedback.correctDocumentType}`
        acc[key] = (acc[key] || 0) + 1
        return acc
      }, {} as Record<string, number>)

    const commonMisclassifications = Object.entries(misclassifications)
      .map(([key, count]) => {
        const [aiType, correctType] = key.split('->')
        return { aiType, correctType, count }
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)

    return {
      totalFeedback,
      accurateClassifications,
      accuracyRate,
      commonMisclassifications
    }
  }

  /**
   * Get suggestions for improving a prompt based on feedback history
   */
  getSuggestionsForPrompt(prompt: string): string[] {
    const suggestions: string[] = []
    const normalizedPrompt = prompt.toLowerCase()

    // Check for common patterns that lead to misclassification
    const relevantFeedback = this.feedbackHistory.filter(f => 
      !f.userFeedback.isAccurate && 
      this.calculateSimilarity(normalizedPrompt, f.originalPrompt.toLowerCase()) > 0.3
    )

    if (relevantFeedback.length > 0) {
      const commonIssues = this.analyzeCommonIssues(relevantFeedback)
      
      if (commonIssues.missingIndustry) {
        suggestions.push('Consider specifying your industry for more accurate classification')
      }
      
      if (commonIssues.missingTimeframe) {
        suggestions.push('Include the time period you want to analyze (monthly, quarterly, annual)')
      }
      
      if (commonIssues.ambiguousType) {
        suggestions.push('Be more specific about the type of analysis you need')
      }
      
      if (commonIssues.missingContext) {
        suggestions.push('Provide more context about your business or use case')
      }
    }

    // General suggestions based on prompt analysis
    if (prompt.length < 30) {
      suggestions.push('Try providing more details about what you want to analyze')
    }

    if (!this.containsIndustryKeywords(normalizedPrompt)) {
      suggestions.push('Mention your industry (e.g., technology, healthcare, manufacturing)')
    }

    if (!this.containsTimeKeywords(normalizedPrompt)) {
      suggestions.push('Specify the time period (e.g., monthly, quarterly, 3-year forecast)')
    }

    return suggestions.slice(0, 3) // Limit to top 3 suggestions
  }

  /**
   * Update improvements based on new feedback
   */
  private updateImprovements(feedback: ClassificationFeedback): void {
    if (!feedback.userFeedback.isAccurate && feedback.userFeedback.correctDocumentType) {
      // Extract patterns from the prompt that should lead to the correct classification
      const patterns = this.extractPatterns(feedback.originalPrompt)
      
      patterns.forEach(pattern => {
        const existingImprovement = this.improvements.find(i => i.pattern === pattern)
        
        if (existingImprovement) {
          existingImprovement.feedbackCount++
          existingImprovement.documentType = feedback.userFeedback.correctDocumentType!
          existingImprovement.industry = feedback.userFeedback.correctIndustry || existingImprovement.industry
          existingImprovement.confidence = Math.min(existingImprovement.confidence + 0.1, 1.0)
        } else {
          this.improvements.push({
            pattern,
            documentType: feedback.userFeedback.correctDocumentType!,
            industry: feedback.userFeedback.correctIndustry || 'general',
            confidence: 0.7,
            feedbackCount: 1,
            accuracy: 1.0
          })
        }
      })
    }
  }

  /**
   * Extract meaningful patterns from a prompt
   */
  private extractPatterns(prompt: string): string[] {
    const patterns: string[] = []
    const words = prompt.toLowerCase().split(/\s+/)
    
    // Extract 2-3 word phrases that might be meaningful
    for (let i = 0; i < words.length - 1; i++) {
      const twoWordPhrase = `${words[i]} ${words[i + 1]}`
      if (this.isMeaningfulPhrase(twoWordPhrase)) {
        patterns.push(twoWordPhrase)
      }
      
      if (i < words.length - 2) {
        const threeWordPhrase = `${words[i]} ${words[i + 1]} ${words[i + 2]}`
        if (this.isMeaningfulPhrase(threeWordPhrase)) {
          patterns.push(threeWordPhrase)
        }
      }
    }
    
    return patterns
  }

  /**
   * Check if a phrase is meaningful for classification
   */
  private isMeaningfulPhrase(phrase: string): boolean {
    const meaningfulWords = [
      'profitability', 'break-even', 'cash flow', 'roi', 'budget', 'variance',
      'sensitivity', 'scenario', 'cost benefit', 'financial dashboard',
      'saas', 'manufacturing', 'retail', 'healthcare', 'technology',
      'monthly', 'quarterly', 'annual', 'forecast', 'analysis'
    ]
    
    return meaningfulWords.some(word => phrase.includes(word))
  }

  /**
   * Analyze common issues in misclassified feedback
   */
  private analyzeCommonIssues(feedback: ClassificationFeedback[]): {
    missingIndustry: boolean
    missingTimeframe: boolean
    ambiguousType: boolean
    missingContext: boolean
  } {
    const issues = {
      missingIndustry: false,
      missingTimeframe: false,
      ambiguousType: false,
      missingContext: false
    }

    feedback.forEach(f => {
      if (!this.containsIndustryKeywords(f.originalPrompt.toLowerCase())) {
        issues.missingIndustry = true
      }
      
      if (!this.containsTimeKeywords(f.originalPrompt.toLowerCase())) {
        issues.missingTimeframe = true
      }
      
      if (f.originalPrompt.length < 50) {
        issues.missingContext = true
      }
      
      if (f.aiClassification.confidence < 0.7) {
        issues.ambiguousType = true
      }
    })

    return issues
  }

  /**
   * Check if prompt contains industry keywords
   */
  private containsIndustryKeywords(prompt: string): boolean {
    const industryKeywords = [
      'saas', 'software', 'technology', 'healthcare', 'manufacturing',
      'retail', 'finance', 'real estate', 'energy', 'agriculture'
    ]
    
    return industryKeywords.some(keyword => prompt.includes(keyword))
  }

  /**
   * Check if prompt contains time-related keywords
   */
  private containsTimeKeywords(prompt: string): boolean {
    const timeKeywords = [
      'monthly', 'quarterly', 'annual', 'year', 'month', 'quarter',
      'forecast', 'projection', 'budget', 'period'
    ]
    
    return timeKeywords.some(keyword => prompt.includes(keyword))
  }

  /**
   * Calculate similarity between two strings
   */
  private calculateSimilarity(str1: string, str2: string): number {
    const words1 = new Set(str1.split(/\s+/))
    const words2 = new Set(str2.split(/\s+/))
    
    const intersection = new Set([...words1].filter(word => words2.has(word)))
    const union = new Set([...words1, ...words2])
    
    return intersection.size / union.size
  }

  /**
   * Load feedback history from localStorage
   */
  private loadFeedbackHistory(): void {
    try {
      const stored = localStorage.getItem('classification_feedback_history')
      if (stored) {
        const parsed = JSON.parse(stored)
        this.feedbackHistory = parsed.map((f: any) => ({
          ...f,
          timestamp: new Date(f.timestamp)
        }))
      }

      const storedImprovements = localStorage.getItem('classification_improvements')
      if (storedImprovements) {
        this.improvements = JSON.parse(storedImprovements)
      }
    } catch (error) {
      console.error('Failed to load feedback history:', error)
      this.feedbackHistory = []
      this.improvements = []
    }
  }

  /**
   * Save feedback history to localStorage
   */
  private async saveFeedbackHistory(): Promise<void> {
    try {
      localStorage.setItem('classification_feedback_history', JSON.stringify(this.feedbackHistory))
      localStorage.setItem('classification_improvements', JSON.stringify(this.improvements))
    } catch (error) {
      console.error('Failed to save feedback history:', error)
    }
  }

  /**
   * Clear all feedback history (for testing/reset)
   */
  clearHistory(): void {
    this.feedbackHistory = []
    this.improvements = []
    localStorage.removeItem('classification_feedback_history')
    localStorage.removeItem('classification_improvements')
  }

  /**
   * Export feedback data for analysis
   */
  exportFeedbackData(): {
    feedbackHistory: ClassificationFeedback[]
    improvements: ClassificationImprovement[]
    stats: ReturnType<typeof this.getAccuracyStats>
  } {
    return {
      feedbackHistory: this.feedbackHistory,
      improvements: this.improvements,
      stats: this.getAccuracyStats()
    }
  }
}