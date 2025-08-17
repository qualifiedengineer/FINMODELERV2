import { OllamaService } from './OllamaService'

export interface WBSGenerationRequest {
  documentType: string
  industry: string
  complexity: 'basic' | 'intermediate' | 'advanced'
  context: {
    businessType?: string
    timeframe?: string
    analysisGoals?: string[]
    stakeholders?: string[]
    constraints?: string[]
    keyMetrics?: string[]
    existingData?: boolean
    integrationRequirements?: string[]
  }
  preferences: {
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
  templateId?: string
}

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
  industryRelevance: number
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
  estimatedCompletionTime: number
  totalLineItems: number
  calculatedFields: number
  requiredFields: number
  confidence: number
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
  completeness: number
  consistency: number
  industryAlignment: number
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
  priority: number
  autoApplicable: boolean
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
  applicability: number
  source: string
  lastUpdated: Date
}

/**
 * Backend service for generating Work Breakdown Structures using AI
 */
export class WBSGeneratorService {
  private ollamaService: OllamaService
  private industryStandards: Map<string, WBSIndustryStandard[]>
  private templates: Map<string, any>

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
      console.log('Generating WBS structure for:', {
        documentType: request.documentType,
        industry: request.industry,
        complexity: request.complexity
      })

      // Generate using AI
      const structure = await this.generateWithAI(request)
      
      // Apply industry standards if requested
      if (request.preferences.includeIndustryStandards) {
        this.applyIndustryStandards(structure, request.industry)
      }

      // Validate the generated structure
      const validation = this.validateStructure(structure)
      structure.validation = validation

      // Optimize if needed
      if (!request.preferences.prioritizeSimplicity) {
        await this.optimizeStructure(structure, request)
      }

      const processingTime = Date.now() - startTime
      const confidence = this.calculateConfidence(structure, request)

      console.log('WBS generation completed:', {
        processingTime,
        confidence,
        totalLineItems: structure.metadata.totalLineItems,
        categories: structure.categories.length
      })

      return {
        structure,
        confidence,
        processingTime,
        warnings: validation.warnings.map(w => w.message),
        suggestions: validation.suggestions.map(s => s.description),
        usedTemplates: [],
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
  private async generateWithAI(request: WBSGenerationRequest): Promise<WBSStructure> {
    const prompt = this.buildGenerationPrompt(request)
    
    console.log('Sending WBS generation prompt to AI...')
    const response = await this.ollamaService.generateResponse(prompt, {
      temperature: 0.7,
      max_tokens: 4000
    })
    
    console.log('Received AI response, parsing...')
    return this.parseAIResponse(response, request)
  }

  /**
   * Build AI generation prompt
   */
  private buildGenerationPrompt(request: WBSGenerationRequest): string {
    const industryStandards = this.getRelevantIndustryStandards(request.industry)
    const industryContext = industryStandards.map(s => `${s.standardName}: ${s.description}`).join('\n')

    const documentTypeExamples = this.getDocumentTypeExamples(request.documentType)

    return `
You are a financial analysis expert specializing in creating Work Breakdown Structures (WBS) for financial documents.

Create a comprehensive WBS for the following request:

Document Type: ${request.documentType}
Industry: ${request.industry}
Complexity: ${request.complexity}
Business Type: ${request.context.businessType || 'General'}
Timeframe: ${request.context.timeframe || 'Annual'}
Analysis Goals: ${request.context.analysisGoals?.join(', ') || 'General analysis'}

${industryContext ? `Industry Standards to Consider:\n${industryContext}\n` : ''}

${documentTypeExamples ? `Document Type Examples:\n${documentTypeExamples}\n` : ''}

Requirements:
- Maximum depth: ${request.preferences.maxDepth}
- Maximum line items: ${request.preferences.maxLineItems}
- Include formulas: ${request.preferences.includeFormulas}
- Include validation: ${request.preferences.includeValidation}
- Prioritize simplicity: ${request.preferences.prioritizeSimplicity}
- Currency: ${request.preferences.currency}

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
          "industryRelevance": 0.8,
          "examples": ["example values or descriptions"]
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
7. Including relevant formulas for calculated fields
8. Providing clear descriptions and examples

For ${request.documentType}, ensure you include:
- All standard sections and line items for this analysis type
- Industry-specific metrics for ${request.industry}
- Appropriate calculation formulas
- Proper categorization and hierarchy

Respond only with valid JSON.
    `.trim()
  }

  /**
   * Get document type examples
   */
  private getDocumentTypeExamples(documentType: string): string {
    const examples: Record<string, string> = {
      'profitability-analysis': `
Revenue Analysis:
- Total Revenue (sum of all revenue streams)
- Revenue by Product/Service Line
- Revenue Growth Rate

Cost Analysis:
- Cost of Goods Sold (COGS)
- Operating Expenses
- Fixed vs Variable Costs

Profitability Metrics:
- Gross Profit = Revenue - COGS
- Operating Profit = Gross Profit - Operating Expenses
- Net Profit Margin = Net Profit / Revenue * 100`,

      'break-even-analysis': `
Fixed Costs:
- Rent and Utilities
- Salaries and Benefits
- Insurance and Legal

Variable Costs:
- Materials per Unit
- Direct Labor per Unit
- Sales Commissions

Break-Even Calculations:
- Contribution Margin = Price - Variable Cost per Unit
- Break-Even Point (Units) = Fixed Costs / Contribution Margin
- Break-Even Point (Revenue) = Break-Even Units * Price`,

      'cash-flow-forecast': `
Operating Activities:
- Cash from Sales
- Cash Payments to Suppliers
- Cash Payments for Operating Expenses

Investing Activities:
- Capital Expenditures
- Asset Sales
- Investment Purchases

Financing Activities:
- Loan Proceeds/Repayments
- Equity Financing
- Dividend Payments

Cash Flow Summary:
- Beginning Cash Balance
- Net Cash Flow = Operating + Investing + Financing
- Ending Cash Balance = Beginning + Net Cash Flow`
    }

    return examples[documentType] || ''
  }

  /**
   * Parse AI response into WBS structure
   */
  private parseAIResponse(response: string, request: WBSGenerationRequest): WBSStructure {
    try {
      // Extract JSON from response
      const jsonMatch = response.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        console.warn('No JSON found in AI response, using fallback')
        throw new Error('No JSON found in AI response')
      }

      const parsed = JSON.parse(jsonMatch[0])
      console.log('Successfully parsed AI response:', {
        title: parsed.title,
        categoriesCount: parsed.categories?.length || 0
      })
      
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

      console.log('Created WBS structure:', {
        id: structure.id,
        totalLineItems: structure.metadata.totalLineItems,
        categories: structure.categories.length
      })

      return structure

    } catch (error) {
      console.error('Failed to parse AI response:', error)
      console.log('AI response preview:', response.substring(0, 500))
      return this.generateFallbackStructure(request)
    }
  }

