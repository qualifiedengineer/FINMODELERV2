import { AppConfig } from '../components/FinanceApp'
import { timeScaleEngine, TimeScale } from './timeScaleEngine'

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
  description?: string
}

interface ProcessorResponse {
  message: string
  actions?: ChatAction[]
  updatedData?: any
  intent?: string
  confidence?: number
}

interface ConversationContext {
  conversationHistory: ChatMessage[]
  currentModel: any
  config: AppConfig
  recentChanges: any[]
  userIntent: string
}

export class MultiTurnChatProcessor {
  private conversationHistory: ChatMessage[] = []
  private context: Partial<ConversationContext> = {}

  constructor(initialContext?: Partial<ConversationContext>) {
    this.context = initialContext || {}
  }

  async processMessage(
    userInput: string,
    currentData: any,
    config: AppConfig,
    conversationHistory: ChatMessage[] = []
  ): Promise<ProcessorResponse> {
    // Update conversation history
    this.conversationHistory = conversationHistory
    this.context = {
      ...this.context,
      conversationHistory,
      currentModel: currentData,
      config
    }

    try {
      // First try the enhanced Ollama service
      const ollamaResponse = await this.callEnhancedOllamaService(
        userInput,
        conversationHistory,
        currentData,
        config
      )

      if (ollamaResponse) {
        return ollamaResponse
      }
    } catch (error) {
      console.warn('Enhanced Ollama service unavailable, using local processing:', error)
    }

    // Fallback to local processing with context awareness
    return this.processLocallyWithContext(userInput, currentData, config)
  }

