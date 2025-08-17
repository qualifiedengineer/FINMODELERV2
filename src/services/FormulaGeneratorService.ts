import { OllamaService } from './OllamaService'
import {
  FormulaGenerationRequest,
  FormulaGenerationResult,
  FormulaSet,
  GeneratedFormula,
  FormulaDependency,
  FormulaValidationResult,
  FormulaValidationReport,
  CircularReference,
  FormulaStandard,
  FormulaLibrary,
  StandardFormula,
  FormulaEngine,
  FormulaExplanation,
  Industry,
  ComplexityLevel,
  FormulaType,
  DataType
} from '../types/formula'
import { WBSStructure, WBSLineItem } from '../types/wbs'

/**
 * AI-Powered Formula Generation Engine
 * Generates, validates, and optimizes financial formulas based on WBS structures
 */
export class FormulaGeneratorService implements FormulaEngine {
  private ollamaService: OllamaService
  private formulaLibrary: Map<string, FormulaLibrary>
  private industryStandards: Map<Industry, FormulaStandard[]>
  private standardFormulas: Map<string, StandardFormula>

  constructor(ollamaService: OllamaService) {
    this.ollamaService = ollamaService
    this.formulaLibrary = new Map()
    this.industryStandards = new Map()
    this.standardFormulas = new Map()
    this.initializeFormulaLibrary()
    this.initializeIndustryStandards()
  }

  /**
   * Generate formulas for a WBS structure
   */
  async generateFormulas(request: FormulaGenerationRequest): Promise<FormulaGenerationResult> {
    const startTime = Date.now()
    
    try {
      console.log('Generating formulas for WBS structure:', request.wbsStructure.title)

      // Try backend API first for enhanced generation
      try {
        const backendResult = await this.generateViaBackend(request)
        if (backendResult && backendResult.confidence > 0.7) {
          return backendResult
        }
      } catch (backendError) {
        console.warn('Backend formula generation failed, falling back to local:', backendError)
      }

      // Generate using local AI
      const formulaSet = await this.generateWithAI(request)
      
      // Apply industry standards
      if (request.preferences.includeIndustryStandards) {
        this.applyIndustryStandards(formulaSet, request.industry)
      }

      // Calculate dependencies
      const dependencies = this.calculateDependencies(formulaSet)
      formulaSet.dependencies = dependencies

      // Detect circular references
      const circularReferences = this.detectCircularReferences(formulaSet)
      
      // Validate the formula set
      const validationReport = await this.validateFormulaSet(formulaSet)

      // Optimize if needed
      if (!request.preferences.prioritizeSimplicity) {
        const optimizedSet = await this.optimizeFormulas(formulaSet)
        if (optimizedSet.metadata.validationScore > formulaSet.metadata.validationScore) {
          formulaSet.formulas = optimizedSet.formulas
        }
      }

      const processingTime = Date.now() - startTime
      const confidence = this.calculateConfidence(formulaSet, request)

      return {
        formulaSet,
        confidence,
        processingTime,
        warnings: validationReport.warnings.map(w => w.message),
        suggestions: validationReport.suggestions.map(s => s.description),
        industryStandards: this.getRelevantIndustryStandards(request.industry),
        alternatives: [],
        validationReport
      }

    } catch (error) {
      console.error('Formula generation failed:', error)
      
      // Return fallback formula set
      const fallbackSet = this.generateFallbackFormulas(request)
      return {
        formulaSet: fallbackSet,
        confidence: 0.5,
        processingTime: Date.now() - startTime,
        warnings: ['AI generation failed, using fallback formulas'],
        suggestions: ['Consider using more specific line item names or industry context'],
        industryStandards: [],
        alternatives: [],
        validationReport: {
          isValid: true,
          overallScore: 0.5,
          errors: [],
          warnings: [],
          suggestions: [],
          circularReferences: [],
          dependencyAnalysis: {
            totalDependencies: 0,
            directDependencies: 0,
            indirectDependencies: 0,
            missingDependencies: [],
            unusedFormulas: [],
            dependencyDepth: 0,
            complexityScore: 0.5
          },
          performanceAnalysis: {
            calculationTime: 0,
            memoryUsage: 0,
            complexityScore: 0.5,
            optimizationOpportunities: []
          },
          industryAlignment: {
            score: 0.5,
            standardsUsed: [],
            missingStandards: [],
            customizations: [],
            recommendations: []
          }
        }
      }
    }
  }

