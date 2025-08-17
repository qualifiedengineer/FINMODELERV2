/**
 * Ollama Service Logger Wrapper
 * Wraps the Ollama service to log all AI interactions
 */

import { logger } from './logger'

export function wrapOllamaService(ollamaService: any) {
  console.log('🔧 Wrapping Ollama service with logging...')

  // Wrap the generateResponse method
  const originalGenerateResponse = ollamaService.generateResponse.bind(ollamaService)
  ollamaService.generateResponse = async function(prompt: string, options?: any) {
    const startTime = Date.now()
    
    // Log the AI call
    logger.logAICall(ollamaService.model || 'mistral:7b', prompt, startTime)
    console.log(`🤖 AI Call Started: ${ollamaService.model || 'mistral:7b'}`)
    console.log(`📝 Prompt: ${prompt.substring(0, 200)}...`)

    try {
      const response = await originalGenerateResponse(prompt, options)
      
      // Log the AI response
      logger.logAIResponse(ollamaService.model || 'mistral:7b', response, startTime)
      console.log(`✅ AI Response Received (${Date.now() - startTime}ms)`)
      console.log(`📝 Response: ${response.substring(0, 200)}...`)

      return response
    } catch (error) {
      console.error(`❌ AI Call Failed (${Date.now() - startTime}ms):`, error)
      logger.logError({ method: 'AI_CALL', url: 'ollama/generate' }, error as Error, startTime)
      throw error
    }
  }

  // Wrap other methods if they exist
  if (ollamaService.explainFormula) {
    const originalExplainFormula = ollamaService.explainFormula.bind(ollamaService)
    ollamaService.explainFormula = async function(formula: string, context: any) {
      const startTime = Date.now()
      logger.logAICall(ollamaService.model || 'mistral:7b', `EXPLAIN_FORMULA: ${formula}`, startTime)
      
      try {
        const response = await originalExplainFormula(formula, context)
        logger.logAIResponse(ollamaService.model || 'mistral:7b', JSON.stringify(response), startTime)
        return response
      } catch (error) {
        logger.logError({ method: 'EXPLAIN_FORMULA', url: 'ollama/explain' }, error as Error, startTime)
        throw error
      }
    }
  }

  if (ollamaService.analyzeFinancials) {
    const originalAnalyzeFinancials = ollamaService.analyzeFinancials.bind(ollamaService)
    ollamaService.analyzeFinancials = async function(data: any) {
      const startTime = Date.now()
      logger.logAICall(ollamaService.model || 'mistral:7b', `ANALYZE_FINANCIALS: ${JSON.stringify(data).substring(0, 500)}`, startTime)
      
      try {
        const response = await originalAnalyzeFinancials(data)
        logger.logAIResponse(ollamaService.model || 'mistral:7b', JSON.stringify(response), startTime)
        return response
      } catch (error) {
        logger.logError({ method: 'ANALYZE_FINANCIALS', url: 'ollama/analyze' }, error as Error, startTime)
        throw error
      }
    }
  }

  if (ollamaService.processConversation) {
    const originalProcessConversation = ollamaService.processConversation.bind(ollamaService)
    ollamaService.processConversation = async function(userInput: string, conversationHistory: any[], currentData?: any, config?: any) {
      const startTime = Date.now()
      logger.logAICall(ollamaService.model || 'mistral:7b', `CONVERSATION: ${userInput}`, startTime)
      
      try {
        const response = await originalProcessConversation(userInput, conversationHistory, currentData, config)
        logger.logAIResponse(ollamaService.model || 'mistral:7b', JSON.stringify(response), startTime)
        return response
      } catch (error) {
        logger.logError({ method: 'PROCESS_CONVERSATION', url: 'ollama/conversation' }, error as Error, startTime)
        throw error
      }
    }
  }

  console.log('✅ Ollama service wrapped with logging')
  return ollamaService
}