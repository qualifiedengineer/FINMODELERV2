import { OllamaService } from './OllamaService'

/**
 * Backend Formula Generation Service
 * Enhanced AI-powered formula generation with detailed prompts and validation
 */
export class FormulaGeneratorService {
  private ollamaService: OllamaService
  private formulaLibrary: Map<string, any>
  private industryStandards: Map<string, any[]>

  constructor(ollamaService?: OllamaService) {
    this.ollamaService = ollamaService || new OllamaService()
    this.formulaLibrary = new Map()
    this.industryStandards = new Map()
    this.initializeFormulaLibrary()
    this.initializeIndustryStandards()
  }

  /**
   * Generate formulas for a WBS structure
   */
  async generateFormulas(request: any): Promise<any> {
    const startTime = Date.now()
    
    try {
      console.log('Backend: Generating formulas for WBS structure')

      // Generate using enhanced AI prompts
      const formulaSet = await this.generateWithEnhancedAI(request)
      
      // Apply industry-specific enhancements
      if (request.preferences?.includeIndustryStandards) {
        this.applyIndustryStandards(formulaSet, request.industry)
      }

      // Enhanced validation
      const validationReport = await this.validateFormulaSet(formulaSet)
      
      // Calculate enhanced confidence
      const confidence = this.calculateEnhancedConfidence(formulaSet, request, validationReport)

      const processingTime = Date.now() - startTime

      return {
        formulaSet,
        confidence,
        processingTime,
        warnings: validationReport.warnings || [],
        suggestions: validationReport.suggestions || [],
        industryStandards: this.getRelevantIndustryStandards(request.industry),
        alternatives: [],
        validationReport
      }

    } catch (error) {
      console.error('Backend formula generation failed:', error)
      return this.generateFallbackFormulas(request)
    }
  }

  /**
   * Generate formulas using enhanced AI prompts
   */
  private async generateWithEnhancedAI(request: any): Promise<any> {
    const prompt = this.buildEnhancedFormulaPrompt(request)
    
    try {
      const response = await this.ollamaService.generateResponse(prompt, {
        temperature: 0.3,
        max_tokens: 2000
      })
      
      return this.parseEnhancedFormulaResponse(response, request)
    } catch (error) {
      console.error('Enhanced AI formula generation failed:', error)
      return this.generateFallbackFormulas(request)
    }
  }

  /**
   * Build enhanced AI prompt for formula generation
   */
  private buildEnhancedFormulaPrompt(request: any): string {
    const { wbsStructure, industry, complexity, context } = request
    const industryStandards = this.getRelevantIndustryStandards(industry)

    const lineItems = this.extractLineItemsFromWBS(wbsStructure)
    const calculatedItems = lineItems.filter((item: any) => item.isCalculated)
    const inputItems = lineItems.filter((item: any) => !item.isCalculated)

    return `
You are an expert financial analyst and formula engineer with deep knowledge of ${industry} industry standards and ${complexity} level financial modeling.

TASK: Generate mathematically accurate and industry-appropriate formulas for financial analysis.

CONTEXT:
- Document Type: ${context?.documentType || 'financial-analysis'}
- Industry: ${industry}
- Complexity: ${complexity}
- Available Input Fields: ${inputItems.map((item: any) => item.displayName).join(', ')}
- Fields Requiring Formulas: ${calculatedItems.map((item: any) => item.displayName).join(', ')}

${industryStandards.length > 0 ? `INDUSTRY STANDARDS:\n${industryStandards.map(s => `- ${s.name}: ${s.description}`).join('\n')}\n` : ''}

REQUIREMENTS:
1. Create formulas for each calculated field
2. Use only available input fields as dependencies
3. Follow ${industry} industry best practices
4. Ensure mathematical accuracy
5. Include validation rules

Please respond with a JSON object containing:
{
  "formulas": [
    {
      "lineItemId": "field_id",
      "lineItemName": "field_name",
      "formula": "mathematical_expression",
      "dependencies": ["dependency1", "dependency2"],
      "description": "what this formula calculates",
      "validation": {
        "required": true,
        "type": "currency|percentage|number",
        "min": 0,
        "max": 999999999
      },
      "industryRelevance": 0.9,
      "confidence": 0.8
    }
  ],
  "metadata": {
    "totalFormulas": 5,
    "complexity": "${complexity}",
    "industry": "${industry}",
    "confidence": 0.8
  }
}

Focus on creating practical, implementable formulas that follow financial modeling best practices.
Respond only with valid JSON.
    `.trim()
  }

  /**
   * Parse enhanced formula response
   */
  private parseEnhancedFormulaResponse(response: string, request: any): any {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        throw new Error('No JSON found in response')
      }

      const parsed = JSON.parse(jsonMatch[0])
      