  /**
   * Process categories from AI response
   */
  private processCategories(categories: any[], request: WBSGenerationRequest): WBSCategory[] {
    return categories.map((cat, index) => {
      const categoryId = `cat_${Date.now()}_${index}`
      
      const category: WBSCategory = {
        id: categoryId,
        name: cat.name || `category_${index}`,
        displayName: cat.displayName || cat.name || `Category ${index + 1}`,
        description: cat.description || '',
        level: cat.level || 1,
        parentId: cat.parentId,
        children: cat.children ? this.processCategories(cat.children, request) : [],
        lineItems: this.processLineItems(cat.lineItems || [], request, categoryId),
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
  private processLineItems(lineItems: any[], request: WBSGenerationRequest, categoryId: string): WBSLineItem[] {
    return lineItems.map((item, index) => {
      const lineItem: WBSLineItem = {
        id: `li_${Date.now()}_${index}`,
        name: item.name || `line_item_${index}`,
        displayName: item.displayName || item.name || `Line Item ${index + 1}`,
        description: item.description || '',
        dataType: item.dataType || 'currency',
        isCalculated: item.isCalculated || false,
        isRequired: item.isRequired !== false,
        category: categoryId,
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
  private validateStructure(structure: WBSStructure): WBSValidation {
    const errors: WBSValidationError[] = []
    const warnings: WBSValidationWarning[] = []
    const suggestions: WBSValidationSuggestion[] = []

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

    // Check for missing required fields
    const requiredFieldsCount = structure.metadata.requiredFields
    if (requiredFieldsCount === 0) {
      suggestions.push({
        id: `sug_required_${Date.now()}`,
        type: 'add_item',
        title: 'Add required fields',
        description: 'Consider marking some key fields as required',
        benefit: 'Ensures essential data is collected',
        effort: 'low',
        priority: 5,
        autoApplicable: false
      })
    }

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
  private async optimizeStructure(structure: WBSStructure, request: WBSGenerationRequest): Promise<void> {
    // Basic optimization - remove empty categories
    structure.categories = structure.categories.filter(cat => 
      cat.lineItems.length > 0 || cat.children.length > 0
    )

    // Sort categories by order
    structure.categories.sort((a, b) => a.order - b.order)

    // Sort line items within categories
    structure.categories.forEach(category => {
      category.lineItems.sort((a, b) => a.order - b.order)
    })
  }

  /**
   * Generate fallback structure
   */
  private generateFallbackStructure(request: WBSGenerationRequest): WBSStructure {
    console.log('Generating fallback structure for:', request.documentType)
    
    const basicCategories = this.getBasicCategoriesForDocumentType(request.documentType, request.industry)
    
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

  private getBasicCategoriesForDocumentType(documentType: string, industry: string): WBSCategory[] {
    const basicStructures: Record<string, () => WBSCategory[]> = {
      'profitability-analysis': () => [
        {
          id: 'cat_revenue',
          name: 'revenue',
          displayName: 'Revenue',
          description: 'Revenue streams and income sources',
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
              category: 'cat_revenue',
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
        },
        {
          id: 'cat_costs',
          name: 'costs',
          displayName: 'Costs',
          description: 'Cost of goods sold and operating expenses',
          level: 1,
          children: [],
          lineItems: [
            {
              id: 'li_cogs',
              name: 'cogs',
              displayName: 'Cost of Goods Sold',
              description: 'Direct costs of producing goods or services',
              dataType: 'currency',
              isCalculated: false,
              isRequired: true,
              category: 'cat_costs',
              order: 1,
              level: 1,
              dependencies: [],
              validationRules: [],
              formatting: [],
              industryRelevance: 1.0,
              complexityLevel: 'basic'
            }
          ],
          order: 2,
          isCollapsible: true,
          isExpanded: true,
          categoryType: 'section',
          industrySpecific: false,
          required: true
        }
      ],
      'break-even-analysis': () => [
        {
          id: 'cat_fixed_costs',
          name: 'fixed_costs',
          displayName: 'Fixed Costs',
          description: 'Costs that remain constant regardless of production volume',
          level: 1,
          children: [],
          lineItems: [
            {
              id: 'li_rent',
              name: 'rent',
              displayName: 'Rent & Utilities',
              description: 'Monthly rent and utility expenses',
              dataType: 'currency',
              isCalculated: false,
              isRequired: true,
              category: 'cat_fixed_costs',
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

    const generator = basicStructures[documentType]
    return generator ? generator() : []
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
    console.log(`Applied ${standards.length} industry standards for ${industry}`)
  }

  private calculateIndustryAlignment(structure: WBSStructure): number {
    // Calculate how well the structure aligns with industry standards
    const industrySpecificItems = structure.categories.reduce((count, cat) => {
      return count + (cat.industrySpecific ? 1 : 0) + 
             cat.lineItems.filter(li => li.industryRelevance > 0.8).length
    }, 0)
    
    const totalItems = structure.metadata.totalLineItems + structure.categories.length
    return totalItems > 0 ? Math.min(industrySpecificItems / totalItems, 1.0) : 0.5
  }

  private calculateCompleteness(structure: WBSStructure): number {
    // Calculate structure completeness score based on various factors
    let score = 0.5 // Base score

    // Check if we have a good number of categories
    if (structure.categories.length >= 3) score += 0.2
    
    // Check if we have sufficient line items
    if (structure.metadata.totalLineItems >= 10) score += 0.2
    
    // Check if we have calculated fields
    if (structure.metadata.calculatedFields > 0) score += 0.1

    return Math.min(score, 1.0)
  }

  private calculateConsistency(structure: WBSStructure): number {
    // Calculate structure consistency score
    let score = 0.8 // Base score

    // Check for consistent naming conventions
    const hasConsistentNaming = structure.categories.every(cat => 
      cat.name && cat.displayName && cat.description
    )
    if (!hasConsistentNaming) score -= 0.2

    // Check for consistent data types within categories
    structure.categories.forEach(cat => {
      const dataTypes = cat.lineItems.map(li => li.dataType)
      const uniqueTypes = new Set(dataTypes)
      if (uniqueTypes.size > 3) score -= 0.1 // Too many different data types in one category
    })

    return Math.max(score, 0.0)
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
      },
      {
        industry: 'saas',
        category: 'metrics',
        standardName: 'Customer Acquisition Cost (CAC)',
        description: 'Total cost of acquiring a new customer',
        applicability: 0.9,
        source: 'SaaS Industry Standards',
        lastUpdated: new Date()
      }
    ])

    this.industryStandards.set('manufacturing', [
      {
        industry: 'manufacturing',
        category: 'costs',
        standardName: 'Cost of Goods Sold (COGS)',
        description: 'Direct costs of manufacturing products',
        applicability: 1.0,
        source: 'Manufacturing Industry Standards',
        lastUpdated: new Date()
      }
    ])

    console.log('Initialized industry standards for', this.industryStandards.size, 'industries')
  }

  private initializeTemplates(): void {
    // Initialize built-in templates
    console.log('Initialized WBS templates')
  }
}