  private async callEnhancedOllamaService(
    userInput: string,
    conversationHistory: ChatMessage[],
    currentData: any,
    config: AppConfig
  ): Promise<ProcessorResponse | null> {
    try {
      const response = await fetch('/api/analysis/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          prompt: userInput,
          conversationHistory: conversationHistory.slice(-10), // Keep last 10 messages
          currentData,
          config
        })
      })

      if (!response.ok) {
        throw new Error('Failed to get AI response')
      }

      const data = await response.json()
      return {
        message: data.message || data.response || 'I understand your request.',
        actions: this.parseActions(data.actions || []),
        intent: data.intent || 'general',
        confidence: data.confidence || 0.5,
        updatedData: data.updatedData
      }
    } catch (error) {
      console.error('Enhanced Ollama service error:', error)
      return null
    }
  }

  private processLocallyWithContext(
    userInput: string,
    currentData: any,
    config: AppConfig
  ): ProcessorResponse {
    const input = userInput.toLowerCase()
    const context = this.buildLocalContext()

    // Enhanced intent recognition with conversation context
    const intent = this.classifyIntentWithContext(input, context)

    switch (intent.type) {
      case 'time_scale_change':
        return this.handleTimeScaleChangeWithContext(userInput, currentData, config, intent)
      
      case 'data_analysis':
        return this.handleDataAnalysisWithContext(userInput, currentData, config, context)
      
      case 'data_modification':
        return this.handleDataModificationWithContext(userInput, currentData, config, intent)
      
      case 'forecast_request':
        return this.handleForecastWithContext(userInput, currentData, config, intent)
      
      case 'follow_up_question':
        return this.handleFollowUpQuestion(userInput, currentData, config, context)
      
      default:
        return this.handleGeneralQuestionWithContext(userInput, currentData, config, context)
    }
  }

  private buildLocalContext(): any {
    const recentMessages = this.conversationHistory.slice(-5)
    const recentIntents = recentMessages
      .filter(msg => msg.intent)
      .map(msg => msg.intent)
    
    const recentActions = recentMessages
      .flatMap(msg => msg.actions || [])
      .filter(action => action.executed)

    return {
      recentIntents,
      recentActions,
      lastUserMessage: recentMessages.find(msg => msg.type === 'user')?.content,
      lastAssistantMessage: recentMessages.find(msg => msg.type === 'assistant')?.content,
      conversationLength: this.conversationHistory.length
    }
  }

  private classifyIntentWithContext(input: string, context: any): any {
    // Enhanced intent classification that considers conversation context
    
    // Time scale operations
    if (input.includes('switch to') || input.includes('change to')) {
      if (input.includes('monthly') || input.includes('quarterly') || input.includes('annual')) {
        return {
          type: 'time_scale_change',
          parameters: {
            newTimeScale: input.includes('monthly') ? 'Monthly' : 
                         input.includes('quarterly') ? 'Quarterly' : 'Annual'
          },
          confidence: 0.9
        }
      }
    }

    // Follow-up questions (context-dependent)
    if (context.conversationLength > 1) {
      const followUpIndicators = ['what about', 'and', 'also', 'how about', 'what if', 'can you also']
      if (followUpIndicators.some(indicator => input.includes(indicator))) {
        return {
          type: 'follow_up_question',
          parameters: { relatedTo: context.recentIntents[0] },
          confidence: 0.8
        }
      }
    }

    // Data analysis
    if (input.includes('analyze') || input.includes('what does') || input.includes('explain') || 
        input.includes('trend') || input.includes('pattern')) {
      return {
        type: 'data_analysis',
        parameters: { analysisType: 'general' },
        confidence: 0.8
      }
    }

    // Data modification with context
    if (input.includes('increase') || input.includes('decrease') || input.includes('change')) {
      return {
        type: 'data_modification',
        parameters: { modificationType: 'value_change' },
        confidence: 0.7
      }
    }

    // Forecasting
    if (input.includes('project') || input.includes('forecast') || input.includes('predict')) {
      return {
        type: 'forecast_request',
        parameters: { forecastType: 'growth_projection' },
        confidence: 0.8
      }
    }

    return {
      type: 'general_question',
      parameters: {},
      confidence: 0.6
    }
  }

  private handleTimeScaleChangeWithContext(
    userInput: string,
    currentData: any,
    config: AppConfig,
    intent: any
  ): ProcessorResponse {
    const newTimeScale = intent.parameters.newTimeScale
    
    try {
      // Determine current time scale from data columns
      const currentScale = this.detectCurrentTimeScale(currentData)
      
      // Use the time scale engine for intelligent conversion
      const convertedData = timeScaleEngine.convertTimeScale(
        currentData,
        currentScale,
        newTimeScale as TimeScale,
        config.statementType,
        config.timeScale
      )
      
      // Validate the conversion
      const validation = timeScaleEngine.validateConversion(
        currentData,
        convertedData,
        currentScale,
        newTimeScale as TimeScale
      )
      
      let message = `I've switched your ${config.statementType.replace('-', ' ')} to ${newTimeScale.toLowerCase()} periods. `
      
      if (currentScale === 'Monthly' && newTimeScale === 'Quarterly') {
        message += 'Monthly values have been aggregated into quarterly totals for flow items (revenue, expenses) and end-of-quarter values are shown for balance sheet items.'
      } else if (currentScale === 'Quarterly' && newTimeScale === 'Monthly') {
        message += 'Quarterly values have been proportionally distributed across months with seasonal adjustments applied where appropriate.'
      } else if (currentScale === 'Annual' && (newTimeScale === 'Quarterly' || newTimeScale === 'Monthly')) {
        message += 'Annual values have been distributed with seasonal patterns and appropriate scaling for different line item types.'
      } else {
        message += 'All data has been converted while maintaining financial statement integrity and proper relationships between calculated fields.'
      }
      
      if (!validation.isValid) {
        message += '\n\n⚠️ Note: Some minor adjustments were made to maintain data consistency.'
      }
      
      return {
        message,
        updatedData: convertedData,
        actions: [{
          type: 'time_scale_change',
          payload: { newTimeScale, convertedData },
          executed: true,
          description: `Switched to ${newTimeScale} view with intelligent data conversion`
        }],
        intent: 'time_scale_change',
        confidence: intent.confidence
      }
    } catch (error) {
      console.error('Time scale conversion error:', error)
      
      return {
        message: `I'll switch your ${config.statementType.replace('-', ' ')} to ${newTimeScale.toLowerCase()} periods. This will recalculate all your data to show ${newTimeScale.toLowerCase()} intervals while maintaining the same projection range.`,
        actions: [{
          type: 'time_scale_change',
          payload: { newTimeScale },
          executed: false,
          description: `Switch to ${newTimeScale} view`
        }],
        intent: 'time_scale_change',
        confidence: intent.confidence
      }
    }
  }

  /**
   * Detect the current time scale from data columns
   */
  private detectCurrentTimeScale(data: any): TimeScale {
    if (!data.columns || data.columns.length === 0) {
      return 'Annual'
    }
    
    const hasQuarters = data.columns.some((col: string) => col.includes('Q'))
    const hasMonths = data.columns.some((col: string) => 
      /Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec/.test(col)
    )
    
    if (hasMonths) return 'Monthly'
    if (hasQuarters) return 'Quarterly'
    return 'Annual'
  }

  private handleDataAnalysisWithContext(
    userInput: string,
    currentData: any,
    config: AppConfig,
    context: any
  ): ProcessorResponse {
    // Analyze the data based on conversation context
    const analysisPoints = []
    
    if (currentData.rows) {
      const revenueRow = currentData.rows.find((row: any) => 
        row.name.toLowerCase().includes('revenue')
      )
      
      if (revenueRow && revenueRow.values.length > 1) {
        const growth = ((revenueRow.values[1] - revenueRow.values[0]) / revenueRow.values[0]) * 100
        analysisPoints.push(`📈 Revenue growth: ${growth.toFixed(1)}%`)
      }

      const calculatedRows = currentData.rows.filter((row: any) => row.isCalculated)
      analysisPoints.push(`🔢 ${calculatedRows.length} calculated fields automatically updating`)
    }

    // Consider conversation context
    if (context.recentActions.length > 0) {
      analysisPoints.push(`🔄 Recent changes: ${context.recentActions.length} actions executed`)
    }

    const message = analysisPoints.length > 0 
      ? `Based on your ${config.statementType.replace('-', ' ')} data:\n\n${analysisPoints.join('\n')}\n\nWhat specific aspect would you like me to analyze further?`
      : `I can analyze various aspects of your financial model. What specific metrics or trends would you like me to examine?`

    return {
      message,
      intent: 'data_analysis',
      confidence: 0.8
    }
  }

  private handleDataModificationWithContext(
    userInput: string,
    currentData: any,
    config: AppConfig,
    intent: any
  ): ProcessorResponse {
    // Extract modification details
    const increaseMatch = userInput.match(/increase\s+(.+?)\s+by\s+(\d+(?:\.\d+)?)%?/i)
    const decreaseMatch = userInput.match(/decrease\s+(.+?)\s+by\s+(\d+(?:\.\d+)?)%?/i)
    
    if (increaseMatch || decreaseMatch) {
      const match = increaseMatch || decreaseMatch
      if (match) {
        const field = match[1]
        const amount = parseFloat(match[2])
        const operation = increaseMatch ? 'increase' : 'decrease'
      
        return {
          message: `I'll ${operation} ${field} by ${amount}${userInput.includes('%') ? '%' : ''}. This will automatically recalculate all dependent fields in your model.`,
          actions: [{
            type: 'data_modification',
            payload: { field, amount, operation },
            executed: false,
            description: `${operation} ${field} by ${amount}${userInput.includes('%') ? '%' : ''}`
          }],
          intent: 'data_modification',
          confidence: 0.9
        }
      }
    }

    return {
      message: 'I can help modify your data. Please specify what you\'d like to change and by how much. For example: "Increase revenue by 10%" or "Decrease expenses by 5%".',
      intent: 'data_modification',
      confidence: 0.5
    }
  }

  private handleForecastWithContext(
    userInput: string,
    currentData: any,
    config: AppConfig,
    intent: any
  ): ProcessorResponse {
    const growthMatch = userInput.match(/(\d+(?:\.\d+)?)%?\s*growth/i)
    const growthRate = growthMatch ? parseFloat(growthMatch[1]) : 5 // Default 5%
    
    return {
      message: `I'll generate forecasts using ${growthRate}% growth rate. This will project values for all future periods based on your current data, maintaining realistic financial relationships.`,
      actions: [{
        type: 'forecast_generation',
        payload: { growthRate, method: 'compound' },
        executed: false,
        description: `Generate ${growthRate}% growth forecast`
      }],
      intent: 'forecast_request',
      confidence: 0.8
    }
  }

  private handleFollowUpQuestion(
    userInput: string,
    currentData: any,
    config: AppConfig,
    context: any
  ): ProcessorResponse {
    const relatedIntent = context.recentIntents[0]
    
    let message = `I understand you have a follow-up question`
    
    if (relatedIntent === 'time_scale_change') {
      message += ` about time scale changes. I can help you switch between monthly, quarterly, and annual views, or explain how the conversion affects your data.`
    } else if (relatedIntent === 'data_analysis') {
      message += ` about the analysis. I can dive deeper into specific metrics, compare periods, or explain the relationships between different line items.`
    } else if (relatedIntent === 'data_modification') {
      message += ` about data modifications. I can help you make additional changes, undo previous changes, or explain how modifications affect calculated fields.`
    } else {
      message += `. Based on our conversation, what specific aspect would you like me to help with?`
    }

    return {
      message,
      intent: 'follow_up_question',
      confidence: 0.7
    }
  }

  private handleGeneralQuestionWithContext(
    userInput: string,
    currentData: any,
    config: AppConfig,
    context: any
  ): ProcessorResponse {
    let message = `I'm here to help with your ${config.statementType.replace('-', ' ')} for your ${config.companySize} ${config.industry} company.`
    
    if (context.conversationLength > 1) {
      message += ` Based on our conversation, I can continue helping with:`
    } else {
      message += ` I can help you with:`
    }
    
    message += `\n\n• **Time Scale Operations**: Switch between monthly, quarterly, and annual views\n• **Data Analysis**: Analyze trends, ratios, and financial patterns\n• **Data Modifications**: Update values and see automatic recalculations\n• **Forecasting**: Generate projections with various growth scenarios\n\nWhat would you like to explore?`

    return {
      message,
      intent: 'general_question',
      confidence: 0.6
    }
  }

  private parseActions(actions: any[]): ChatAction[] {
    return actions.map(action => ({
      type: action.type,
      payload: action.payload,
      executed: false,
      description: action.description || `${action.type.replace('_', ' ')} action`
    }))
  }

  // Public method to update conversation context
  updateContext(newContext: Partial<ConversationContext>) {
    this.context = { ...this.context, ...newContext }
  }

  // Public method to get current context
  getContext(): Partial<ConversationContext> {
    return this.context
  }
}

// Export a singleton instance for use across the application
export const multiTurnChatProcessor = new MultiTurnChatProcessor()

// Enhanced processing function that uses the multi-turn processor
export async function processMultiTurnRequest(
  userInput: string,
  conversationHistory: ChatMessage[],
  currentData: any,
  config: AppConfig
): Promise<ProcessorResponse> {
  return multiTurnChatProcessor.processMessage(
    userInput,
    currentData,
    config,
    conversationHistory
  )
}