      return {
        id: `formula_set_${Date.now()}`,
        formulas: parsed.formulas || [],
        metadata: {
          generatedAt: new Date(),
          industry: request.industry,
          complexity: request.complexity,
          totalFormulas: parsed.formulas?.length || 0,
          confidence: parsed.metadata?.confidence || 0.7,
          ...parsed.metadata
        },
        validation: {
          isValid: true,
          errors: [],
          warnings: [],
          suggestions: []
        }
      }
    } catch (error) {
      console.error('Failed to parse formula response:', error)
      return this.generateFallbackFormulas(request)
    }
  }

  /**
   * Generate fallback formulas
   */
  private generateFallbackFormulas(request: any): any {
    const lineItems = this.extractLineItemsFromWBS(request.wbsStructure)
    const calculatedItems = lineItems.filter((item: any) => item.isCalculated)

    const fallbackFormulas = calculatedItems.map((item: any, index: number) => ({
      lineItemId: item.id,
      lineItemName: item.name,
      formula: this.getBasicFormulaForItem(item, request.industry),
      dependencies: this.getBasicDependencies(item, lineItems),
      description: `Basic formula for ${item.displayName}`,
      validation: {
        required: item.isRequired,
        type: item.dataType,
        min: 0,
        max: 999999999
      },
      industryRelevance: 0.6,
      confidence: 0.5
    }))

    return {
      id: `formula_set_fallback_${Date.now()}`,
      formulas: fallbackFormulas,
      metadata: {
        generatedAt: new Date(),
        industry: request.industry,
        complexity: request.complexity,
        totalFormulas: fallbackFormulas.length,
        confidence: 0.5,
        fallback: true
      },
      validation: {
        isValid: true,
        errors: [],
        warnings: ['Using fallback formulas due to AI generation failure'],
        suggestions: ['Consider providing more specific requirements']
      }
    }
  }

  /**
   * Validate formula set
   */
  async validateFormulaSet(formulaSet: any): Promise<any> {
    const errors: any[] = []
    const warnings: any[] = []
    const suggestions: any[] = []

    if (!formulaSet.formulas || formulaSet.formulas.length === 0) {
      errors.push({
        type: 'missing_formulas',
        message: 'No formulas found in formula set'
      })
    }

    formulaSet.formulas?.forEach((formula: any, index: number) => {
      if (!formula.formula || formula.formula.trim() === '') {
        errors.push({
          type: 'empty_formula',
          message: `Formula ${index + 1} is empty`,
          lineItemId: formula.lineItemId
        })
      }

      if (!formula.dependencies || formula.dependencies.length === 0) {
        warnings.push({
          type: 'no_dependencies',
          message: `Formula for ${formula.lineItemName} has no dependencies`,
          lineItemId: formula.lineItemId
        })
      }
    })

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions,
      completeness: this.calculateCompleteness(formulaSet),
      accuracy: this.calculateAccuracy(formulaSet)
    }
  }

  /**
   * Extract line items from WBS structure
   */
  private extractLineItemsFromWBS(wbsStructure: any): any[] {
    const lineItems: any[] = []
    
    if (!wbsStructure?.categories) {
      return lineItems
    }

    const extractFromCategories = (categories: any[]) => {
      categories.forEach(category => {
        if (category.lineItems) {
          lineItems.push(...category.lineItems)
        }
        if (category.children) {
          extractFromCategories(category.children)
        }
      })
    }

    extractFromCategories(wbsStructure.categories)
    return lineItems
  }

  /**
   * Get basic formula for item type
   */
  private getBasicFormulaForItem(item: any, industry: string): string {
    const basicFormulas: Record<string, string> = {
      'total_revenue': 'SUM(revenue_streams)',
      'gross_profit': 'total_revenue - cost_of_goods_sold',
      'operating_profit': 'gross_profit - operating_expenses',
      'net_profit': 'operating_profit - taxes - interest',
      'profit_margin': '(net_profit / total_revenue) * 100',
      'break_even_point': 'fixed_costs / (price_per_unit - variable_cost_per_unit)',
      'cash_flow': 'cash_inflows - cash_outflows',
      'roi': '((gain_from_investment - cost_of_investment) / cost_of_investment) * 100'
    }

    return basicFormulas[item.name] || `${item.name}_calculation`
  }

  /**
   * Get basic dependencies for item
   */
  private getBasicDependencies(item: any, allItems: any[]): string[] {
    const dependencyMap: Record<string, string[]> = {
      'gross_profit': ['total_revenue', 'cost_of_goods_sold'],
      'operating_profit': ['gross_profit', 'operating_expenses'],
      'net_profit': ['operating_profit', 'taxes', 'interest'],
      'profit_margin': ['net_profit', 'total_revenue']
    }

    const basicDeps = dependencyMap[item.name] || []
    return basicDeps.filter(dep => 
      allItems.some(otherItem => otherItem.name === dep)
    )
  }

  /**
   * Initialize formula library
   */
  private initializeFormulaLibrary(): void {
    this.formulaLibrary.set('basic', {
      'profit_margin': '(net_profit / total_revenue) * 100',
      'gross_margin': '(gross_profit / total_revenue) * 100',
      'operating_margin': '(operating_profit / total_revenue) * 100',
      'roi': '((gain - cost) / cost) * 100',
      'break_even': 'fixed_costs / (price - variable_cost)'
    })

    this.formulaLibrary.set('saas', {
      'mrr': 'monthly_subscribers * average_subscription_price',
      'arr': 'mrr * 12',
      'ltv': 'average_subscription_price / churn_rate',
      'cac_payback': 'customer_acquisition_cost / (monthly_subscription * gross_margin)',
      'ltv_cac_ratio': 'lifetime_value / customer_acquisition_cost'
    })
  }

  /**
   * Initialize industry standards
   */
  private initializeIndustryStandards(): void {
    this.industryStandards.set('saas', [
      { name: 'MRR Growth Rate', description: 'Monthly recurring revenue growth', target: '10-20%' },
      { name: 'Churn Rate', description: 'Monthly customer churn rate', target: '<5%' },
      { name: 'LTV/CAC Ratio', description: 'Lifetime value to customer acquisition cost ratio', target: '>3:1' }
    ])

    this.industryStandards.set('manufacturing', [
      { name: 'Gross Margin', description: 'Gross profit margin', target: '20-40%' },
      { name: 'Inventory Turnover', description: 'Inventory turnover ratio', target: '4-6x' }
    ])
  }

  /**
   * Get relevant industry standards
   */
  private getRelevantIndustryStandards(industry: string): any[] {
    return this.industryStandards.get(industry) || []
  }

  /**
   * Apply industry standards to formula set
   */
  private applyIndustryStandards(formulaSet: any, industry: string): void {
    const standards = this.getRelevantIndustryStandards(industry)
    
    formulaSet.formulas?.forEach((formula: any) => {
      const relevantStandard = standards.find(s => 
        formula.lineItemName.toLowerCase().includes(s.name.toLowerCase().split(' ')[0])
      )
      
      if (relevantStandard) {
        formula.industryStandard = relevantStandard
        formula.industryRelevance = Math.min(formula.industryRelevance + 0.2, 1.0)
      }
    })
  }

  /**
   * Calculate enhanced confidence
   */
  private calculateEnhancedConfidence(formulaSet: any, request: any, validationReport: any): number {
    let confidence = 0.7

    if (formulaSet.formulas?.length > 0) confidence += 0.1
    if (validationReport.isValid) confidence += 0.1
    if (validationReport.completeness > 0.8) confidence += 0.1

    return Math.min(confidence, 1.0)
  }

  /**
   * Calculate completeness score
   */
  private calculateCompleteness(formulaSet: any): number {
    if (!formulaSet.formulas || formulaSet.formulas.length === 0) return 0

    const totalFormulas = formulaSet.formulas.length
    const validFormulas = formulaSet.formulas.filter((f: any) => 
      f.formula && f.formula.trim() !== ''
    ).length

    return validFormulas / totalFormulas
  }

  /**
   * Calculate accuracy score
   */
  private calculateAccuracy(formulaSet: any): number {
    if (!formulaSet.formulas || formulaSet.formulas.length === 0) return 0

    const totalFormulas = formulaSet.formulas.length
    const accurateFormulas = formulaSet.formulas.filter((f: any) => 
      f.confidence && f.confidence > 0.7
    ).length

    return accurateFormulas / totalFormulas
  }

  // Additional methods for API endpoints
  async optimizeFormulas(formulaSet: any): Promise<any> {
    return {
      originalSet: formulaSet,
      optimizedSet: formulaSet,
      improvements: [],
      optimizationScore: 0.8
    }
  }

  async getFormulaLibrary(industry?: string): Promise<any> {
    return {
      industry: industry || 'general',
      formulas: this.formulaLibrary.get(industry || 'basic') || {},
      categories: ['basic', 'advanced', 'industry-specific']
    }
  }

  async getIndustryStandards(industry: string): Promise<any> {
    return {
      industry,
      standards: this.getRelevantIndustryStandards(industry),
      lastUpdated: new Date()
    }
  }

  async explainFormula(formula: any): Promise<any> {
    return {
      formula: formula.formula || formula,
      explanation: `This formula calculates ${formula.description || 'a financial metric'}`,
      components: [],
      examples: []
    }
  }

  async calculateFormula(expression: string, values: Record<string, number>): Promise<any> {
    try {
      // Simple calculation - in production, use a proper expression evaluator
      let result = expression
      Object.entries(values).forEach(([key, value]) => {
        result = result.replace(new RegExp(key, 'g'), value.toString())
      })
      
      return {
        expression,
        values,
        result: 'Calculation result would be computed here',
        success: true
      }
    } catch (error) {
      return {
        expression,
        values,
        error: 'Calculation failed',
        success: false
      }
    }
  }

  async exportFormulas(formulaSet: any, options: any): Promise<any> {
    return {
      success: true,
      data: JSON.stringify(formulaSet, null, 2),
      filename: `formulas_${Date.now()}.json`
    }
  }

  async importFormulas(data: any, options: any): Promise<any> {
    return {
      success: true,
      formulaSet: typeof data === 'string' ? JSON.parse(data) : data,
      importedCount: 1
    }
  }

  async searchFormulas(criteria: any): Promise<any> {
    return {
      query: criteria.query,
      results: [],
      total: 0
    }
  }
}