  /**
   * Generate formulas using AI
   */
  private async generateWithAI(request: FormulaGenerationRequest): Promise<FormulaSet> {
    const prompt = this.buildFormulaGenerationPrompt(request)
    const response = await this.ollamaService.generateResponse(prompt)
    
    return this.parseAIFormulaResponse(response, request)
  }

  /**
   * Build AI prompt for formula generation
   */
  private buildFormulaGenerationPrompt(request: FormulaGenerationRequest): string {
    const { wbsStructure, industry, complexity, context } = request
    const industryStandards = this.getRelevantIndustryStandards(industry)
    const standardFormulas = this.getStandardFormulasForIndustry(industry)

    const lineItems = this.extractLineItemsFromWBS(wbsStructure)
    const calculatedItems = lineItems.filter(item => item.isCalculated)
    const inputItems = lineItems.filter(item => !item.isCalculated)

    return `
You are a financial modeling expert specializing in creating accurate formulas for financial analysis.

Generate formulas for the following financial analysis structure:

Document Type: ${context.documentType}
Industry: ${industry}
Complexity: ${complexity}
Business Type: ${context.businessType}
Timeframe: ${context.timeframe}

Line Items Requiring Formulas:
${calculatedItems.map(item => `- ${item.name} (${item.displayName}): ${item.description}`).join('\n')}

Available Input Items:
${inputItems.map(item => `- ${item.name} (${item.displayName}): ${item.description} [${item.dataType}]`).join('\n')}

Industry Standards to Consider:
${industryStandards.map(std => `${std.name}: ${std.description}`).join('\n')}

Standard Formulas Available:
${standardFormulas.slice(0, 10).map(formula => `${formula.name}: ${formula.formula}`).join('\n')}

Requirements:
- Create mathematically correct formulas
- Use proper financial calculation methods
- Ensure formulas reference existing line items
- Include industry-specific calculations where appropriate
- Avoid circular references
- Use standard financial terminology

Please respond with a JSON object containing:
{
  "formulas": [
    {
      "lineItemId": "line_item_id",
      "name": "formula_name",
      "displayName": "Display Name",
      "expression": "mathematical_expression",
      "description": "Clear description of what this formula calculates",
      "dependencies": ["dependent_line_item_ids"],
      "formulaType": "sum|calculation|ratio|percentage|lookup",
      "dataType": "currency|percentage|number",
      "confidence": 0.9,
      "source": "standard|industry|inferred",
      "alternatives": ["alternative_expressions"]
    }
  ],
  "calculationOrder": ["ordered_line_item_ids"],
  "industrySpecific": [
    {
      "lineItemId": "line_item_id",
      "industryRule": "description_of_industry_specific_rule",
      "standardReference": "reference_to_industry_standard"
    }
  ]
}

Focus on:
1. Creating accurate financial relationships
2. Using industry-appropriate calculation methods
3. Ensuring proper dependency ordering
4. Including validation logic where needed
5. Providing clear explanations for each formula

Respond only with valid JSON.
    `.trim()
  }

  /**
   * Parse AI response into formula set
   */
  private parseAIFormulaResponse(response: string, request: FormulaGenerationRequest): FormulaSet {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        throw new Error('No JSON found in AI response')
      }

      const parsed = JSON.parse(jsonMatch[0])
      
      const formulas: GeneratedFormula[] = (parsed.formulas || []).map((formula: any, index: number) => ({
        id: `formula_${Date.now()}_${index}`,
        lineItemId: formula.lineItemId || `line_${index}`,
        name: formula.name || `formula_${index}`,
        displayName: formula.displayName || formula.name || `Formula ${index + 1}`,
        expression: formula.expression || '',
        description: formula.description || 'AI-generated formula',
        dependencies: formula.dependencies || [],
        formulaType: formula.formulaType || 'calculation',
        dataType: formula.dataType || 'currency',
        confidence: formula.confidence || 0.8,
        source: formula.source || 'inferred',
        alternatives: formula.alternatives || [],
        validation: {
          isValid: true,
          errors: [],
          warnings: [],
          suggestions: [],
          circularReferences: [],
          missingDependencies: []
        },
        metadata: {
          createdAt: new Date(),
          updatedAt: new Date(),
          createdBy: 'ai',
          industry: request.industry,
          complexity: request.complexity,
          version: 1,
          tags: [],
          category: 'generated',
          industryRelevance: 0.8,
          usageCount: 0,
          successRate: 0.8,
          customizations: []
        }
      }))

