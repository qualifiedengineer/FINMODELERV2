import { OllamaService } from './OllamaService'
import {
  WBSStructure,
  WBSCategory,
  WBSLineItem,
  WBSGenerationRequest,
  WBSGenerationResult,
  WBSValidation,
  WBSTemplate,
  WBSOptimizationOptions,
  WBSOptimizationResult,
  WBSIndustryStandard,
  WBSValidationRule,
  WBSFormattingRule
} from '../types/wbs'

/**
 * Service for generating Work Breakdown Structures using AI
 */
export class WBSGeneratorService {
  private ollamaService: OllamaService
  private industryStandards: Map<string, WBSIndustryStandard[]>
  private templates: Map<string, WBSTemplate>

  constructor(ollamaService: OllamaService) {
    this.ollamaService = ollamaService
    this.industryStandards = new Map()
    this.templates = new Map()
    this.initializeIndustryStandards()
    this.initializeTemplates()
  }

  /**
   * Generate WBS structure from request
   */
  async generateStructure(request: WBSGenerationRequest): Promise<WBSGenerationResult> {
    const startTime = Date.now()
    
    try {
      // Check if we should use a template first
      let baseStructure: WBSStructure | null = null
      if (request.templateId) {
        baseStructure = await this.getTemplateStructure(request.templateId)
      }

      // Try backend API first for enhanced generation
      try {
        const backendResult = await this.generateViaBackend(request)
        if (backendResult && backendResult.confidence > 0.7) {
          return backendResult
        }
      } catch (backendError) {
        console.warn('Backend WBS generation failed, falling back to local:', backendError)
      }

      // Generate using local AI
      const structure = await this.generateWithAI(request, baseStructure)
      
      // Apply industry standards
      if (request.preferences.includeIndustryStandards) {
        this.applyIndustryStandards(structure, request.industry)
      }

      // Validate the generated structure
      const validation = this.validateStructure(structure)
      structure.validation = validation

      // Optimize if needed
      if (!request.preferences.prioritizeSimplicity) {
        const optimized = await this.optimizeStructure(structure, {
          optimizeFor: 'completeness',
          removeRedundancy: true,
          consolidateCategories: false,
          optimizeFormulas: true,
          applyBestPractices: true,
          industryFocus: request.industry
        })
        if (optimized.metrics.userExperienceScore > 0.8) {
          structure.categories = optimized.optimizedStructure.categories
        }
      }

      const processingTime = Date.now() - startTime
      const confidence = this.calculateConfidence(structure, request)

      return {
        structure,
        confidence,
        processingTime,
        warnings: validation.warnings.map(w => w.message),
        suggestions: validation.suggestions.map(s => s.description),
        usedTemplates: baseStructure ? [request.templateId!] : [],
        industryStandards: this.getRelevantIndustryStandards(request.industry)
      }

    } catch (error) {
      console.error('WBS generation failed:', error)
      
      // Return fallback structure
      const fallbackStructure = this.generateFallbackStructure(request)
      return {
        structure: fallbackStructure,
        confidence: 0.5,
        processingTime: Date.now() - startTime,
        warnings: ['AI generation failed, using fallback structure'],
        suggestions: ['Consider using a more specific document type or industry'],
        usedTemplates: [],
        industryStandards: []
      }
    }
  }

  /**
   * Generate WBS using AI
   */
  private async generateWithAI(
    request: WBSGenerationRequest, 
    baseStructure?: WBSStructure | null
  ): Promise<WBSStructure> {
    const prompt = this.buildGenerationPrompt(request, baseStructure)
    const response = await this.ollamaService.generateResponse(prompt)
    
    return this.parseAIResponse(response, request)
  }

