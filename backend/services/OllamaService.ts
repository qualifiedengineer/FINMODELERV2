import { Ollama } from 'ollama'

export interface FormulaExplanation {
  plainEnglish: string
  stepByStep: string[]
  example: CalculationExample
  assumptions: string[]
  limitations: string[]
  confidence: number
  relatedConcepts: string[]
}

export interface CalculationExample {
  description: string
  inputs: Record<string, number>
  formula: string
  result: number
  steps: string[]
  explanation: string
}

export interface AnalysisResult {
  insights: AIInsight[]
  warnings: ValidationWarning[]
  recommendations: string[]
  ratios?: FinancialRatio[]
  trends?: TrendAnalysis[]
  anomalies?: AnomalyDetection[]
  summary: string
  confidence: number
}

export interface FinancialRatio {
  name: string
  value: number
  formula: string
  interpretation: string
  benchmark?: number
  industryAverage?: number
  category: string
  isGood: boolean | null
}

export interface LineItemSuggestion {
  name: string
  displayName: string
  category: string
  subcategory?: string
  description: string
  isRequired: boolean
  defaultFormula?: string
  dataType: 'currency' | 'percentage' | 'number'
  priority: number
}

export interface AIInsight {
  type: 'insight' | 'warning' | 'recommendation' | 'anomaly'
  title: string
  description: string
  confidence: number
  impact: 'low' | 'medium' | 'high'
  actionable: boolean
  relatedItems: string[]
}

export interface ValidationWarning {
  type: 'data_quality' | 'calculation_error' | 'missing_data' | 'inconsistency'
  severity: 'info' | 'warning' | 'error'
  message: string
  suggestedFix?: string
}

export interface TrendAnalysis {
  lineItem: string
  trend: 'increasing' | 'decreasing' | 'stable' | 'volatile'
  growthRate: number
  confidence: number
  seasonality?: string
}

export interface AnomalyDetection {
  lineItem: string
  period: string
  expectedValue: number
  actualValue: number
  deviation: number
  severity: 'low' | 'medium' | 'high'
  explanation: string
}

export interface ValidationResult {
  isValid: boolean
  errors: string[]
  warnings: string[]
  suggestions: string[]
}

export interface PerformanceMetrics {
  responseTime: number
  warmupTime: number
  lastChecked: Date
  averageResponseTime: number
  successRate: number
}

export class OllamaService {
  private ollama: Ollama
  private model: string
  private fallbackModel: string
  private maxRetries: number
  private timeout: number

  constructor(
    model: string = 'mistral:7b', 
    fallbackModel: string = 'mistral:7b',
    maxRetries: number = 3,
    timeout: number = 120000
  ) {
    this.ollama = new Ollama({ host: 'http://localhost:11434' })
    this.model = model
    this.fallbackModel = fallbackModel
    this.maxRetries = maxRetries
    this.timeout = timeout
  }

  async explainFormula(formula: string, context: any): Promise<FormulaExplanation> {
    const prompt = `
You are a financial expert with deep knowledge of accounting, finance, and business analysis. 
Explain this formula in comprehensive detail:

Formula: ${formula}
Context: ${JSON.stringify(context, null, 2)}

Provide a thorough analysis including:
1. Plain English explanation that a business professional would understand
2. Detailed step-by-step breakdown of the calculation process
3. A concrete numerical example with realistic business values
4. Key assumptions underlying the formula
5. Limitations, edge cases, and potential issues
6. Related financial concepts and ratios
7. Confidence level in the explanation (0-1)

Format your response as valid JSON:
{
  "plainEnglish": "Clear explanation in business terms...",
  "stepByStep": ["Step 1: ...", "Step 2: ...", "Step 3: ..."],
  "example": {
    "description": "Realistic business scenario...",
    "inputs": {"revenue": 1000000, "expenses": 600000},
    "formula": "${formula}",
    "result": 400000,
    "steps": ["First calculate...", "Then apply..."],
    "explanation": "This shows how..."
  },
  "assumptions": ["Assumption 1...", "Assumption 2..."],
  "limitations": ["Limitation 1...", "Limitation 2..."],
  "confidence": 0.95,
  "relatedConcepts": ["Gross Margin", "Operating Leverage", "Break-even Analysis"]
}
`

    return await this.executeWithFallback(prompt, this.getDefaultFormulaExplanation(formula))
  }

  async analyzeFinancials(data: any): Promise<AnalysisResult> {
    const prompt = `
You are a senior financial analyst with expertise in financial statement analysis, ratio analysis, and business performance evaluation.

Analyze this comprehensive financial data:
${JSON.stringify(data, null, 2)}

Provide a thorough financial analysis including:

1. KEY INSIGHTS: Identify the most important findings about financial performance, trends, and position
2. WARNINGS: Flag potential risks, red flags, or concerning patterns
3. RECOMMENDATIONS: Provide specific, actionable recommendations for improvement
4. FINANCIAL RATIOS: Calculate and interpret relevant financial ratios with benchmarks
5. TREND ANALYSIS: Identify trends in key metrics over time
6. ANOMALY DETECTION: Highlight unusual values or patterns that need attention
7. EXECUTIVE SUMMARY: Provide a concise overall assessment
8. CONFIDENCE LEVEL: Rate your confidence in the analysis (0-1)

Format as valid JSON:
{
  "insights": [
    {
      "type": "insight",
      "title": "Strong Revenue Growth",
      "description": "Revenue increased 25% year-over-year...",
      "confidence": 0.9,
      "impact": "high",
      "actionable": false,
      "relatedItems": ["revenue", "growth_rate"]
    }
  ],
  "warnings": [
    {
      "type": "data_quality",
      "severity": "warning",
      "message": "Cash flow declining despite profit growth",
      "suggestedFix": "Review working capital management"
    }
  ],
  "recommendations": ["Improve inventory turnover", "Reduce accounts receivable days"],
  "ratios": [
    {
      "name": "Current Ratio",
      "value": 1.5,
      "formula": "Current Assets / Current Liabilities",
      "interpretation": "Adequate liquidity but below industry average",
      "benchmark": 2.0,
      "industryAverage": 1.8,
      "category": "Liquidity",
      "isGood": false
    }
  ],
  "trends": [
    {
      "lineItem": "revenue",
      "trend": "increasing",
      "growthRate": 0.15,
      "confidence": 0.85,
      "seasonality": "Q4 typically strongest"
    }
  ],
  "anomalies": [
    {
      "lineItem": "marketing_expense",
      "period": "2023-Q3",
      "expectedValue": 50000,
      "actualValue": 85000,
      "deviation": 0.7,
      "severity": "medium",
      "explanation": "Marketing spend 70% above expected level"
    }
  ],
  "summary": "Overall financial health is strong with growing revenue and profitability...",
  "confidence": 0.88
}
`

    return await this.executeWithFallback(prompt, this.getDefaultAnalysisResult())
  }

