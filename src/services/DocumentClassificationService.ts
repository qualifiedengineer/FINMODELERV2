/**
 * Document Classification Service
 * Handles classification of natural language document requests
 */
export class DocumentClassificationService {
  private ollamaService: any

  constructor(ollamaService: any) {
    this.ollamaService = ollamaService
  }

  /**
   * Classify a document request from natural language
   */
  async classifyRequest(request: {
    prompt: string
    documentType?: string
    industry?: string
    complexity?: string
  }) {
    try {
      // For now, return a mock classification
      // In production, this would call the backend API
      return {
        documentType: request.documentType || this.extractDocumentType(request.prompt),
        industry: request.industry || this.extractIndustry(request.prompt),
        complexity: request.complexity || 'intermediate',
        confidence: 0.85,
        title: this.generateTitle(request.prompt),
        description: 'AI-generated financial document',
        extractedContext: {
          timeframe: this.extractTimeframe(request.prompt),
          keyMetrics: this.extractKeyMetrics(request.prompt),
          objectives: this.extractObjectives(request.prompt)
        }
      }
    } catch (error) {
      console.error('Classification failed:', error)
      throw new Error('Failed to classify document request')
    }
  }

  private extractDocumentType(prompt: string): string {
    const lowerPrompt = prompt.toLowerCase()
    
    if (lowerPrompt.includes('break-even') || lowerPrompt.includes('breakeven')) {
      return 'break-even-analysis'
    }
    if (lowerPrompt.includes('cash flow') || lowerPrompt.includes('cashflow')) {
      return 'cash-flow-forecast'
    }
    if (lowerPrompt.includes('roi') || lowerPrompt.includes('return on investment')) {
      return 'roi-analysis'
    }
    if (lowerPrompt.includes('budget') && lowerPrompt.includes('variance')) {
      return 'budget-variance'
    }
    if (lowerPrompt.includes('profitability') || lowerPrompt.includes('profit')) {
      return 'profitability-analysis'
    }
    
    return 'profitability-analysis' // default
  }

  private extractIndustry(prompt: string): string {
    const lowerPrompt = prompt.toLowerCase()
    
    if (lowerPrompt.includes('saas') || lowerPrompt.includes('subscription')) {
      return 'saas'
    }
    if (lowerPrompt.includes('manufacturing') || lowerPrompt.includes('production')) {
      return 'manufacturing'
    }
    if (lowerPrompt.includes('retail') || lowerPrompt.includes('store')) {
      return 'retail'
    }
    if (lowerPrompt.includes('tech') || lowerPrompt.includes('software')) {
      return 'technology'
    }
    if (lowerPrompt.includes('healthcare') || lowerPrompt.includes('medical')) {
      return 'healthcare'
    }
    
    return 'general'
  }

  private extractTimeframe(prompt: string): string {
    const lowerPrompt = prompt.toLowerCase()
    
    if (lowerPrompt.includes('monthly')) return 'monthly'
    if (lowerPrompt.includes('quarterly')) return 'quarterly'
    if (lowerPrompt.includes('annual') || lowerPrompt.includes('yearly')) return 'annual'
    
    return 'annual'
  }

  private extractKeyMetrics(prompt: string): string[] {
    const metrics: string[] = []
    const lowerPrompt = prompt.toLowerCase()

    if (lowerPrompt.includes('revenue') || lowerPrompt.includes('sales')) {
      metrics.push('revenue')
    }
    if (lowerPrompt.includes('profit') || lowerPrompt.includes('margin')) {
      metrics.push('profit')
    }
    if (lowerPrompt.includes('cost') || lowerPrompt.includes('expense')) {
      metrics.push('costs')
    }
    if (lowerPrompt.includes('cash flow')) {
      metrics.push('cash_flow')
    }
    if (lowerPrompt.includes('roi') || lowerPrompt.includes('return')) {
      metrics.push('roi')
    }

    return metrics
  }

  private extractObjectives(prompt: string): string[] {
    const objectives: string[] = []
    const lowerPrompt = prompt.toLowerCase()

    if (lowerPrompt.includes('analyze') || lowerPrompt.includes('analysis')) {
      objectives.push('analyze_performance')
    }
    if (lowerPrompt.includes('forecast') || lowerPrompt.includes('predict')) {
      objectives.push('forecast_future')
    }
    if (lowerPrompt.includes('compare') || lowerPrompt.includes('comparison')) {
      objectives.push('compare_scenarios')
    }
    if (lowerPrompt.includes('track') || lowerPrompt.includes('monitor')) {
      objectives.push('track_metrics')
    }

    return objectives
  }

  private generateTitle(prompt: string): string {
    const documentType = this.extractDocumentType(prompt)
    const industry = this.extractIndustry(prompt)
    
    const typeMap: Record<string, string> = {
      'profitability-analysis': 'Profitability Analysis',
      'break-even-analysis': 'Break-Even Analysis',
      'cash-flow-forecast': 'Cash Flow Forecast',
      'budget-variance': 'Budget Variance Analysis',
      'roi-analysis': 'ROI Analysis'
    }

    const industryMap: Record<string, string> = {
      'saas': 'SaaS',
      'technology': 'Technology',
      'healthcare': 'Healthcare',
      'manufacturing': 'Manufacturing',
      'retail': 'Retail',
      'general': ''
    }

    const typeTitle = typeMap[documentType] || 'Financial Analysis'
    const industryTitle = industryMap[industry] || ''

    return industryTitle ? `${industryTitle} ${typeTitle}` : typeTitle
  }
}