import express from 'express'
import { DatabaseService } from '../services/DatabaseService'
import { ConversationContextService } from '../services/ConversationContextService'

export const contextRoutes = express.Router()

// Store conversation context
contextRoutes.post('/store', async (req, res) => {
  try {
    const { 
      sessionId, 
      conversationHistory, 
      currentData, 
      config,
      userIntent,
      contextMetadata 
    } = req.body

    if (!sessionId) {
      return res.status(400).json({ 
        error: 'Session ID is required',
        code: 'MISSING_SESSION_ID'
      })
    }

    const contextService = new ConversationContextService()
    const contextId = await contextService.storeContext({
      sessionId,
      conversationHistory: conversationHistory || [],
      currentData,
      config,
      userIntent,
      contextMetadata: {
        ...contextMetadata,
        timestamp: new Date().toISOString(),
        messageCount: conversationHistory?.length || 0
      }
    })

    res.json({
      contextId,
      sessionId,
      message: 'Context stored successfully',
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Context storage error:', error)
    res.status(500).json({ 
      error: 'Failed to store conversation context',
      code: 'CONTEXT_STORAGE_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Retrieve conversation context
contextRoutes.get('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params
    const { limit = 50, offset = 0 } = req.query

    const contextService = new ConversationContextService()
    const context = await contextService.getContext(
      sessionId,
      parseInt(limit as string),
      parseInt(offset as string)
    )

    if (!context) {
      return res.status(404).json({ 
        error: 'Context not found for session',
        code: 'CONTEXT_NOT_FOUND',
        sessionId
      })
    }

    res.json({
      context,
      sessionId,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Context retrieval error:', error)
    res.status(500).json({ 
      error: 'Failed to retrieve conversation context',
      code: 'CONTEXT_RETRIEVAL_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Update conversation context
contextRoutes.put('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params
    const { 
      newMessage, 
      updatedData, 
      updatedConfig,
      contextUpdate 
    } = req.body

    const contextService = new ConversationContextService()
    const updatedContext = await contextService.updateContext(sessionId, {
      newMessage,
      updatedData,
      updatedConfig,
      contextUpdate,
      timestamp: new Date().toISOString()
    })

    res.json({
      updatedContext,
      sessionId,
      message: 'Context updated successfully',
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Context update error:', error)
    res.status(500).json({ 
      error: 'Failed to update conversation context',
      code: 'CONTEXT_UPDATE_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Clear conversation context
contextRoutes.delete('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params

    const contextService = new ConversationContextService()
    await contextService.clearContext(sessionId)

    res.json({
      sessionId,
      message: 'Context cleared successfully',
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Context clearing error:', error)
    res.status(500).json({ 
      error: 'Failed to clear conversation context',
      code: 'CONTEXT_CLEAR_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Get conversation summary
contextRoutes.get('/:sessionId/summary', async (req, res) => {
  try {
    const { sessionId } = req.params

    const contextService = new ConversationContextService()
    const summary = await contextService.getConversationSummary(sessionId)

    res.json({
      summary,
      sessionId,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Context summary error:', error)
    res.status(500).json({ 
      error: 'Failed to get conversation summary',
      code: 'CONTEXT_SUMMARY_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Get active sessions
contextRoutes.get('/sessions/active', async (req, res) => {
  try {
    const { limit = 20, timeframe = '24h' } = req.query

    const contextService = new ConversationContextService()
    const activeSessions = await contextService.getActiveSessions(
      parseInt(limit as string),
      timeframe as string
    )

    res.json({
      activeSessions,
      count: activeSessions.length,
      timeframe,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Active sessions error:', error)
    res.status(500).json({ 
      error: 'Failed to get active sessions',
      code: 'ACTIVE_SESSIONS_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Archive old conversations
contextRoutes.post('/archive', async (req, res) => {
  try {
    const { olderThan = '30d', sessionIds } = req.body

    const contextService = new ConversationContextService()
    const archivedCount = await contextService.archiveOldContexts(
      olderThan,
      sessionIds
    )

    res.json({
      archivedCount,
      message: `Archived ${archivedCount} conversation contexts`,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Context archiving error:', error)
    res.status(500).json({ 
      error: 'Failed to archive conversation contexts',
      code: 'CONTEXT_ARCHIVE_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Export conversation data
contextRoutes.get('/:sessionId/export', async (req, res) => {
  try {
    const { sessionId } = req.params
    const { format = 'json' } = req.query

    const contextService = new ConversationContextService()
    const exportData = await contextService.exportConversation(
      sessionId,
      format as string
    )

    if (format === 'json') {
      res.json(exportData)
    } else {
      res.setHeader('Content-Type', 'text/plain')
      res.send(exportData)
    }
  } catch (error) {
    console.error('Context export error:', error)
    res.status(500).json({ 
      error: 'Failed to export conversation',
      code: 'CONTEXT_EXPORT_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Get context statistics
contextRoutes.get('/stats/overview', async (req, res) => {
  try {
    const { timeframe = '7d' } = req.query

    const contextService = new ConversationContextService()
    const stats = await contextService.getContextStatistics(timeframe as string)

    res.json({
      stats,
      timeframe,
      timestamp: new Date().toISOString()
    })
  } catch (error) {
    console.error('Context statistics error:', error)
    res.status(500).json({ 
      error: 'Failed to get context statistics',
      code: 'CONTEXT_STATS_ERROR',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})