      const formulaSet: FormulaSet = {
        id: `formulaset_${Date.now()}`,
        name: `${request.context.documentType} Formulas`,
        description: 'AI-generated formula set for financial analysis',
        formulas,
        dependencies: [],
        calculationOrder: parsed.calculationOrder || formulas.map(f => f.lineItemId),
        validationRules: [],
        metadata: {
          industry: request.industry,
          documentType: request.context.documentType,
          complexity: request.complexity,
          totalFormulas: formulas.length,
          calculatedFields: formulas.length,
          dependencyCount: 0,
          circularReferences: 0,
          validationScore: 0.8,
          completenessScore: 0.8,
          consistencyScore: 0.8,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      }

      return formulaSet

    } catch (error) {
      console.error('Failed to parse AI formula response:', error)
      return this.generateFallbackFormulas(request)
    }
  }

  /**
   * Validate a single formula
   */
  async validateFormula(formula: GeneratedFormula): Promise<FormulaValidationResult> {
    const errors = []
    const warnings = []
    const suggestions = []

    // Basic syntax validation
    if (!formula.expression || formula.expression.trim() === '') {
      errors.push({
        id: `error_empty_${formula.id}`,
        type: 'syntax',
        message: 'Formula expression cannot be empty',
        severity: 'critical',
        suggestedFix: 'Provide a valid mathematical expression'
      })
    }

    // Dependency validation
    if (formula.dependencies.length === 0 && formula.formulaType !== 'lookup') {
      warnings.push({
        id: `warn_no_deps_${formula.id}`,
        type: 'best_practice',
        message: 'Formula has no dependencies - consider if this is correct',
        impact: 'medium',
        recommendation: 'Verify that this formula should be independent'
      })
    }

    // Expression syntax validation
    const syntaxValidation = this.validateExpressionSyntax(formula.expression)
    if (!syntaxValidation.isValid) {
      errors.push(...syntaxValidation.errors.map(error => ({
        id: `syntax_${formula.id}_${Date.now()}`,
        type: 'syntax' as const,
        message: error,
        severity: 'error' as const,
        suggestedFix: 'Fix the syntax error in the expression'
      })))
    }

    const score = errors.length === 0 ? (warnings.length === 0 ? 1.0 : 0.8) : 0.4

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      suggestions,
      score
    }
  }

  /**
   * Validate a formula set
   */
  async validateFormulaSet(formulaSet: FormulaSet): Promise<FormulaValidationReport> {
    const allErrors = []
    const allWarnings = []
    const allSuggestions = []

    // Validate individual formulas
    for (const formula of formulaSet.formulas) {
      const validation = await this.validateFormula(formula)
      allErrors.push(...validation.errors)
      allWarnings.push(...validation.warnings)
      allSuggestions.push(...validation.suggestions)
    }

    // Detect circular references
    const circularReferences = this.detectCircularReferences(formulaSet)

    // Dependency analysis
    const dependencyAnalysis = this.analyzeDependencies(formulaSet)

    // Performance analysis
    const performanceAnalysis = {
      calculationTime: 0,
      memoryUsage: 0,
      complexityScore: this.calculateComplexityScore(formulaSet),
      optimizationOpportunities: []
    }

    // Industry alignment
    const industryAlignment = this.analyzeIndustryAlignment(formulaSet)

    const overallScore = this.calculateOverallScore(
      allErrors.length,
      allWarnings.length,
      circularReferences.length,
      dependencyAnalysis.complexityScore,
      industryAlignment.score
    )

    return {
      isValid: allErrors.length === 0 && circularReferences.length === 0,
      overallScore,
      errors: allErrors,
      warnings: allWarnings,
      suggestions: allSuggestions,
      circularReferences,
      dependencyAnalysis,
      performanceAnalysis,
      industryAlignment
    }
  }

  /**
   * Optimize formulas
   */
  async optimizeFormulas(formulaSet: FormulaSet): Promise<FormulaSet> {
    const optimizedFormulas = [...formulaSet.formulas]

    // Simplify expressions
    for (const formula of optimizedFormulas) {
      const optimizedExpression = this.optimizeExpression(formula.expression)
      if (optimizedExpression !== formula.expression) {
        formula.expression = optimizedExpression
        formula.metadata.customizations.push({
          id: `opt_${Date.now()}`,
          type: 'expression',
          description: 'Expression optimized for performance',
          originalValue: formula.expression,
          customValue: optimizedExpression,
          appliedAt: new Date(),
          appliedBy: 'system',
          reason: 'Performance optimization'
        })
      }
    }

    // Optimize calculation order
    const optimizedOrder = this.optimizeCalculationOrder(formulaSet)

    return {
      ...formulaSet,
      formulas: optimizedFormulas,
      calculationOrder: optimizedOrder,
      metadata: {
        ...formulaSet.metadata,
        updatedAt: new Date(),
        validationScore: Math.min(formulaSet.metadata.validationScore + 0.1, 1.0)
      }
    }
  }

  /**
   * Detect circular references
   */
  detectCircularReferences(formulaSet: FormulaSet): CircularReference[] {
    const circularRefs: CircularReference[] = []
    const visited = new Set<string>()
    const recursionStack = new Set<string>()

    const detectCycle = (formulaId: string, path: string[]): boolean => {
      if (recursionStack.has(formulaId)) {
        // Found a cycle
        const cycleStart = path.indexOf(formulaId)
        const cyclePath = path.slice(cycleStart).concat([formulaId])
        
        circularRefs.push({
          id: `circular_${Date.now()}_${circularRefs.length}`,
          path: cyclePath,
          description: `Circular reference detected: ${cyclePath.join(' → ')}`,
          severity: 'critical',
          suggestedResolution: 'Remove or modify one of the dependencies to break the cycle'
        })
        return true
      }

      if (visited.has(formulaId)) {
        return false
      }

      visited.add(formulaId)
      recursionStack.add(formulaId)

      const formula = formulaSet.formulas.find(f => f.lineItemId === formulaId)
      if (formula) {
        for (const dependency of formula.dependencies) {
          if (detectCycle(dependency, [...path, formulaId])) {
            return true
          }
        }
      }

      recursionStack.delete(formulaId)
      return false
    }

    for (const formula of formulaSet.formulas) {
      if (!visited.has(formula.lineItemId)) {
        detectCycle(formula.lineItemId, [])
      }
    }

    return circularRefs
  }

  /**
   * Calculate dependencies
   */
  calculateDependencies(formulaSet: FormulaSet): FormulaDependency[] {
    const dependencies: FormulaDependency[] = []

    for (const formula of formulaSet.formulas) {
      for (const depId of formula.dependencies) {
        dependencies.push({
          sourceId: depId,
          targetId: formula.lineItemId,
          type: 'direct',
          strength: 1.0,
          description: `${formula.displayName} depends on ${depId}`,
          isRequired: true,
          validationRules: []
        })
      }
    }

    return dependencies
  }

  /**
   * Explain a formula
   */
  async explainFormula(formula: GeneratedFormula): Promise<FormulaExplanation> {
    const prompt = this.buildFormulaExplanationPrompt(formula)
    const response = await this.ollamaService.generateResponse(prompt)
    
    return this.parseFormulaExplanation(response, formula)
  }

  // Helper methods
  private extractLineItemsFromWBS(wbsStructure: WBSStructure): WBSLineItem[] {
    const items: WBSLineItem[] = []
    
    const extractFromCategories = (categories: any[]) => {
      for (const category of categories) {
        items.push(...(category.lineItems || []))
        if (category.children) {
          extractFromCategories(category.children)
        }
      }
    }
    
    extractFromCategories(wbsStructure.categories)
    return items
  }

  private validateExpressionSyntax(expression: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = []
    
    // Basic syntax checks
    if (!expression.trim()) {
      errors.push('Expression cannot be empty')
      return { isValid: false, errors }
    }

    // Check for balanced parentheses
    let parenCount = 0
    for (const char of expression) {
      if (char === '(') parenCount++
      if (char === ')') parenCount--
      if (parenCount < 0) {
        errors.push('Mismatched parentheses')
        break
      }
    }
    if (parenCount !== 0) {
      errors.push('Unbalanced parentheses')
    }

    // Check for consecutive operators
    if (/[+\-*/]{2,}/.test(expression)) {
      errors.push('Consecutive operators found')
    }

    // Check for empty parentheses
    if (/\(\s*\)/.test(expression)) {
      errors.push('Empty parentheses found')
    }

    return { isValid: errors.length === 0, errors }
  }

  private optimizeExpression(expression: string): string {
    // Simple optimizations
    let optimized = expression
    
    // Remove unnecessary parentheses around single terms
    optimized = optimized.replace(/\(([^()]+)\)/g, '$1')
    
    // Simplify double negatives
    optimized = optimized.replace(/--/g, '+')
    
    // Remove spaces around operators for consistency
    optimized = optimized.replace(/\s*([+\-*/])\s*/g, '$1')
    
    return optimized
  }

  private optimizeCalculationOrder(formulaSet: FormulaSet): string[] {
    // Topological sort to optimize calculation order
    const graph = new Map<string, string[]>()
    const inDegree = new Map<string, number>()
    
    // Build dependency graph
    for (const formula of formulaSet.formulas) {
      graph.set(formula.lineItemId, formula.dependencies)
      inDegree.set(formula.lineItemId, 0)
    }
    
    // Calculate in-degrees
    for (const formula of formulaSet.formulas) {
      for (const dep of formula.dependencies) {
        inDegree.set(dep, (inDegree.get(dep) || 0) + 1)
      }
    }
    
    // Topological sort
    const queue: string[] = []
    const result: string[] = []
    
    for (const [id, degree] of inDegree.entries()) {
      if (degree === 0) {
        queue.push(id)
      }
    }
    
    while (queue.length > 0) {
      const current = queue.shift()!
      result.push(current)
      
      const dependencies = graph.get(current) || []
      for (const dep of dependencies) {
        const newDegree = (inDegree.get(dep) || 0) - 1
        inDegree.set(dep, newDegree)
        if (newDegree === 0) {
          queue.push(dep)
        }
      }
    }
    
    return result
  }

  private calculateComplexityScore(formulaSet: FormulaSet): number {
    let totalComplexity = 0
    
    for (const formula of formulaSet.formulas) {
      let complexity = 0
      
      // Count operators
      const operators = (formula.expression.match(/[+\-*/]/g) || []).length
      complexity += operators * 0.1
      
      // Count parentheses groups
      const parenGroups = (formula.expression.match(/\([^()]*\)/g) || []).length
      complexity += parenGroups * 0.2
      
      // Count dependencies
      complexity += formula.dependencies.length * 0.15
      
      totalComplexity += complexity
    }
    
    return Math.min(totalComplexity / formulaSet.formulas.length, 1.0)
  }

  private analyzeDependencies(formulaSet: FormulaSet) {
    const dependencies = formulaSet.dependencies
    const directDeps = dependencies.filter(d => d.type === 'direct').length
    const indirectDeps = dependencies.filter(d => d.type === 'indirect').length
    
    return {
      totalDependencies: dependencies.length,
      directDependencies: directDeps,
      indirectDependencies: indirectDeps,
      missingDependencies: [],
      unusedFormulas: [],
      dependencyDepth: this.calculateDependencyDepth(formulaSet),
      complexityScore: this.calculateComplexityScore(formulaSet)
    }
  }

  private calculateDependencyDepth(formulaSet: FormulaSet): number {
    // Calculate maximum dependency depth
    let maxDepth = 0
    
    const calculateDepth = (formulaId: string, visited: Set<string>): number => {
      if (visited.has(formulaId)) return 0
      visited.add(formulaId)
      
      const formula = formulaSet.formulas.find(f => f.lineItemId === formulaId)
      if (!formula || formula.dependencies.length === 0) return 1
      
      let maxChildDepth = 0
      for (const dep of formula.dependencies) {
        const childDepth = calculateDepth(dep, new Set(visited))
        maxChildDepth = Math.max(maxChildDepth, childDepth)
      }
      
      return maxChildDepth + 1
    }
    
    for (const formula of formulaSet.formulas) {
      const depth = calculateDepth(formula.lineItemId, new Set())
      maxDepth = Math.max(maxDepth, depth)
    }
    
    return maxDepth
  }

  private analyzeIndustryAlignment(formulaSet: FormulaSet) {
    // Analyze how well formulas align with industry standards
    const industryFormulas = formulaSet.formulas.filter(f => f.source === 'industry')
    const standardFormulas = formulaSet.formulas.filter(f => f.source === 'standard')
    
    const score = (industryFormulas.length + standardFormulas.length) / formulaSet.formulas.length
    
    return {
      score,
      standardsUsed: standardFormulas.map(f => f.name),
      missingStandards: [],
      customizations: formulaSet.formulas.filter(f => f.source === 'custom').map(f => f.name),
      recommendations: []
    }
  }

  private calculateOverallScore(
    errorCount: number,
    warningCount: number,
    circularRefCount: number,
    complexityScore: number,
    industryScore: number
  ): number {
    let score = 1.0
    
    // Penalize errors heavily
    score -= errorCount * 0.2
    
    // Penalize warnings moderately
    score -= warningCount * 0.05
    
    // Penalize circular references heavily
    score -= circularRefCount * 0.3
    
    // Factor in complexity (lower is better)
    score -= complexityScore * 0.1
    
    // Reward industry alignment
    score += industryScore * 0.1
    
    return Math.max(0, Math.min(1, score))
  }

  private calculateConfidence(formulaSet: FormulaSet, request: FormulaGenerationRequest): number {
    let confidence = 0.7 // Base confidence
    
    // Adjust based on formula count
    if (formulaSet.formulas.length > 5) confidence += 0.1
    
    // Adjust based on industry standards usage
    const industryFormulas = formulaSet.formulas.filter(f => f.source === 'industry')
    confidence += (industryFormulas.length / formulaSet.formulas.length) * 0.2
    
    return Math.min(confidence, 1.0)
  }

  private buildFormulaExplanationPrompt(formula: GeneratedFormula): string {
    return `
Explain the following financial formula in clear, understandable terms:

Formula: ${formula.displayName}
Expression: ${formula.expression}
Description: ${formula.description}
Type: ${formula.formulaType}
Data Type: ${formula.dataType}
Dependencies: ${formula.dependencies.join(', ')}

Please provide:
1. A clear explanation of what this formula calculates
2. Step-by-step breakdown of the calculation
3. Why this formula is important in financial analysis
4. Common use cases and examples
5. Best practices for using this formula
6. Common mistakes to avoid

Format your response as JSON with the following structure:
{
  "explanation": "Clear explanation of the formula",
  "stepByStep": [
    {
      "step": 1,
      "description": "Step description",
      "calculation": "Calculation performed",
      "reasoning": "Why this step is needed"
    }
  ],
  "importance": "Why this formula matters",
  "useCases": ["Use case 1", "Use case 2"],
  "bestPractices": ["Practice 1", "Practice 2"],
  "commonMistakes": ["Mistake 1", "Mistake 2"]
}
    `.trim()
  }

  private parseFormulaExplanation(response: string, formula: GeneratedFormula): FormulaExplanation {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/)
      if (!jsonMatch) {
        throw new Error('No JSON found in explanation response')
      }

      const parsed = JSON.parse(jsonMatch[0])
      
      return {
        formula,
        explanation: parsed.explanation || 'No explanation available',
        stepByStep: parsed.stepByStep || [],
        examples: [],
        industryContext: `This formula is commonly used in ${formula.metadata.industry} industry analysis`,
        bestPractices: parsed.bestPractices || [],
        commonMistakes: parsed.commonMistakes || []
      }
    } catch (error) {
      console.error('Failed to parse formula explanation:', error)
      return {
        formula,
        explanation: `This formula calculates ${formula.description}`,
        stepByStep: [],
        examples: [],
        industryContext: '',
        bestPractices: [],
        commonMistakes: []
      }
    }
  }

  private async generateViaBackend(request: FormulaGenerationRequest): Promise<FormulaGenerationResult | null> {
    try {
      if (typeof window === 'undefined' || process.env.NODE_ENV === 'test') {
        return null
      }

      const response = await fetch('/api/formulas/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request)
      })

      if (!response.ok) {
        throw new Error(`Backend formula generation failed: ${response.status}`)
      }

      const data = await response.json()
      return data.success ? data.result : null

    } catch (error) {
      console.error('Backend formula generation error:', error)
      return null
    }
  }

  private generateFallbackFormulas(request: FormulaGenerationRequest): FormulaSet {
    const lineItems = this.extractLineItemsFromWBS(request.wbsStructure)
    const calculatedItems = lineItems.filter(item => item.isCalculated)
    
    const fallbackFormulas: GeneratedFormula[] = calculatedItems.map((item, index) => ({
      id: `fallback_${Date.now()}_${index}`,
      lineItemId: item.id,
      name: item.name,
      displayName: item.displayName,
      expression: this.generateBasicFormula(item, lineItems),
      description: `Basic formula for ${item.displayName}`,
      dependencies: this.inferDependencies(item, lineItems),
      formulaType: 'calculation',
      dataType: item.dataType,
      confidence: 0.5,
      source: 'inferred',
      alternatives: [],
      validation: {
        isValid: true,
        errors: [],
        warnings: [],
        suggestions: [],
        circularReferences: [],
        missingDependencies: []
      },
      metadata: {
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: 'system',
        industry: request.industry,
        complexity: 'basic',
        version: 1,
        tags: ['fallback'],
        category: 'basic',
        industryRelevance: 0.5,
        usageCount: 0,
        successRate: 0.5,
        customizations: []
      }
    }))

    return {
      id: `fallback_set_${Date.now()}`,
      name: 'Fallback Formula Set',
      description: 'Basic formulas generated as fallback',
      formulas: fallbackFormulas,
      dependencies: [],
      calculationOrder: fallbackFormulas.map(f => f.lineItemId),
      validationRules: [],
      metadata: {
        industry: request.industry,
        documentType: request.context.documentType,
        complexity: 'basic',
        totalFormulas: fallbackFormulas.length,
        calculatedFields: fallbackFormulas.length,
        dependencyCount: 0,
        circularReferences: 0,
        validationScore: 0.5,
        completenessScore: 0.5,
        consistencyScore: 0.5,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    }
  }

  private generateBasicFormula(item: WBSLineItem, allItems: WBSLineItem[]): string {
    // Generate a basic formula based on item name and type
    const itemName = item.name.toLowerCase()
    
    if (itemName.includes('total') || itemName.includes('sum')) {
      // Find related items to sum
      const relatedItems = allItems.filter(i => 
        !i.isCalculated && 
        i.category === item.category &&
        i.id !== item.id
      )
      if (relatedItems.length > 0) {
        return relatedItems.map(i => i.name).join(' + ')
      }
    }
    
    if (itemName.includes('profit') || itemName.includes('margin')) {
      return 'revenue - costs'
    }
    
    if (itemName.includes('ratio') || itemName.includes('percentage')) {
      return 'numerator / denominator * 100'
    }
    
    return '0' // Default fallback
  }

  private inferDependencies(item: WBSLineItem, allItems: WBSLineItem[]): string[] {
    // Infer dependencies based on item relationships
    const dependencies: string[] = []
    
    // Look for items in the same category
    const relatedItems = allItems.filter(i => 
      !i.isCalculated && 
      i.category === item.category &&
      i.id !== item.id
    )
    
    dependencies.push(...relatedItems.slice(0, 3).map(i => i.id))
    
    return dependencies
  }

  private getRelevantIndustryStandards(industry: Industry): FormulaStandard[] {
    return this.industryStandards.get(industry) || []
  }

  private getStandardFormulasForIndustry(industry: Industry): StandardFormula[] {
    return Array.from(this.standardFormulas.values()).filter(
      formula => formula.industry === industry || formula.industry === 'general'
    )
  }

  private applyIndustryStandards(formulaSet: FormulaSet, industry: Industry): void {
    const standards = this.getRelevantIndustryStandards(industry)
    
    // Apply industry-specific modifications to formulas
    for (const formula of formulaSet.formulas) {
      const relevantStandard = standards.find(std => 
        formula.name.toLowerCase().includes(std.name.toLowerCase())
      )
      
      if (relevantStandard) {
        formula.source = 'industry'
        formula.metadata.industryRelevance = Math.min(formula.metadata.industryRelevance + 0.2, 1.0)
      }
    }
  }

  private initializeFormulaLibrary(): void {
    // Initialize with basic formula library
    const basicLibrary: FormulaLibrary = {
      id: 'basic_library',
      name: 'Basic Financial Formulas',
      description: 'Standard financial calculation formulas',
      industry: 'general',
      version: '1.0',
      formulas: [],
      rules: [],
      standards: [],
      lastUpdated: new Date()
    }
    
    this.formulaLibrary.set('basic', basicLibrary)
  }

  private initializeIndustryStandards(): void {
    // Initialize with basic industry standards
    const generalStandards: FormulaStandard[] = [
      {
        id: 'gross_profit',
        name: 'Gross Profit',
        description: 'Revenue minus Cost of Goods Sold',
        industry: 'general',
        category: 'profitability',
        formula: 'revenue - cogs',
        applicability: 1.0,
        source: 'GAAP',
        lastUpdated: new Date(),
        examples: []
      }
    ]
    
    this.industryStandards.set('general', generalStandards)
  }
}