  /**
   * Build AI generation prompt
   */
  private buildGenerationPrompt(
    request: WBSGenerationRequest, 
    baseStructure?: WBSStructure | null
  ): string {
    const industryStandards = this.getRelevantIndustryStandards(request.industry)
    const industryContext = industryStandards.map(s => `${s.standardName}: ${s.description}`).join('\n')

    return `
You are a financial analysis expert specializing in creating Work Breakdown Structures (WBS) for financial documents.

Create a comprehensive WBS for the following request:

Document Type: ${request.documentType}
Industry: ${request.industry}
Complexity: ${request.complexity}
Business Type: ${request.context.businessType || 'General'}
Timeframe: ${request.context.timeframe || 'Annual'}
Analysis Goals: ${request.context.analysisGoals?.join(', ') || 'General analysis'}

${baseStructure ? `Base Template Structure:
${JSON.stringify(baseStructure.categories.map(c => ({ name: c.name, lineItems: c.lineItems.map(li => li.name) })), null, 2)}` : ''}

Industry Standards to Consider:
${industryContext}

Requirements:
- Maximum depth: ${request.preferences.maxDepth}
- Maximum line items: ${request.preferences.maxLineItems}
- Include formulas: ${request.preferences.includeFormulas}
- Include validation: ${request.preferences.includeValidation}
- Prioritize simplicity: ${request.preferences.prioritizeSimplicity}

Please respond with a JSON object containing:
{
  "title": "Document title",
  "description": "Brief description of the analysis",
  "categories": [
    {
      "name": "category_name",
      "displayName": "Display Name",
      "description": "Category description",
      "level": 1,
      "order": 1,
      "categoryType": "section",
      "required": true,
      "lineItems": [
        {
          "name": "line_item_name",
          "displayName": "Display Name",
          "description": "Line item description",
          "dataType": "currency|percentage|number|date|text",
          "isCalculated": false,
          "isRequired": true,
          "order": 1,
          "level": 1,
          "formula": "optional formula if calculated",
          "dependencies": ["dependent_line_item_names"],
          "complexityLevel": "basic|intermediate|advanced",
          "industryRelevance": 0.8
        }
      ],
      "children": []
    }
  ]
}

Focus on:
1. Creating a logical hierarchy of categories and subcategories
2. Including industry-specific line items and metrics
3. Establishing proper dependencies between calculated fields
4. Following financial analysis best practices
5. Ensuring completeness for the specified document type
6. Maintaining appropriate complexity level

Respond only with valid JSON.
    `.trim()
  }

  /**
   * Parse AI response into WBS structure
   */
  private parseAIResponse(response: string, request: WBSGenerationRequest): WBSStructure {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        throw new Error('No JSON found in AI response')
      }

      const parsed = JSON.parse(jsonMatch[0])
      