  async suggestLineItems(statementType: string, industry?: string, companySize?: string): Promise<LineItemSuggestion[]> {
    const prompt = `
You are a financial expert with deep knowledge of accounting standards and industry practices.

Generate comprehensive line item suggestions for a ${statementType} financial statement.

Additional context:
- Industry: ${industry || 'General business'}
- Company size: ${companySize || 'Medium'}

Provide line items that are:
1. Appropriate for the statement type and industry
2. Properly categorized and subcategorized
3. Include both required and optional items
4. Have realistic default formulas where applicable
5. Prioritized by importance (1-10 scale)

Format as valid JSON array:
[
  {
    "name": "total_revenue",
    "displayName": "Total Revenue",
    "category": "Revenue",
    "subcategory": "Operating Revenue",
    "description": "Total sales revenue from all business operations",
    "isRequired": true,
    "defaultFormula": "product_sales + service_revenue + other_revenue",
    "dataType": "currency",
    "priority": 10
  },
  {
    "name": "cost_of_goods_sold",
    "displayName": "Cost of Goods Sold",
    "category": "Cost of Sales",
    "description": "Direct costs attributable to the production of goods sold",
    "isRequired": true,
    "defaultFormula": "materials + direct_labor + manufacturing_overhead",
    "dataType": "currency",
    "priority": 9
  }
]

Include 15-25 line items covering all major categories for ${statementType}.
`

    return await this.executeWithFallback(prompt, this.getDefaultLineItems(statementType))
  }

  async validateCalculation(calculation: any, context: any): Promise<ValidationResult> {
    const prompt = `
You are a financial expert and auditor. Validate this calculation for accuracy and reasonableness:

Calculation: ${JSON.stringify(calculation, null, 2)}
Context: ${JSON.stringify(context, null, 2)}

Analyze:
1. Mathematical accuracy of the formula
2. Reasonableness of the result given the inputs
3. Potential errors or inconsistencies
4. Suggestions for improvement
5. Data quality issues

Format as valid JSON:
{
  "isValid": true,
  "errors": ["Error 1", "Error 2"],
  "warnings": ["Warning 1", "Warning 2"],
  "suggestions": ["Suggestion 1", "Suggestion 2"]
}
`

    return await this.executeWithFallback(prompt, {
      isValid: true,
      errors: [],
      warnings: ['Unable to validate - AI service unavailable'],
      suggestions: []
    })
  }

  async detectAnomalies(data: any, historicalData?: any): Promise<AnomalyDetection[]> {
    const prompt = `
You are a financial analyst specializing in anomaly detection and data quality assessment.

Analyze this financial data for anomalies, outliers, and unusual patterns:

Current Data: ${JSON.stringify(data, null, 2)}
Historical Data: ${JSON.stringify(historicalData || {}, null, 2)}

Identify:
1. Values that are significantly different from expected ranges
2. Unusual patterns or trends
3. Data quality issues
4. Potential data entry errors
5. Seasonal or cyclical anomalies

Format as valid JSON array:
[
  {
    "lineItem": "marketing_expense",
    "period": "2023-Q3",
    "expectedValue": 50000,
    "actualValue": 85000,
    "deviation": 0.7,
    "severity": "medium",
    "explanation": "Marketing spend 70% above historical average, may indicate campaign launch or data error"
  }
]
`

    return await this.executeWithFallback(prompt, [])
  }

  async generateInsights(data: any, analysisType: string = 'comprehensive'): Promise<AIInsight[]> {
    const prompt = `
You are a senior financial consultant providing strategic insights to business leaders.

Generate actionable insights from this financial data:

Data: ${JSON.stringify(data, null, 2)}
Analysis Type: ${analysisType}

Provide insights that are:
1. Actionable and specific
2. Relevant to business decision-making
3. Supported by the data
4. Prioritized by impact
5. Include confidence levels

Format as valid JSON array:
[
  {
    "type": "insight",
    "title": "Revenue Growth Acceleration",
    "description": "Revenue growth has accelerated to 25% YoY, driven primarily by new customer acquisition",
    "confidence": 0.9,
    "impact": "high",
    "actionable": true,
    "relatedItems": ["revenue", "customer_acquisition_cost", "growth_rate"]
  }
]
`

    return await this.executeWithFallback(prompt, [])
  }

  async explainVariance(forecast: number, actual: number, context: any): Promise<string> {
    const variance = actual - forecast
    const variancePercent = forecast !== 0 ? (variance / forecast) * 100 : 0

    const prompt = `
You are a financial analyst explaining variance between forecast and actual results.

Forecast: ${forecast}
Actual: ${actual}
Variance: ${variance} (${variancePercent.toFixed(1)}%)
Context: ${JSON.stringify(context, null, 2)}

Provide a clear, concise explanation of:
1. What caused this variance
2. Whether it's concerning or positive
3. Potential actions to address it
4. Future implications

Respond with a single paragraph explanation suitable for management reporting.
`

    try {
      const response = await this.executeWithRetry(prompt)
      return response.response || `Variance of ${variance} (${variancePercent.toFixed(1)}%) between forecast and actual results.`
    } catch (error) {
      return `Variance of ${variance} (${variancePercent.toFixed(1)}%) between forecast and actual results. Unable to generate detailed explanation.`
    }
  }

  // Enhanced error handling and fallback methods
  private async executeWithFallback<T>(prompt: string, fallback: T): Promise<T> {
    try {
      const response = await this.executeWithRetry(prompt)
      const parsed = JSON.parse(response.response)
      return parsed
    } catch (error) {
      console.error('Ollama service error:', error)
      return fallback
    }
  }

  private async executeWithRetry(prompt: string): Promise<any> {
    let lastError: Error | null = null
    const startTime = Date.now()

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const modelToUse = attempt === this.maxRetries ? this.fallbackModel : this.model
        
        const response = await Promise.race([
          this.ollama.generate({
            model: modelToUse,
            prompt,
            stream: false,
            options: {
              temperature: 0.1, // Lower temperature for more consistent results
              top_p: 0.9,
              num_predict: 2048
            }
          }),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Request timeout')), this.timeout)
          )
        ])

        // Track successful performance
        const responseTime = Date.now() - startTime
        this.trackPerformance(responseTime, true)

        return response
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error')
        console.warn(`Ollama attempt ${attempt} failed:`, lastError.message)
        
