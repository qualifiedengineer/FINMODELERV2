import { DatabaseService } from './DatabaseService'

export interface ConversationContext {
  id?: string
  sessionId: string
  conversationHistory: ChatMessage[]
  currentData?: any
  config?: any
  userIntent?: string
  contextMetadata: ContextMetadata
  createdAt?: Date
  updatedAt?: Date
}

export interface ChatMessage {
  id: string
  type: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  intent?: string
  actions?: ChatAction[]
  confidence?: number
}

export interface ChatAction {
  type: string
  payload: any
  executed: boolean
  timestamp?: Date
}

export interface ContextMetadata {
  timestamp: string
  messageCount: number
  sessionDuration?: number
  lastActivity?: Date
  modelMetrics?: ModelMetrics
  conversationTopics?: string[]
  userEngagement?: UserEngagement
}

export interface ModelMetrics {
  lineItemCount: number
  calculatedFieldCount: number
  timePeriodsCount: number
  hasHistoricalData: boolean
  dataCompleteness: number
}

export interface UserEngagement {
  totalMessages: number
  averageMessageLength: number
  questionsAsked: number
  actionsRequested: number
  sessionDuration: number
}

export interface ConversationSummary {
  sessionId: string
  totalMessages: number
  duration: number
  mainTopics: string[]
  keyActions: string[]
  userIntent: string
  lastActivity: Date
  dataModifications: number
  aiInteractions: number
}

export interface ContextStatistics {
  totalSessions: number
  activeSessions: number
  averageSessionDuration: number
  totalMessages: number
  averageMessagesPerSession: number
  topIntents: Array<{ intent: string; count: number }>
  topTopics: Array<{ topic: string; count: number }>
  userEngagementMetrics: {
    averageSessionLength: number
    messageResponseRate: number
    actionCompletionRate: number
  }
}

export class ConversationContextService {
  private dbService: DatabaseService

  constructor() {
    this.dbService = new DatabaseService()
  }