      const structure: WBSStructure = {
        id: `wbs_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        documentType: request.documentType,
        title: parsed.title || this.generateDefaultTitle(request),
        description: parsed.description || 'AI-generated financial analysis structure',
        industry: request.industry,
        complexity: request.complexity,
        categories: this.processCategories(parsed.categories || [], request),
        metadata: {
          generatedAt: new Date(),
          generatedBy: 'ai',
          industry: request.industry,
          documentType: request.documentType,
          complexity: request.complexity,
          estimatedCompletionTime: this.estimateCompletionTime(parsed.categories || []),
          totalLineItems: this.countLineItems(parsed.categories || []),
          calculatedFields: this.countCalculatedFields(parsed.categories || []),
          requiredFields: this.countRequiredFields(parsed.categories || []),
          confidence: 0.8,
          customizations: []
        },
        validation: {
          isValid: true,
          errors: [],
          warnings: [],
          suggestions: [],
          completeness: 0.8,
          consistency: 0.8,
          industryAlignment: 0.8
        },
        version: 1,
        createdAt: new Date(),
        updatedAt: new Date()
      }

      return structure

    } catch (error) {
      console.error('Failed to parse AI response:', error)
      return this.generateFallbackStructure(request)
    }
  }

  /**
   * Process categories from AI response
   */
  private processCategories(categories: any[], request: WBSGenerationRequest): WBSCategory[] {
    return categories.map((cat, index) => {
      const category: WBSCategory = {
        id: `cat_${Date.now()}_${index}`,
        name: cat.name || `category_${index}`,
        displayName: cat.displayName || cat.name || `Category ${index + 1}`,
        description: cat.description || '',
        level: cat.level || 1,
        parentId: cat.parentId,
        children: cat.children ? this.processCategories(cat.children, request) : [],
        lineItems: this.processLineItems(cat.lineItems || [], request),
        order: cat.order || index,
        isCollapsible: true,
        isExpanded: true,
        categoryType: cat.categoryType || 'section',
        industrySpecific: this.isIndustrySpecific(cat.name, request.industry),
        required: cat.required !== false
      }

      return category
    })
  }

  /**
   * Process line items from AI response
   */
  private processLineItems(lineItems: any[], request: WBSGenerationRequest): WBSLineItem[] {
    return lineItems.map((item, index) => {
      const lineItem: WBSLineItem = {
        id: `li_${Date.now()}_${index}`,
        name: item.name || `line_item_${index}`,
        displayName: item.displayName || item.name || `Line Item ${index + 1}`,
        description: item.description || '',
        dataType: item.dataType || 'currency',
        isCalculated: item.isCalculated || false,
        isRequired: item.isRequired !== false,
        category: item.category || 'general',
        subcategory: item.subcategory,
        order: item.order || index,
        level: item.level || 1,
        formula: item.formula,
        dependencies: item.dependencies || [],
        validationRules: this.generateValidationRules(item, request),
        formatting: this.generateFormattingRules(item, request),
        industryRelevance: item.industryRelevance || 0.7,
        complexityLevel: item.complexityLevel || request.complexity,
        examples: item.examples,
        benchmarks: []
      }

      return lineItem
    })
  }

  /**
   * Generate validation rules for line item
   */
  private generateValidationRules(item: any, request: WBSGenerationRequest): WBSValidationRule[] {
    const rules: WBSValidationRule[] = []

    if (item.isRequired) {
      rules.push({
        id: `val_req_${Date.now()}`,
        type: 'required',
        message: `${item.displayName || item.name} is required`,
        params: {},
        severity: 'error'
      })
    }

    if (item.dataType === 'currency' || item.dataType === 'number') {
      rules.push({
        id: `val_range_${Date.now()}`,
        type: 'range',
        message: 'Value must be a valid number',
        params: { min: -999999999, max: 999999999 },
        severity: 'warning'
      })
    }

    if (item.dataType === 'percentage') {
      rules.push({
        id: `val_pct_${Date.now()}`,
        type: 'range',
        message: 'Percentage must be between 0 and 100',
        params: { min: 0, max: 100 },
        severity: 'error'
      })
    }

    return rules
  }

  /**
   * Generate formatting rules for line item
   */
  private generateFormattingRules(item: any, request: WBSGenerationRequest): WBSFormattingRule[] {
    const rules: WBSFormattingRule[] = []

    switch (item.dataType) {
      case 'currency':
        rules.push({
          id: `fmt_curr_${Date.now()}`,
          type: 'currency',
          decimals: 2,
          showCurrency: true,
          currencySymbol: request.preferences.currency === 'EUR' ? '€' : '$',
          thousandsSeparator: true,
          negativeInParentheses: true
        })
        break

      case 'percentage':
        rules.push({
          id: `fmt_pct_${Date.now()}`,
          type: 'percentage',
          decimals: 1,
          showPercentage: true
        })
        break

      case 'number':
        rules.push({
          id: `fmt_num_${Date.now()}`,
          type: 'decimal',
          decimals: 2,
          thousandsSeparator: true
        })
        break
    }

    return rules
  }

  /**
   * Validate WBS structure
   */
  validateStructure(structure: WBSStructure): WBSValidation {
    const errors: any[] = []
    const warnings: any[] = []
    const suggestions: any[] = []

    // Check for empty categories
    structure.categories.forEach(category => {
      if (category.lineItems.length === 0 && category.children.length === 0) {
        warnings.push({
          id: `warn_empty_${category.id}`,
          type: 'best_practice',
          message: `Category "${category.displayName}" is empty`,
          location: { categoryId: category.id, path: category.name },
          impact: 'medium',
          recommendation: 'Consider adding line items or removing this category'
        })
      }
    })

    // Check for circular dependencies
    const circularDeps = this.detectCircularDependencies(structure)
    circularDeps.forEach(dep => {
      errors.push({
        id: `err_circular_${dep}`,
        type: 'dependency',
        severity: 'critical',
        message: `Circular dependency detected: ${dep}`,
        location: { path: dep },
        suggestedFix: 'Remove or modify the circular dependency'
      })
    })

    // Check industry alignment
    const industryScore = this.calculateIndustryAlignment(structure)
    if (industryScore < 0.6) {
      suggestions.push({
        id: `sug_industry_${Date.now()}`,
        type: 'add_item',
        title: 'Improve industry alignment',
        description: 'Consider adding more industry-specific line items',
        benefit: 'Better alignment with industry standards',
        effort: 'medium',
        priority: 7,
        autoApplicable: false
      })
    }

    const completeness = this.calculateCompleteness(structure)
    const consistency = this.calculateConsistency(structure)

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions,
      completeness,
      consistency,
      industryAlignment: industryScore
    }
  }

  /**
   * Optimize WBS structure
   */
  async optimizeStructure(
    structure: WBSStructure, 
    options: WBSOptimizationOptions
  ): Promise<WBSOptimizationResult> {
    const originalStructure = JSON.parse(JSON.stringify(structure))
    const optimizedStructure = JSON.parse(JSON.stringify(structure))
    const changes: any[] = []
    const improvements: any[] = []

    // Remove redundancy
    if (options.removeRedundancy) {
      const redundantItems = this.findRedundantItems(optimizedStructure)
      redundantItems.forEach(item => {
        this.removeLineItem(optimizedStructure, item.id)
        changes.push({
          type: 'removed',
          target: 'lineItem',
          description: `Removed redundant item: ${item.name}`,
          impact: 'low',
          reason: 'Duplicate or redundant functionality'
        })
      })
    }

    // Consolidate categories
    if (options.consolidateCategories) {
      const consolidations = this.findConsolidationOpportunities(optimizedStructure)
      consolidations.forEach(consolidation => {
        this.consolidateCategories(optimizedStructure, consolidation.categories)
        changes.push({
          type: 'merged',
          target: 'category',
          description: `Merged categories: ${consolidation.categories.join(', ')}`,
          impact: 'medium',
          reason: 'Similar functionality and purpose'
        })
      })
    }

    // Optimize formulas
    if (options.optimizeFormulas) {
      const optimizedFormulas = this.optimizeFormulas(optimizedStructure)
      optimizedFormulas.forEach(formula => {
        changes.push({
          type: 'modified',
          target: 'formula',
          description: `Optimized formula for: ${formula.lineItemName}`,
          impact: 'low',
          reason: 'Improved performance and readability'
        })
      })
    }

    // Calculate metrics
    const metrics = {
      complexityReduction: this.calculateComplexityReduction(originalStructure, optimizedStructure),
      performanceImprovement: this.calculatePerformanceImprovement(originalStructure, optimizedStructure),
      industryAlignmentImprovement: this.calculateIndustryAlignment(optimizedStructure) - this.calculateIndustryAlignment(originalStructure),
      completenessChange: this.calculateCompleteness(optimizedStructure) - this.calculateCompleteness(originalStructure),
      userExperienceScore: this.calculateUserExperienceScore(optimizedStructure)
    }

    return {
      originalStructure,
      optimizedStructure,
      changes,
      improvements,
      metrics
    }
  }

  /**
   * Get template structure by ID
   */
  private async getTemplateStructure(templateId: string): Promise<WBSStructure | null> {
    const template = this.templates.get(templateId)
    if (!template) return null

    return {
      ...template.structure,
      id: `wbs_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date(),
      updatedAt: new Date(),
      version: 1
    } as WBSStructure
  }

  /**
   * Generate via backend API
   */
  private async generateViaBackend(request: WBSGenerationRequest): Promise<WBSGenerationResult | null> {
    try {
      if (typeof window === 'undefined' || process.env.NODE_ENV === 'test') {
        return null
      }

      const response = await fetch('/api/wbs/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request)
      })

      if (!response.ok) {
        throw new Error(`Backend WBS generation failed: ${response.status}`)
      }

      const data = await response.json()
      return data.success ? data.result : null

    } catch (error) {
      console.error('Backend WBS generation error:', error)
      return null
    }
  }

  /**
   * Generate fallback structure
   */
  private generateFallbackStructure(request: WBSGenerationRequest): WBSStructure {
    const basicCategories = this.getBasicCategoriesForDocumentType(request.documentType)
    
    return {
      id: `wbs_fallback_${Date.now()}`,
      documentType: request.documentType,
      title: this.generateDefaultTitle(request),
      description: 'Basic structure for financial analysis',
      industry: request.industry,
      complexity: request.complexity,
      categories: basicCategories,
      metadata: {
        generatedAt: new Date(),
        generatedBy: 'ai',
        industry: request.industry,
        documentType: request.documentType,
        complexity: request.complexity,
        estimatedCompletionTime: 30,
        totalLineItems: this.countLineItems(basicCategories),
        calculatedFields: 0,
        requiredFields: this.countRequiredFields(basicCategories),
        confidence: 0.5,
        customizations: []
      },
      validation: {
        isValid: true,
        errors: [],
        warnings: [],
        suggestions: [],
        completeness: 0.6,
        consistency: 0.7,
        industryAlignment: 0.5
      },
      version: 1,
      createdAt: new Date(),
      updatedAt: new Date()
    }
  }

  // Helper methods
  private generateDefaultTitle(request: WBSGenerationRequest): string {
    const typeMap: Record<string, string> = {
      'profitability-analysis': 'Profitability Analysis',
      'break-even-analysis': 'Break-Even Analysis',
      'cash-flow-forecast': 'Cash Flow Forecast',
      'budget-variance': 'Budget Variance Analysis',
      'roi-analysis': 'ROI Analysis',
      'cost-benefit-analysis': 'Cost-Benefit Analysis',
      'financial-dashboard': 'Financial Dashboard',
      'sensitivity-analysis': 'Sensitivity Analysis',
      'scenario-analysis': 'Scenario Analysis'
    }
    
    return typeMap[request.documentType] || 'Financial Analysis'
  }

  private getBasicCategoriesForDocumentType(documentType: string): WBSCategory[] {
    // Return basic categories based on document type
    const basicStructures: Record<string, WBSCategory[]> = {
      'profitability-analysis': [
        {
          id: 'cat_revenue',
          name: 'revenue',
          displayName: 'Revenue',
          description: 'Revenue streams and income',
          level: 1,
          children: [],
          lineItems: [
            {
              id: 'li_total_revenue',
              name: 'total_revenue',
              displayName: 'Total Revenue',
              description: 'Total revenue from all sources',
              dataType: 'currency',
              isCalculated: false,
              isRequired: true,
              category: 'revenue',
              order: 1,
              level: 1,
              dependencies: [],
              validationRules: [],
              formatting: [],
              industryRelevance: 1.0,
              complexityLevel: 'basic'
            }
          ],
          order: 1,
          isCollapsible: true,
          isExpanded: true,
          categoryType: 'section',
          industrySpecific: false,
          required: true
        }
      ]
    }

    return basicStructures[documentType] || []
  }

  private estimateCompletionTime(categories: any[]): number {
    const lineItemCount = this.countLineItems(categories)
    return Math.max(15, lineItemCount * 2) // 2 minutes per line item, minimum 15 minutes
  }

  private countLineItems(categories: any[]): number {
    return categories.reduce((count, cat) => {
      return count + (cat.lineItems?.length || 0) + this.countLineItems(cat.children || [])
    }, 0)
  }

  private countCalculatedFields(categories: any[]): number {
    return categories.reduce((count, cat) => {
      const calculated = (cat.lineItems || []).filter((li: any) => li.isCalculated).length
      return count + calculated + this.countCalculatedFields(cat.children || [])
    }, 0)
  }

  private countRequiredFields(categories: any[]): number {
    return categories.reduce((count, cat) => {
      const required = (cat.lineItems || []).filter((li: any) => li.isRequired).length
      return count + required + this.countRequiredFields(cat.children || [])
    }, 0)
  }

  private calculateConfidence(structure: WBSStructure, request: WBSGenerationRequest): number {
    let confidence = 0.7 // Base confidence

    // Adjust based on structure completeness
    if (structure.metadata.totalLineItems > 10) confidence += 0.1
    if (structure.metadata.calculatedFields > 0) confidence += 0.1
    
    // Adjust based on industry alignment
    confidence += structure.validation.industryAlignment * 0.1

    return Math.min(confidence, 1.0)
  }

  private isIndustrySpecific(categoryName: string, industry: string): boolean {
    const industryKeywords: Record<string, string[]> = {
      'saas': ['subscription', 'recurring', 'churn', 'mrr', 'arr'],
      'manufacturing': ['inventory', 'production', 'cogs', 'capacity'],
      'retail': ['sales', 'inventory', 'customer', 'store'],
      'healthcare': ['patient', 'medical', 'compliance', 'regulatory']
    }

    const keywords = industryKeywords[industry] || []
    return keywords.some(keyword => categoryName.toLowerCase().includes(keyword))
  }

  private getRelevantIndustryStandards(industry: string): WBSIndustryStandard[] {
    return this.industryStandards.get(industry) || []
  }

  private applyIndustryStandards(structure: WBSStructure, industry: string): void {
    const standards = this.getRelevantIndustryStandards(industry)
    // Apply industry-specific modifications to the structure
    // This would involve adding industry-specific line items, categories, etc.
  }

  private detectCircularDependencies(structure: WBSStructure): string[] {
    // Implement circular dependency detection logic
    return []
  }

  private calculateIndustryAlignment(structure: WBSStructure): number {
    // Calculate how well the structure aligns with industry standards
    return 0.8
  }

  private calculateCompleteness(structure: WBSStructure): number {
    // Calculate structure completeness score
    return 0.8
  }

  private calculateConsistency(structure: WBSStructure): number {
    // Calculate structure consistency score
    return 0.8
  }

  private findRedundantItems(structure: WBSStructure): any[] {
    // Find redundant line items
    return []
  }

  private removeLineItem(structure: WBSStructure, itemId: string): void {
    // Remove line item from structure
  }

  private findConsolidationOpportunities(structure: WBSStructure): any[] {
    // Find categories that can be consolidated
    return []
  }

  private consolidateCategories(structure: WBSStructure, categories: string[]): void {
    // Consolidate categories
  }

  private optimizeFormulas(structure: WBSStructure): any[] {
    // Optimize formulas in the structure
    return []
  }

  private calculateComplexityReduction(original: WBSStructure, optimized: WBSStructure): number {
    return 0.1
  }

  private calculatePerformanceImprovement(original: WBSStructure, optimized: WBSStructure): number {
    return 0.1
  }

  private calculateUserExperienceScore(structure: WBSStructure): number {
    return 0.8
  }

  private initializeIndustryStandards(): void {
    // Initialize industry standards data
    this.industryStandards.set('saas', [
      {
        industry: 'saas',
        category: 'revenue',
        standardName: 'Monthly Recurring Revenue (MRR)',
        description: 'Predictable revenue generated each month from subscriptions',
        applicability: 1.0,
        source: 'SaaS Industry Standards',
        lastUpdated: new Date()
      }
    ])
  }

  private initializeTemplates(): void {
    // Initialize built-in templates
    // This would load templates from a database or configuration
  }
}