        if (attempt < this.maxRetries) {
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt)) // Exponential backoff
        }
      }
    }

    // Track failed performance
    const responseTime = Date.now() - startTime
    this.trackPerformance(responseTime, false)

    throw lastError || new Error('All retry attempts failed')
  }

  private getDefaultFormulaExplanation(formula: string): FormulaExplanation {
    return {
      plainEnglish: `This formula calculates: ${formula}`,
      stepByStep: ['Parse the formula', 'Identify variables', 'Perform calculation'],
      example: {
        description: 'Example calculation',
        inputs: {},
        formula,
        result: 0,
        steps: ['Step 1: Identify inputs', 'Step 2: Apply formula'],
        explanation: 'AI explanation unavailable'
      },
      assumptions: ['Standard accounting principles apply'],
      limitations: ['AI service unavailable for detailed explanation'],
      confidence: 0.5,
      relatedConcepts: ['Financial Analysis']
    }
  }

  private getDefaultAnalysisResult(): AnalysisResult {
    return {
      insights: [{
        type: 'insight',
        title: 'Analysis Unavailable',
        description: 'AI service is currently unavailable for detailed analysis',
        confidence: 0.1,
        impact: 'low',
        actionable: false,
        relatedItems: []
      }],
      warnings: [{
        type: 'data_quality',
        severity: 'warning',
        message: 'Unable to perform AI-powered analysis',
        suggestedFix: 'Check AI service connection'
      }],
      recommendations: ['Ensure AI service is running and accessible'],
      summary: 'Analysis unavailable due to AI service issues',
      confidence: 0.1
    }
  }

  private getDefaultLineItems(statementType: string): LineItemSuggestion[] {
    const defaults: Record<string, LineItemSuggestion[]> = {
      'IncomeStatement': [
        { 
          name: 'total_revenue', 
          displayName: 'Total Revenue',
          category: 'Revenue', 
          description: 'Total sales revenue', 
          isRequired: true,
          dataType: 'currency',
          priority: 10
        },
        { 
          name: 'cost_of_goods_sold', 
          displayName: 'Cost of Goods Sold',
          category: 'Cost of Sales', 
          description: 'Direct costs', 
          isRequired: true,
          dataType: 'currency',
          priority: 9
        },
        { 
          name: 'gross_profit', 
          displayName: 'Gross Profit',
          category: 'Calculated', 
          description: 'Revenue - COGS', 
          isRequired: true, 
          defaultFormula: 'total_revenue - cost_of_goods_sold',
          dataType: 'currency',
          priority: 8
        }
      ],
      'BalanceSheet': [
        { 
          name: 'cash', 
          displayName: 'Cash & Cash Equivalents',
          category: 'Current Assets', 
          description: 'Cash and equivalents', 
          isRequired: true,
          dataType: 'currency',
          priority: 10
        },
        { 
          name: 'accounts_receivable', 
          displayName: 'Accounts Receivable',
          category: 'Current Assets', 
          description: 'Money owed by customers', 
          isRequired: true,
          dataType: 'currency',
          priority: 9
        }
      ]
    }

    return defaults[statementType] || []
  }

  async isAvailable(): Promise<boolean> {
    try {
      await this.ollama.list()
      return true
    } catch {
      return false
    }
  }

  async getAvailableModels(): Promise<string[]> {
    try {
      const models = await this.ollama.list()
      return models.models.map(model => model.name)
    } catch {
      return []
    }
  }

  async generateResponse(prompt: string, options?: any): Promise<string> {
    try {
      const response = await this.executeWithRetry(prompt)
      return response.response || 'No response generated'
    } catch (error) {
      console.error('Error generating response:', error)
      throw new Error('Failed to generate AI response')
    }
  }



  // Enhanced health monitoring with performance metrics
  async healthCheck(): Promise<{ 
    status: string; 
    model: string; 
    available: boolean;
    performance: PerformanceMetrics;
    lastError?: string;
  }> {
    try {
      const startTime = Date.now()
      const available = await this.isAvailable()
      const responseTime = Date.now() - startTime
      
      // Test model warming
      const warmupTime = await this.measureWarmupTime()
      
      return {
        status: available ? 'healthy' : 'unavailable',
        model: this.model,
        available,
        performance: {
          responseTime,
          warmupTime,
          lastChecked: new Date(),
          averageResponseTime: this.calculateAverageResponseTime(),
          successRate: this.calculateSuccessRate()
        }
      }
    } catch (error) {
      return {
        status: 'error',
        model: this.model,
        available: false,
        performance: {
          responseTime: -1,
          warmupTime: -1,
          lastChecked: new Date(),
          averageResponseTime: -1,
          successRate: 0
        },
        lastError: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  // Enhanced multi-turn conversation processing with context management
  async processConversation(
    userInput: string,
    conversationHistory: ChatMessage[],
    currentData?: any,
    config?: any
  ): Promise<ChatProcessorResponse> {
    try {
      // Build comprehensive conversation context
      const conversationContext = this.buildConversationContext(conversationHistory, currentData, config)
      
      // Classify user intent with enhanced NLU
      const intent = await this.classifyIntentWithNLU(userInput, conversationContext)
      
      // Generate contextual response using financial modeling templates
      const response = await this.generateContextualResponseWithTemplates(userInput, intent, conversationContext)
      
      // Execute actions with validation
      const actionResult = await this.executeActionWithValidation(intent, conversationContext, userInput)
      
      // Update conversation memory
      this.updateConversationMemory(userInput, response, intent, actionResult)
      
      return {
        message: response,
        actions: actionResult.actions || [],
        updatedData: actionResult.updatedData,
        intent: intent.type,
        confidence: intent.confidence,
        contextUpdate: actionResult.contextUpdate
      }
    } catch (error) {
      console.error('Error processing conversation:', error)
      return {
        message: 'I apologize, but I encountered an issue processing your request. Could you please rephrase your question?',
        actions: [],
        intent: 'error',
        confidence: 0.1
      }
    }
  }

  // Enhanced conversation context building with memory management
  private buildConversationContext(
    conversationHistory: ChatMessage[],
    currentData?: any,
    config?: any
  ): ConversationContext {
    const recentMessages = conversationHistory.slice(-10) // Keep last 10 messages for context
    const recentIntents = recentMessages
      .filter(msg => msg.intent)
      .map(msg => msg.intent)
      .slice(-5) // Last 5 intents
    
    const recentActions = recentMessages
      .flatMap(msg => msg.actions || [])
      .filter(action => action.executed)
      .slice(-3) // Last 3 executed actions
    
    const conversationTopics = this.extractConversationTopics(recentMessages)
    const modelMetrics = this.calculateModelMetrics(currentData)
    
    return {
      conversationHistory: recentMessages,
      currentModel: currentData,
      config: config,
      recentChanges: recentActions,
      userIntent: recentIntents[0] || 'unknown',
      conversationTopics,
      modelMetrics,
      sessionContext: {
        startTime: new Date(),
        messageCount: conversationHistory.length,
        lastActivity: new Date()
      }
    }
  }

  // Enhanced intent classification with natural language understanding
  private async classifyIntentWithNLU(
    userInput: string,
    context: ConversationContext
  ): Promise<UserIntent> {
    const input = userInput.toLowerCase()
    
    // Use AI for complex intent classification
    const aiClassification = await this.performAIIntentClassification(userInput, context)
    if (aiClassification.confidence > 0.8) {
      return aiClassification
    }
    
    // Enhanced rule-based classification with context awareness
    
    // Time scale operations with context
    if (this.matchesTimeScaleIntent(input, context)) {
      return {
        type: 'time_scale_change',
        parameters: this.extractTimeScaleParameters(input, context),
        confidence: 0.9,
        contextualFactors: ['previous_time_scale_discussion', 'current_model_structure']
      }
    }
    
    // Data analysis with conversation context
    if (this.matchesAnalysisIntent(input, context)) {
      return {
        type: 'data_analysis',
        parameters: this.extractAnalysisParameters(input, context),
        confidence: 0.85,
        contextualFactors: ['recent_data_changes', 'conversation_focus']
      }
    }
    
    // Data modification with enhanced pattern matching
    if (this.matchesModificationIntent(input, context)) {
      return {
        type: 'data_modification',
        parameters: this.extractModificationParameters(input, context),
        confidence: 0.8,
        contextualFactors: ['field_references', 'numerical_patterns']
      }
    }
    
    // Forecasting with scenario awareness
    if (this.matchesForecastIntent(input, context)) {
      return {
        type: 'forecast_request',
        parameters: this.extractForecastParameters(input, context),
        confidence: 0.85,
        contextualFactors: ['historical_data_availability', 'growth_patterns']
      }
    }
    
    // Follow-up questions based on conversation flow
    if (this.matchesFollowUpIntent(input, context)) {
      return {
        type: 'follow_up_question',
        parameters: { relatedTo: context.userIntent },
        confidence: 0.75,
        contextualFactors: ['conversation_continuity', 'topic_coherence']
      }
    }
    
    // Model validation and error checking
    if (this.matchesValidationIntent(input, context)) {
      return {
        type: 'model_validation',
        parameters: { validationType: 'comprehensive' },
        confidence: 0.8,
        contextualFactors: ['data_integrity_concerns', 'calculation_accuracy']
      }
    }
    
    // General question with enhanced context
    return {
      type: 'general_question',
      parameters: { 
        topic: this.extractQuestionTopic(input, context),
        complexity: this.assessQuestionComplexity(input, context)
      },
      confidence: 0.6,
      contextualFactors: ['conversation_history', 'model_context']
    }
  }

  private async generateContextualResponse(
    userInput: string,
    intent: UserIntent,
    context: ConversationContext
  ): Promise<string> {
    const prompt = `You are an expert financial modeling assistant with access to a user's financial model. You maintain conversation context and provide helpful, specific responses.

CONVERSATION CONTEXT:
- Recent conversation: ${context.conversationHistory.slice(-3).map(msg => `${msg.type}: ${msg.content}`).join('\n')}
- Current model type: ${context.config?.statementType || 'financial model'}
- Industry: ${context.config?.industry || 'general'}
- Company size: ${context.config?.companySize || 'medium'}
- Time scale: ${context.config?.timeScale || 'annual'}

USER INTENT: ${intent.type}
USER INPUT: "${userInput}"

CURRENT MODEL DATA:
${context.currentModel ? `- Line items: ${context.currentModel.rows?.length || 0}
- Time periods: ${context.currentModel.columns?.length || 0}
- Has calculated fields: ${context.currentModel.rows?.some((r: any) => r.isCalculated) || false}` : 'No model data available'}

Provide a helpful, conversational response that:
1. Acknowledges the user's request in context of our conversation
2. Provides specific, actionable information
3. References the current financial model when relevant
4. Maintains a professional but friendly tone
5. Offers follow-up suggestions when appropriate

Keep responses concise but informative (2-4 sentences typically).`

    try {
      const response = await this.executeWithRetry(prompt)
      return response.response || 'I understand your request. How can I help you with your financial model?'
    } catch (error) {
      return this.getContextualFallbackResponse(intent.type, userInput)
    }
  }

  private async executeAction(
    intent: UserIntent,
    context: ConversationContext,
    userInput: string
  ): Promise<ActionResult> {
    switch (intent.type) {
      case 'time_scale_change':
        return this.handleTimeScaleChange(intent.parameters, context)
      
      case 'data_modification':
        return this.handleDataModification(userInput, context)
      
      case 'forecast_request':
        return this.handleForecastRequest(userInput, context)
      
      default:
        return {
          success: true,
          actions: [],
          confirmationMessage: 'I understand your request.'
        }
    }
  }

  private handleTimeScaleChange(
    parameters: Record<string, any>,
    context: ConversationContext
  ): ActionResult {
    const newTimeScale = parameters.newTimeScale
    
    if (!newTimeScale) {
      return {
        success: false,
        actions: [],
        error: 'Time scale not specified',
        confirmationMessage: 'Please specify whether you want monthly, quarterly, or annual periods.'
      }
    }

    return {
      success: true,
      actions: [{
        type: 'time_scale_change',
        payload: { newTimeScale },
        executed: false
      }],
      confirmationMessage: `I'll switch your model to ${newTimeScale.toLowerCase()} periods.`
    }
  }

  private handleDataModification(
    userInput: string,
    context: ConversationContext
  ): ActionResult {
    // Extract modification details from user input
    const increaseMatch = userInput.match(/increase\s+(.+?)\s+by\s+(\d+(?:\.\d+)?)%?/i)
    const decreaseMatch = userInput.match(/decrease\s+(.+?)\s+by\s+(\d+(?:\.\d+)?)%?/i)
    
    if (increaseMatch || decreaseMatch) {
      const match = increaseMatch || decreaseMatch
      const field = match[1]
      const amount = parseFloat(match[2])
      const operation = increaseMatch ? 'increase' : 'decrease'
      
      return {
        success: true,
        actions: [{
          type: 'data_modification',
          payload: { field, amount, operation },
          executed: false
        }],
        confirmationMessage: `I'll ${operation} ${field} by ${amount}${userInput.includes('%') ? '%' : ''}.`
      }
    }

    return {
      success: true,
      actions: [],
      confirmationMessage: 'I understand you want to modify the data. Could you be more specific about what you\'d like to change?'
    }
  }

  private handleForecastRequest(
    userInput: string,
    context: ConversationContext
  ): ActionResult {
    // Extract forecast parameters
    const growthMatch = userInput.match(/(\d+(?:\.\d+)?)%?\s*growth/i)
    const growthRate = growthMatch ? parseFloat(growthMatch[1]) : 2 // Default 2%
    
    return {
      success: true,
      actions: [{
        type: 'forecast_generation',
        payload: { growthRate, method: 'compound' },
        executed: false
      }],
      confirmationMessage: `I'll generate forecasts using ${growthRate}% growth rate.`
    }
  }

  private getContextualFallbackResponse(intentType: string, userInput: string): string {
    switch (intentType) {
      case 'time_scale_change':
        return 'I can help you switch between monthly, quarterly, and annual time scales. Which would you prefer?'
      
      case 'data_analysis':
        return 'I can analyze your financial data and provide insights. What specific aspect would you like me to examine?'
      
      case 'data_modification':
        return 'I can help modify your financial model. Please specify what you\'d like to change and by how much.'
      
      case 'forecast_request':
        return 'I can generate forecasts for your financial model. What growth rate or projection method would you like me to use?'
      
      default:
        return 'I\'m here to help with your financial modeling. You can ask me to analyze data, change time scales, modify values, or generate forecasts.'
    }
  }

  // ===== NEW ENHANCED METHODS =====

  // Conversation memory management
  private conversationMemory: ConversationMemory = {
    topics: new Map(),
    entities: new Map(),
    preferences: new Map(),
    patterns: new Map()
  }

  // Performance tracking
  private performanceMetrics = {
    responseTimes: [] as number[],
    successCount: 0,
    errorCount: 0,
    lastWarmupTime: 0
  }

  // Financial modeling prompt templates
  private promptTemplates: Map<string, FinancialPromptTemplate> = new Map([
    ['time_scale_analysis', {
      name: 'Time Scale Analysis',
      template: `You are a financial modeling expert analyzing time scale operations for a {statementType} in the {industry} industry.

Current Context:
- Company Size: {companySize}
- Current Time Scale: {currentTimeScale}
- Requested Change: {requestedChange}
- Data Structure: {dataStructure}

Conversation History:
{conversationHistory}

User Request: "{userInput}"

Provide a detailed response that:
1. Acknowledges the conversation context
2. Explains the time scale conversion process
3. Highlights any data integrity considerations
4. Provides specific next steps

Response should be conversational and reference previous discussion points.`,
      variables: ['statementType', 'industry', 'companySize', 'currentTimeScale', 'requestedChange', 'dataStructure', 'conversationHistory', 'userInput'],
      context: ['financial_modeling', 'time_series_analysis'],
      examples: ['Switch to quarterly view', 'Change from monthly to annual periods']
    }],
    
    ['data_modification', {
      name: 'Data Modification',
      template: `You are a financial analyst helping modify a {statementType} for a {companySize} {industry} company.

Current Model State:
- Line Items: {lineItemCount}
- Calculated Fields: {calculatedFieldCount}
- Time Periods: {timePeriodsCount}
- Recent Changes: {recentChanges}

Conversation Context:
{conversationHistory}

User Request: "{userInput}"

Analyze the request and provide:
1. Confirmation of what will be modified
2. Impact on calculated fields and relationships
3. Validation of the proposed changes
4. Clear next steps for execution

Maintain conversation continuity and reference previous modifications if relevant.`,
      variables: ['statementType', 'companySize', 'industry', 'lineItemCount', 'calculatedFieldCount', 'timePeriodsCount', 'recentChanges', 'conversationHistory', 'userInput'],
      context: ['financial_modeling', 'data_validation'],
      examples: ['Increase revenue by 10%', 'Modify expense categories']
    }],
    
    ['forecast_analysis', {
      name: 'Forecast Analysis',
      template: `You are a financial forecasting expert working with a {statementType} for a {companySize} {industry} company.

Historical Data Context:
- Available Periods: {availablePeriods}
- Growth Patterns: {growthPatterns}
- Seasonal Factors: {seasonalFactors}
- Data Quality: {dataQuality}

Conversation Flow:
{conversationHistory}

User Request: "{userInput}"

Provide comprehensive forecasting guidance:
1. Assess data suitability for forecasting
2. Recommend appropriate forecasting methods
3. Identify key assumptions and limitations
4. Outline implementation steps

Reference any previous forecasting discussions and build on established context.`,
      variables: ['statementType', 'companySize', 'industry', 'availablePeriods', 'growthPatterns', 'seasonalFactors', 'dataQuality', 'conversationHistory', 'userInput'],
      context: ['financial_forecasting', 'trend_analysis'],
      examples: ['Project next 4 quarters', 'Generate 5-year projections']
    }]
  ])

  // Extract conversation topics from message history
  private extractConversationTopics(messages: ChatMessage[]): string[] {
    const topics = new Set<string>()
    
    messages.forEach(msg => {
      const content = msg.content.toLowerCase()
      
      // Financial topics
      if (content.includes('revenue') || content.includes('sales')) topics.add('revenue_analysis')
      if (content.includes('expense') || content.includes('cost')) topics.add('expense_management')
      if (content.includes('profit') || content.includes('margin')) topics.add('profitability')
      if (content.includes('cash') || content.includes('flow')) topics.add('cash_flow')
      if (content.includes('forecast') || content.includes('project')) topics.add('forecasting')
      if (content.includes('time') || content.includes('scale') || content.includes('period')) topics.add('time_scale')
      if (content.includes('ratio') || content.includes('metric')) topics.add('financial_ratios')
      if (content.includes('trend') || content.includes('pattern')) topics.add('trend_analysis')
    })
    
    return Array.from(topics)
  }

  // Calculate model metrics for context
  private calculateModelMetrics(currentData: any): ModelMetrics {
    if (!currentData || !currentData.rows) {
      return {
        lineItemCount: 0,
        calculatedFieldCount: 0,
        timePeriodsCount: 0,
        hasHistoricalData: false,
        dataCompleteness: 0
      }
    }
    
    const lineItemCount = currentData.rows.length
    const calculatedFieldCount = currentData.rows.filter((row: any) => row.isCalculated).length
    const timePeriodsCount = currentData.columns ? currentData.columns.length : 0
    
    // Check for historical data (non-zero values in first few periods)
    const hasHistoricalData = currentData.rows.some((row: any) => 
      row.values && row.values.slice(0, 2).some((val: number) => val > 0)
    )
    
    // Calculate data completeness
    let totalCells = 0
    let filledCells = 0
    
    currentData.rows.forEach((row: any) => {
      if (row.values && !row.isCalculated) {
        totalCells += row.values.length
        filledCells += row.values.filter((val: number) => val > 0).length
      }
    })
    
    const dataCompleteness = totalCells > 0 ? filledCells / totalCells : 0
    
    return {
      lineItemCount,
      calculatedFieldCount,
      timePeriodsCount,
      hasHistoricalData,
      dataCompleteness
    }
  }

  // AI-powered intent classification
  private async performAIIntentClassification(
    userInput: string,
    context: ConversationContext
  ): Promise<UserIntent> {
    try {
      const prompt = `You are an expert at understanding financial modeling requests. Classify this user input into one of these intent categories:

Intent Categories:
- time_scale_change: Requests to change time periods (monthly, quarterly, annual)
- data_analysis: Requests to analyze, explain, or interpret financial data
- data_modification: Requests to change, update, increase, or decrease values
- forecast_request: Requests to project, predict, or generate future values
- model_validation: Requests to check, validate, or verify calculations
- follow_up_question: Questions that build on previous conversation
- general_question: General inquiries about financial modeling

Context:
- Recent conversation topics: ${context.conversationTopics.join(', ')}
- Last user intent: ${context.userIntent}
- Model type: ${context.config?.statementType || 'unknown'}
- Recent changes: ${context.recentChanges.length} actions

User Input: "${userInput}"

Respond with JSON only:
{
  "type": "intent_category",
  "parameters": {"key": "value"},
  "confidence": 0.95,
  "reasoning": "Brief explanation"
}`

      const response = await this.executeWithRetry(prompt)
      const parsed = JSON.parse(response.response)
      
      return {
        type: parsed.type,
        parameters: parsed.parameters || {},
        confidence: parsed.confidence || 0.5,
        contextualFactors: ['ai_classification']
      }
    } catch (error) {
      console.warn('AI intent classification failed:', error)
      return {
        type: 'general_question',
        parameters: {},
        confidence: 0.3,
        contextualFactors: ['fallback_classification']
      }
    }
  }

  // Enhanced pattern matching methods
  private matchesTimeScaleIntent(input: string, context: ConversationContext): boolean {
    const timeScaleKeywords = ['switch', 'change', 'convert', 'monthly', 'quarterly', 'annual', 'period', 'time scale']
    const hasTimeScaleKeyword = timeScaleKeywords.some(keyword => input.includes(keyword))
    const hasRecentTimeScaleDiscussion = context.conversationTopics.includes('time_scale')
    
    return hasTimeScaleKeyword || (hasRecentTimeScaleDiscussion && input.includes('to'))
  }

  private matchesAnalysisIntent(input: string, context: ConversationContext): boolean {
    const analysisKeywords = ['analyze', 'explain', 'what does', 'interpret', 'trend', 'pattern', 'insight']
    return analysisKeywords.some(keyword => input.includes(keyword))
  }

  private matchesModificationIntent(input: string, context: ConversationContext): boolean {
    const modificationKeywords = ['increase', 'decrease', 'change', 'update', 'modify', 'adjust', 'set']
    const hasModificationKeyword = modificationKeywords.some(keyword => input.includes(keyword))
    const hasNumericalPattern = /\d+(\.\d+)?%?/.test(input)
    
    return hasModificationKeyword && (hasNumericalPattern || context.conversationTopics.includes('data_modification'))
  }

  private matchesForecastIntent(input: string, context: ConversationContext): boolean {
    const forecastKeywords = ['project', 'forecast', 'predict', 'estimate', 'future', 'next', 'growth']
    return forecastKeywords.some(keyword => input.includes(keyword))
  }

  private matchesFollowUpIntent(input: string, context: ConversationContext): boolean {
    const followUpIndicators = ['what about', 'and', 'also', 'how about', 'what if', 'can you also']
    const isShortQuestion = input.length < 50
    const hasRecentContext = context.conversationHistory.length > 1
    
    return hasRecentContext && (
      followUpIndicators.some(indicator => input.includes(indicator)) ||
      (isShortQuestion && !input.includes('?'))
    )
  }

  private matchesValidationIntent(input: string, context: ConversationContext): boolean {
    const validationKeywords = ['check', 'validate', 'verify', 'correct', 'accurate', 'error', 'wrong']
    return validationKeywords.some(keyword => input.includes(keyword))
  }

  // Parameter extraction methods
  private extractTimeScaleParameters(input: string, context: ConversationContext): Record<string, any> {
    let newTimeScale = 'Annual'
    
    if (input.includes('monthly')) newTimeScale = 'Monthly'
    else if (input.includes('quarterly') || input.includes('quarter')) newTimeScale = 'Quarterly'
    else if (input.includes('annual') || input.includes('yearly')) newTimeScale = 'Annual'
    
    return {
      newTimeScale,
      currentTimeScale: this.detectCurrentTimeScale(context.currentModel),
      preserveData: true
    }
  }

  private extractAnalysisParameters(input: string, context: ConversationContext): Record<string, any> {
    const analysisType = input.includes('trend') ? 'trend_analysis' :
                        input.includes('ratio') ? 'ratio_analysis' :
                        input.includes('compare') ? 'comparative_analysis' :
                        'general_analysis'
    
    return {
      analysisType,
      focusArea: this.extractFocusArea(input),
      includeInsights: true
    }
  }

  private extractModificationParameters(input: string, context: ConversationContext): Record<string, any> {
    const percentageMatch = input.match(/(\d+(?:\.\d+)?)%/)
    const amountMatch = input.match(/(\d+(?:\.\d+)?)/)
    
    const field = this.extractFieldReference(input, context.currentModel)
    const operation = input.includes('increase') ? 'increase' :
                     input.includes('decrease') ? 'decrease' :
                     'change'
    
    return {
      field,
      operation,
      amount: percentageMatch ? parseFloat(percentageMatch[1]) : 
              amountMatch ? parseFloat(amountMatch[1]) : 5,
      isPercentage: !!percentageMatch
    }
  }

  private extractForecastParameters(input: string, context: ConversationContext): Record<string, any> {
    const growthMatch = input.match(/(\d+(?:\.\d+)?)%?\s*growth/)
    const periodMatch = input.match(/(\d+)\s*(quarter|month|year)/)
    
    return {
      growthRate: growthMatch ? parseFloat(growthMatch[1]) : 5,
      periods: periodMatch ? parseInt(periodMatch[1]) : 4,
      method: 'compound_growth',
      includeSeasonality: context.modelMetrics.hasHistoricalData
    }
  }

  // Helper methods
  private detectCurrentTimeScale(currentData: any): string {
    if (!currentData?.columns) return 'Annual'
    
    const hasQuarters = currentData.columns.some((col: string) => col.includes('Q'))
    const hasMonths = currentData.columns.some((col: string) => 
      /Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec/.test(col)
    )
    
    return hasMonths ? 'Monthly' : hasQuarters ? 'Quarterly' : 'Annual'
  }

  private extractFocusArea(input: string): string {
    if (input.includes('revenue') || input.includes('sales')) return 'revenue'
    if (input.includes('expense') || input.includes('cost')) return 'expenses'
    if (input.includes('profit') || input.includes('margin')) return 'profitability'
    if (input.includes('cash')) return 'cash_flow'
    return 'overall'
  }

  private extractFieldReference(input: string, currentData: any): string {
    if (!currentData?.rows) return 'revenue'
    
    // Find the best matching field name
    const inputLower = input.toLowerCase()
    const matchingRow = currentData.rows.find((row: any) => 
      inputLower.includes(row.name.toLowerCase()) ||
      row.name.toLowerCase().includes(inputLower.split(' ').find((word: string) => word.length > 3) || '')
    )
    
    return matchingRow ? matchingRow.name : 'revenue'
  }

  private extractQuestionTopic(input: string, context: ConversationContext): string {
    const topics = context.conversationTopics
    if (topics.includes('forecasting') && input.includes('how')) return 'forecasting_methodology'
    if (topics.includes('time_scale') && input.includes('why')) return 'time_scale_rationale'
    return 'general_inquiry'
  }

  private assessQuestionComplexity(input: string, context: ConversationContext): 'simple' | 'moderate' | 'complex' {
    const wordCount = input.split(' ').length
    const hasMultipleConcepts = context.conversationTopics.length > 2
    const hasNumericalElements = /\d/.test(input)
    
    if (wordCount > 20 || hasMultipleConcepts) return 'complex'
    if (wordCount > 10 || hasNumericalElements) return 'moderate'
    return 'simple'
  }

  // Enhanced response generation with templates
  private async generateContextualResponseWithTemplates(
    userInput: string,
    intent: UserIntent,
    context: ConversationContext
  ): Promise<string> {
    const template = this.selectPromptTemplate(intent.type, context)
    
    if (template) {
      const populatedPrompt = this.populateTemplate(template, userInput, intent, context)
      
      try {
        const response = await this.executeWithRetry(populatedPrompt)
        return response.response || this.getContextualFallbackResponse(intent.type, userInput)
      } catch (error) {
        console.warn('Template-based response failed:', error)
      }
    }
    
    // Fallback to original method
    return this.generateContextualResponse(userInput, intent, context)
  }

  private selectPromptTemplate(intentType: string, context: ConversationContext): FinancialPromptTemplate | null {
    // Select template based on intent and context
    if (intentType === 'time_scale_change') return this.promptTemplates.get('time_scale_analysis') || null
    if (intentType === 'data_modification') return this.promptTemplates.get('data_modification') || null
    if (intentType === 'forecast_request') return this.promptTemplates.get('forecast_analysis') || null
    
    return null
  }

  private populateTemplate(
    template: FinancialPromptTemplate,
    userInput: string,
    intent: UserIntent,
    context: ConversationContext
  ): string {
    let populatedTemplate = template.template
    
    // Replace template variables
    const variables = {
      statementType: context.config?.statementType || 'financial model',
      industry: context.config?.industry || 'general',
      companySize: context.config?.companySize || 'medium',
      currentTimeScale: this.detectCurrentTimeScale(context.currentModel),
      requestedChange: userInput,
      dataStructure: `${context.modelMetrics.lineItemCount} line items, ${context.modelMetrics.timePeriodsCount} periods`,
      conversationHistory: this.formatConversationHistory(context.conversationHistory),
      userInput: userInput,
      lineItemCount: context.modelMetrics.lineItemCount.toString(),
      calculatedFieldCount: context.modelMetrics.calculatedFieldCount.toString(),
      timePeriodsCount: context.modelMetrics.timePeriodsCount.toString(),
      recentChanges: context.recentChanges.map(change => change.type).join(', '),
      availablePeriods: context.modelMetrics.timePeriodsCount.toString(),
      growthPatterns: 'Historical growth analysis available',
      seasonalFactors: 'Industry-standard seasonal adjustments',
      dataQuality: `${Math.round(context.modelMetrics.dataCompleteness * 100)}% complete`
    }
    
    // Replace all variables in template
    Object.entries(variables).forEach(([key, value]) => {
      populatedTemplate = populatedTemplate.replace(new RegExp(`{${key}}`, 'g'), value)
    })
    
    return populatedTemplate
  }

  private formatConversationHistory(history: ChatMessage[]): string {
    return history.slice(-3).map(msg => 
      `${msg.type}: ${msg.content.substring(0, 100)}${msg.content.length > 100 ? '...' : ''}`
    ).join('\n')
  }

  // Enhanced action execution with validation
  private async executeActionWithValidation(
    intent: UserIntent,
    context: ConversationContext,
    userInput: string
  ): Promise<ActionResult> {
    // Validate action before execution
    const validation = await this.validateAction(intent, context)
    if (!validation.isValid) {
      return {
        success: false,
        actions: [],
        error: validation.error,
        confirmationMessage: validation.error || 'Action validation failed'
      }
    }
    
    // Execute the action
    const result = await this.executeAction(intent, context, userInput)
    
    // Post-execution validation
    if (result.success && result.updatedData) {
      const postValidation = await this.validateUpdatedData(result.updatedData, context)
      if (!postValidation.isValid) {
        console.warn('Post-execution validation failed:', postValidation.warnings)
      }
    }
    
    return result
  }

  private async validateAction(intent: UserIntent, context: ConversationContext): Promise<{isValid: boolean, error?: string}> {
    switch (intent.type) {
      case 'time_scale_change':
        if (!intent.parameters.newTimeScale) {
          return { isValid: false, error: 'Time scale not specified' }
        }
        break
      
      case 'data_modification':
        if (!intent.parameters.field || !intent.parameters.amount) {
          return { isValid: false, error: 'Field or amount not specified' }
        }
        break
      
      case 'forecast_request':
        if (!context.modelMetrics.hasHistoricalData) {
          return { isValid: false, error: 'Insufficient historical data for forecasting' }
        }
        break
    }
    
    return { isValid: true }
  }

  private async validateUpdatedData(updatedData: any, context: ConversationContext): Promise<{isValid: boolean, warnings: string[]}> {
    const warnings: string[] = []
    
    // Check data integrity
    if (updatedData.rows) {
      const hasNegativeValues = updatedData.rows.some((row: any) => 
        row.values && row.values.some((val: number) => val < 0 && !row.name.toLowerCase().includes('loss'))
      )
      
      if (hasNegativeValues) {
        warnings.push('Some values became negative after modification')
      }
    }
    
    return { isValid: warnings.length === 0, warnings }
  }

  // Conversation memory management
  private updateConversationMemory(
    userInput: string,
    response: string,
    intent: UserIntent,
    actionResult: ActionResult
  ): void {
    // Update topic frequency
    const topics = this.extractTopicsFromText(userInput + ' ' + response)
    topics.forEach(topic => {
      const current = this.conversationMemory.topics.get(topic) || 0
      this.conversationMemory.topics.set(topic, current + 1)
    })
    
    // Update entities (field names, values, etc.)
    const entities = this.extractEntitiesFromText(userInput)
    entities.forEach(entity => {
      this.conversationMemory.entities.set(entity.name, entity.value)
    })
    
    // Update patterns
    const pattern = `${intent.type}_${actionResult.success ? 'success' : 'failure'}`
    const current = this.conversationMemory.patterns.get(pattern) || 0
    this.conversationMemory.patterns.set(pattern, current + 1)
  }

  private extractTopicsFromText(text: string): string[] {
    const topics = []
    const lowerText = text.toLowerCase()
    
    if (lowerText.includes('revenue') || lowerText.includes('sales')) topics.push('revenue')
    if (lowerText.includes('expense') || lowerText.includes('cost')) topics.push('expenses')
    if (lowerText.includes('profit') || lowerText.includes('margin')) topics.push('profitability')
    if (lowerText.includes('cash') || lowerText.includes('flow')) topics.push('cash_flow')
    if (lowerText.includes('forecast') || lowerText.includes('project')) topics.push('forecasting')
    
    return topics
  }

  private extractEntitiesFromText(text: string): Array<{name: string, value: any}> {
    const entities = []
    
    // Extract numerical values
    const numbers = text.match(/\d+(?:\.\d+)?/g)
    if (numbers) {
      numbers.forEach(num => {
        entities.push({ name: 'numerical_value', value: parseFloat(num) })
      })
    }
    
    // Extract percentages
    const percentages = text.match(/\d+(?:\.\d+)?%/g)
    if (percentages) {
      percentages.forEach(pct => {
        entities.push({ name: 'percentage', value: pct })
      })
    }
    
    return entities
  }

  // Performance monitoring methods
  private async measureWarmupTime(): Promise<number> {
    const startTime = Date.now()
    try {
      await this.ollama.generate({
        model: this.model,
        prompt: 'Test warmup',
        stream: false,
        options: { num_predict: 1 }
      })
      const warmupTime = Date.now() - startTime
      this.performanceMetrics.lastWarmupTime = warmupTime
      return warmupTime
    } catch (error) {
      return -1
    }
  }

  private calculateAverageResponseTime(): number {
    const times = this.performanceMetrics.responseTimes
    return times.length > 0 ? times.reduce((a, b) => a + b, 0) / times.length : 0
  }

  private calculateSuccessRate(): number {
    const total = this.performanceMetrics.successCount + this.performanceMetrics.errorCount
    return total > 0 ? this.performanceMetrics.successCount / total : 1
  }

  // Model warming and optimization
  async warmupModel(): Promise<void> {
    try {
      console.log('Warming up Ollama model...')
      const startTime = Date.now()
      
      await this.ollama.generate({
        model: this.model,
        prompt: 'You are a financial modeling assistant. Respond with "Ready" when you are prepared to help with financial analysis.',
        stream: false,
        options: {
          num_predict: 10,
          temperature: 0.1
        }
      })
      
      const warmupTime = Date.now() - startTime
      this.performanceMetrics.lastWarmupTime = warmupTime
      console.log(`Model warmed up in ${warmupTime}ms`)
    } catch (error) {
      console.error('Model warmup failed:', error)
    }
  }

  // Service health monitoring with automatic reconnection
  async monitorHealth(): Promise<void> {
    const checkInterval = 30000 // 30 seconds
    
    setInterval(async () => {
      try {
        const health = await this.healthCheck()
        if (!health.available) {
          console.warn('Ollama service unavailable, attempting reconnection...')
          await this.attemptReconnection()
        }
      } catch (error) {
        console.error('Health check failed:', error)
      }
    }, checkInterval)
  }

  private async attemptReconnection(): Promise<boolean> {
    const maxAttempts = 3
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        console.log(`Reconnection attempt ${attempt}/${maxAttempts}`)
        
        // Reinitialize Ollama connection
        this.ollama = new Ollama({ host: 'http://localhost:11434' })
        
        // Test connection
        await this.ollama.list()
        
        console.log('Reconnection successful')
        return true
      } catch (error) {
        console.warn(`Reconnection attempt ${attempt} failed:`, error)
        
        if (attempt < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, 5000 * attempt)) // Exponential backoff
        }
      }
    }
    
    console.error('All reconnection attempts failed')
    return false
  }

  // Enhanced error tracking
  private trackPerformance(responseTime: number, success: boolean): void {
    this.performanceMetrics.responseTimes.push(responseTime)
    
    // Keep only last 100 response times
    if (this.performanceMetrics.responseTimes.length > 100) {
      this.performanceMetrics.responseTimes.shift()
    }
    
    if (success) {
      this.performanceMetrics.successCount++
    } else {
      this.performanceMetrics.errorCount++
    }
  }


}