  /**
   * Store conversation context in the database
   */
  async storeContext(context: ConversationContext): Promise<string> {
    try {
      const contextId = `ctx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      
      const contextData = {
        id: contextId,
        sessionId: context.sessionId,
        conversationHistory: JSON.stringify(context.conversationHistory),
        currentData: context.currentData ? JSON.stringify(context.currentData) : null,
        config: context.config ? JSON.stringify(context.config) : null,
        userIntent: context.userIntent || 'unknown',
        contextMetadata: JSON.stringify(context.contextMetadata),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }

      // Store in database (assuming we have a contexts table)
      await this.dbService.query(`
        INSERT OR REPLACE INTO conversation_contexts 
        (id, session_id, conversation_history, current_data, config, user_intent, context_metadata, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        contextData.id,
        contextData.sessionId,
        contextData.conversationHistory,
        contextData.currentData,
        contextData.config,
        contextData.userIntent,
        contextData.contextMetadata,
        contextData.createdAt,
        contextData.updatedAt
      ])

      return contextId
    } catch (error) {
      console.error('Error storing conversation context:', error)
      throw new Error('Failed to store conversation context')
    }
  }

  /**
   * Retrieve conversation context by session ID
   */
  async getContext(sessionId: string, limit: number = 50, offset: number = 0): Promise<ConversationContext | null> {
    try {
      const result = await this.dbService.query(`
        SELECT * FROM conversation_contexts 
        WHERE session_id = ? 
        ORDER BY updated_at DESC 
        LIMIT ? OFFSET ?
      `, [sessionId, limit, offset])

      if (!result || result.length === 0) {
        return null
      }

      const row = result[0]
      return {
        id: row.id,
        sessionId: row.session_id,
        conversationHistory: JSON.parse(row.conversation_history || '[]'),
        currentData: row.current_data ? JSON.parse(row.current_data) : undefined,
        config: row.config ? JSON.parse(row.config) : undefined,
        userIntent: row.user_intent,
        contextMetadata: JSON.parse(row.context_metadata || '{}'),
        createdAt: new Date(row.created_at),
        updatedAt: new Date(row.updated_at)
      }
    } catch (error) {
      console.error('Error retrieving conversation context:', error)
      throw new Error('Failed to retrieve conversation context')
    }
  }

  /**
   * Update existing conversation context
   */
  async updateContext(sessionId: string, updates: {
    newMessage?: ChatMessage
    updatedData?: any
    updatedConfig?: any
    contextUpdate?: any
    timestamp: string
  }): Promise<ConversationContext> {
    try {
      // Get existing context
      const existingContext = await this.getContext(sessionId)
      if (!existingContext) {
        throw new Error('Context not found for session')
      }

      // Update conversation history if new message provided
      if (updates.newMessage) {
        existingContext.conversationHistory.push(updates.newMessage)
        
        // Keep only last 100 messages to prevent excessive growth
        if (existingContext.conversationHistory.length > 100) {
          existingContext.conversationHistory = existingContext.conversationHistory.slice(-100)
        }
      }

      // Update data and config if provided
      if (updates.updatedData) {
        existingContext.currentData = updates.updatedData
      }

      if (updates.updatedConfig) {
        existingContext.config = updates.updatedConfig
      }

      // Update metadata
      existingContext.contextMetadata = {
        ...existingContext.contextMetadata,
        ...updates.contextUpdate,
        timestamp: updates.timestamp,
        messageCount: existingContext.conversationHistory.length,
        lastActivity: new Date()
      }

      // Store updated context
      await this.dbService.query(`
        UPDATE conversation_contexts 
        SET conversation_history = ?, current_data = ?, config = ?, context_metadata = ?, updated_at = ?
        WHERE session_id = ?
      `, [
        JSON.stringify(existingContext.conversationHistory),
        existingContext.currentData ? JSON.stringify(existingContext.currentData) : null,
        existingContext.config ? JSON.stringify(existingContext.config) : null,
        JSON.stringify(existingContext.contextMetadata),
        updates.timestamp,
        sessionId
      ])

      return existingContext
    } catch (error) {
      console.error('Error updating conversation context:', error)
      throw new Error('Failed to update conversation context')
    }
  }

  /**
   * Clear conversation context for a session
   */
  async clearContext(sessionId: string): Promise<void> {
    try {
      await this.dbService.query(`
        DELETE FROM conversation_contexts WHERE session_id = ?
      `, [sessionId])
    } catch (error) {
      console.error('Error clearing conversation context:', error)
      throw new Error('Failed to clear conversation context')
    }
  }

  /**
   * Get conversation summary for a session
   */
  async getConversationSummary(sessionId: string): Promise<ConversationSummary> {
    try {
      const context = await this.getContext(sessionId)
      if (!context) {
        throw new Error('Context not found for session')
      }

      const conversationHistory = context.conversationHistory
      const totalMessages = conversationHistory.length
      const userMessages = conversationHistory.filter(msg => msg.type === 'user')
      const assistantMessages = conversationHistory.filter(msg => msg.type === 'assistant')

      // Calculate duration
      const firstMessage = conversationHistory[0]
      const lastMessage = conversationHistory[conversationHistory.length - 1]
      const duration = firstMessage && lastMessage ? 
        new Date(lastMessage.timestamp).getTime() - new Date(firstMessage.timestamp).getTime() : 0

      // Extract main topics (simplified)
      const mainTopics = this.extractTopics(conversationHistory)

      // Extract key actions
      const keyActions = conversationHistory
        .flatMap(msg => msg.actions || [])
        .filter(action => action.executed)
        .map(action => action.type)

      // Count data modifications
      const dataModifications = keyActions.filter(action => 
        action.includes('modification') || action.includes('update') || action.includes('change')
      ).length

      return {
        sessionId,
        totalMessages,
        duration,
        mainTopics,
        keyActions,
        userIntent: context.userIntent || 'unknown',
        lastActivity: context.contextMetadata.lastActivity || new Date(),
        dataModifications,
        aiInteractions: assistantMessages.length
      }
    } catch (error) {
      console.error('Error getting conversation summary:', error)
      throw new Error('Failed to get conversation summary')
    }
  }

  /**
   * Get active sessions within a timeframe
   */
  async getActiveSessions(limit: number = 20, timeframe: string = '24h'): Promise<ConversationSummary[]> {
    try {
      const timeframeMs = this.parseTimeframe(timeframe)
      const cutoffTime = new Date(Date.now() - timeframeMs).toISOString()

      const results = await this.dbService.query(`
        SELECT session_id FROM conversation_contexts 
        WHERE updated_at > ? 
        GROUP BY session_id 
        ORDER BY MAX(updated_at) DESC 
        LIMIT ?
      `, [cutoffTime, limit])

      const summaries: ConversationSummary[] = []
      for (const row of results) {
        try {
          const summary = await this.getConversationSummary(row.session_id)
          summaries.push(summary)
        } catch (error) {
          console.warn(`Failed to get summary for session ${row.session_id}:`, error)
        }
      }

      return summaries
    } catch (error) {
      console.error('Error getting active sessions:', error)
      throw new Error('Failed to get active sessions')
    }
  }

  /**
   * Archive old conversation contexts
   */
  async archiveOldContexts(olderThan: string = '30d', sessionIds?: string[]): Promise<number> {
    try {
      const timeframeMs = this.parseTimeframe(olderThan)
      const cutoffTime = new Date(Date.now() - timeframeMs).toISOString()

      let query = `DELETE FROM conversation_contexts WHERE updated_at < ?`
      let params: any[] = [cutoffTime]

      if (sessionIds && sessionIds.length > 0) {
        const placeholders = sessionIds.map(() => '?').join(',')
        query += ` AND session_id IN (${placeholders})`
        params.push(...sessionIds)
      }

      const result = await this.dbService.query(query, params)
      return result.changes || 0
    } catch (error) {
      console.error('Error archiving old contexts:', error)
      throw new Error('Failed to archive old contexts')
    }
  }

  /**
   * Export conversation data
   */
  async exportConversation(sessionId: string, format: string = 'json'): Promise<any> {
    try {
      const context = await this.getContext(sessionId)
      if (!context) {
        throw new Error('Context not found for session')
      }

      const exportData = {
        sessionId,
        exportedAt: new Date().toISOString(),
        conversationHistory: context.conversationHistory,
        summary: await this.getConversationSummary(sessionId),
        metadata: context.contextMetadata
      }

      if (format === 'json') {
        return exportData
      } else if (format === 'text') {
        return this.formatAsText(exportData)
      } else {
        throw new Error('Unsupported export format')
      }
    } catch (error) {
      console.error('Error exporting conversation:', error)
      throw new Error('Failed to export conversation')
    }
  }

  /**
   * Get context statistics
   */
  async getContextStatistics(timeframe: string = '7d'): Promise<ContextStatistics> {
    try {
      const timeframeMs = this.parseTimeframe(timeframe)
      const cutoffTime = new Date(Date.now() - timeframeMs).toISOString()

      // Get basic counts
      const sessionResults = await this.dbService.query(`
        SELECT 
          COUNT(DISTINCT session_id) as total_sessions,
          COUNT(*) as total_contexts,
          AVG(json_extract(context_metadata, '$.messageCount')) as avg_messages
        FROM conversation_contexts 
        WHERE updated_at > ?
      `, [cutoffTime])

      const sessionStats = sessionResults[0] || {}

      // Get intent distribution
      const intentResults = await this.dbService.query(`
        SELECT user_intent, COUNT(*) as count 
        FROM conversation_contexts 
        WHERE updated_at > ? 
        GROUP BY user_intent 
        ORDER BY count DESC 
        LIMIT 10
      `, [cutoffTime])

      const topIntents = intentResults.map((row: any) => ({
        intent: row.user_intent,
        count: row.count
      }))

      return {
        totalSessions: sessionStats.total_sessions || 0,
        activeSessions: sessionStats.total_sessions || 0, // Simplified
        averageSessionDuration: 0, // Would need more complex calculation
        totalMessages: Math.round((sessionStats.avg_messages || 0) * (sessionStats.total_sessions || 0)),
        averageMessagesPerSession: Math.round(sessionStats.avg_messages || 0),
        topIntents,
        topTopics: [], // Would need topic extraction
        userEngagementMetrics: {
          averageSessionLength: 0,
          messageResponseRate: 0.85, // Estimated
          actionCompletionRate: 0.75 // Estimated
        }
      }
    } catch (error) {
      console.error('Error getting context statistics:', error)
      throw new Error('Failed to get context statistics')
    }
  }

  /**
   * Initialize database tables for conversation contexts
   */
  async initializeTables(): Promise<void> {
    try {
      await this.dbService.query(`
        CREATE TABLE IF NOT EXISTS conversation_contexts (
          id TEXT PRIMARY KEY,
          session_id TEXT NOT NULL,
          conversation_history TEXT,
          current_data TEXT,
          config TEXT,
          user_intent TEXT,
          context_metadata TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )
      `)

      await this.dbService.query(`
        CREATE INDEX IF NOT EXISTS idx_conversation_contexts_session_id 
        ON conversation_contexts(session_id)
      `)

      await this.dbService.query(`
        CREATE INDEX IF NOT EXISTS idx_conversation_contexts_updated_at 
        ON conversation_contexts(updated_at)
      `)
    } catch (error) {
      console.error('Error initializing conversation context tables:', error)
      throw new Error('Failed to initialize conversation context tables')
    }
  }

  // Helper methods
  private extractTopics(conversationHistory: ChatMessage[]): string[] {
    const topics = new Set<string>()
    
    conversationHistory.forEach(message => {
      const content = message.content.toLowerCase()
      
      // Simple keyword extraction
      if (content.includes('revenue') || content.includes('sales')) topics.add('Revenue Analysis')
      if (content.includes('expense') || content.includes('cost')) topics.add('Expense Management')
      if (content.includes('forecast') || content.includes('projection')) topics.add('Forecasting')
      if (content.includes('time scale') || content.includes('quarterly') || content.includes('monthly')) topics.add('Time Scale Operations')
      if (content.includes('formula') || content.includes('calculation')) topics.add('Formula Analysis')
      if (content.includes('growth') || content.includes('trend')) topics.add('Growth Analysis')
    })

    return Array.from(topics).slice(0, 5) // Return top 5 topics
  }

  private parseTimeframe(timeframe: string): number {
    const match = timeframe.match(/^(\d+)([hdwmy])$/)
    if (!match) {
      throw new Error('Invalid timeframe format. Use format like "24h", "7d", "4w", "6m", "1y"')
    }

    const value = parseInt(match[1])
    const unit = match[2]

    const multipliers = {
      'h': 60 * 60 * 1000,        // hours
      'd': 24 * 60 * 60 * 1000,   // days
      'w': 7 * 24 * 60 * 60 * 1000, // weeks
      'm': 30 * 24 * 60 * 60 * 1000, // months (approximate)
      'y': 365 * 24 * 60 * 60 * 1000 // years (approximate)
    }

    return value * multipliers[unit as keyof typeof multipliers]
  }

  private formatAsText(exportData: any): string {
    let text = `Conversation Export - Session: ${exportData.sessionId}\n`
    text += `Exported: ${exportData.exportedAt}\n\n`
    text += `Summary:\n`
    text += `- Total Messages: ${exportData.summary.totalMessages}\n`
    text += `- Duration: ${Math.round(exportData.summary.duration / 1000 / 60)} minutes\n`
    text += `- Main Topics: ${exportData.summary.mainTopics.join(', ')}\n\n`
    text += `Conversation History:\n`
    text += `${'='.repeat(50)}\n\n`

    exportData.conversationHistory.forEach((message: ChatMessage, index: number) => {
      text += `[${index + 1}] ${message.type.toUpperCase()} (${new Date(message.timestamp).toLocaleString()}):\n`
      text += `${message.content}\n\n`
    })

    return text
  }
}