// Enhanced interfaces for multi-turn chat
interface ChatMessage {
  id: string
  type: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  actions?: ChatAction[]
  intent?: string
  confidence?: number
}

interface ChatAction {
  type: 'time_scale_change' | 'data_modification' | 'forecast_generation'
  payload: any
  executed: boolean
}

// Enhanced interfaces for multi-turn conversation support
interface ConversationContext {
  conversationHistory: ChatMessage[]
  currentModel: any
  config: any
  recentChanges: any[]
  userIntent: string
  conversationTopics: string[]
  modelMetrics: ModelMetrics
  sessionContext: SessionContext
}

interface SessionContext {
  startTime: Date
  messageCount: number
  lastActivity: Date
}

interface ModelMetrics {
  lineItemCount: number
  calculatedFieldCount: number
  timePeriodsCount: number
  hasHistoricalData: boolean
  dataCompleteness: number
}

interface UserIntent {
  type: string
  parameters: Record<string, any>
  confidence: number
  contextualFactors?: string[]
}

interface ChatProcessorResponse {
  message: string
  actions: ChatAction[]
  updatedData?: any
  intent: string
  confidence: number
  contextUpdate?: Partial<ConversationContext>
}

interface ActionResult {
  success: boolean
  actions: ChatAction[]
  updatedData?: any
  error?: string
  confirmationMessage: string
  contextUpdate?: Partial<ConversationContext>
}

interface FinancialPromptTemplate {
  name: string
  template: string
  variables: string[]
  context: string[]
  examples: string[]
}

// Conversation memory management
interface ConversationMemory {
  topics: Map<string, number>
  entities: Map<string, any>
  preferences: Map<string, any>
  patterns: Map<string, number>
}

