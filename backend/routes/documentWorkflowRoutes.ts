import express from 'express'
import { DocumentWorkflowService } from '../services/DocumentWorkflowService'
import { DatabaseService } from '../services/DatabaseService'

const router = express.Router()

// Initialize services
const databaseService = new DatabaseService()
const workflowService = new DocumentWorkflowService(databaseService)

/**
 * Start a new document workflow
 * POST /api/workflow/start
 */
router.post('/start', async (req, res) => {
  try {
    const { document } = req.body
    
    if (!document || !document.id) {
      return res.status(400).json({
        success: false,
        error: 'Document data is required'
      })
    }

    const workflow = await workflowService.startWorkflow(document)
    
    res.json({
      success: true,
      data: workflow
    })
  } catch (error) {
    console.error('Failed to start workflow:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to start workflow'
    })
  }
})

/**
 * Update workflow step status
 * PUT /api/workflow/:workflowId/step/:stepId
 */
router.put('/:workflowId/step/:stepId', async (req, res) => {
  try {
    const { workflowId, stepId } = req.params
    const { status, metadata } = req.body

    if (!status) {
      return res.status(400).json({
        success: false,
        error: 'Status is required'
      })
    }

    await workflowService.updateWorkflowStep(workflowId, stepId, status, metadata)
    
    res.json({
      success: true,
      message: 'Workflow step updated successfully'
    })
  } catch (error) {
    console.error('Failed to update workflow step:', error)
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update workflow step'
    })
  }
})

/**
 * Add validation results to workflow
 * POST /api/workflow/:workflowId/validation
 */
router.post('/:workflowId/validation', async (req, res) => {
  try {
    const { workflowId } = req.params
    const { validationResults } = req.body

    if (!validationResults) {
      return res.status(400).json({
        success: false,
        error: 'Validation results are required'
      })
    }

    await workflowService.addValidationResults(workflowId, validationResults)
    
    res.json({
      success: true,
      message: 'Validation results added successfully'
    })
  } catch (error) {
    console.error('Failed to add validation results:', error)
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to add validation results'
    })
  }
})

/**
 * Add customization to workflow
 * POST /api/workflow/:workflowId/customization
 */
router.post('/:workflowId/customization', async (req, res) => {
  try {
    const { workflowId } = req.params
    const { customization } = req.body

    if (!customization) {
      return res.status(400).json({
        success: false,
        error: 'Customization data is required'
      })
    }

    await workflowService.addCustomization(workflowId, customization)
    
    res.json({
      success: true,
      message: 'Customization added successfully'
    })
  } catch (error) {
    console.error('Failed to add customization:', error)
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to add customization'
    })
  }
})

/**
 * Create document version
 * POST /api/workflow/:workflowId/version
 */
router.post('/:workflowId/version', async (req, res) => {
  try {
    const { workflowId } = req.params
    const { version } = req.body

    if (!version) {
      return res.status(400).json({
        success: false,
        error: 'Version data is required'
      })
    }

    await workflowService.createVersion(workflowId, version)
    
    res.json({
      success: true,
      message: 'Version created successfully'
    })
  } catch (error) {
    console.error('Failed to create version:', error)
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create version'
    })
  }
})

/**
 * Get workflow by ID
 * GET /api/workflow/:workflowId
 */
router.get('/:workflowId', async (req, res) => {
  try {
    const { workflowId } = req.params
    
    const workflow = await workflowService.getWorkflow(workflowId)
    
    if (!workflow) {
      return res.status(404).json({
        success: false,
        error: 'Workflow not found'
      })
    }
    
    res.json({
      success: true,
      data: workflow
    })
  } catch (error) {
    console.error('Failed to get workflow:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to get workflow'
    })
  }
})

/**
 * Get all workflows
 * GET /api/workflow
 */
router.get('/', async (req, res) => {
  try {
    const { limit = 50, offset = 0, status, documentType } = req.query
    
    const workflows = await workflowService.getAllWorkflows({
      limit: parseInt(limit as string),
      offset: parseInt(offset as string),
      status: status as string,
      documentType: documentType as string
    })
    
    res.json({
      success: true,
      data: workflows
    })
  } catch (error) {
    console.error('Failed to get workflows:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to get workflows'
    })
  }
})

/**
 * Get workflow analytics
 * GET /api/workflow/analytics/summary
 */
router.get('/analytics/summary', async (req, res) => {
  try {
    const analytics = await workflowService.getAnalytics()
    
    res.json({
      success: true,
      data: analytics
    })
  } catch (error) {
    console.error('Failed to get analytics:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to get analytics'
    })
  }
})

/**
 * Generate workflow report
 * GET /api/workflow/:workflowId/report
 */
router.get('/:workflowId/report', async (req, res) => {
  try {
    const { workflowId } = req.params
    
    const report = await workflowService.generateWorkflowReport(workflowId)
    
    res.json({
      success: true,
      data: report
    })
  } catch (error) {
    console.error('Failed to generate report:', error)
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to generate report'
    })
  }
})

/**
 * Export workflow
 * GET /api/workflow/:workflowId/export
 */
router.get('/:workflowId/export', async (req, res) => {
  try {
    const { workflowId } = req.params
    const { format = 'json' } = req.query
    
    const exportData = await workflowService.exportWorkflow(workflowId, format as string)
    
    // Set appropriate headers for download
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Content-Disposition', `attachment; filename="workflow-${workflowId}.json"`)
    
    res.json(exportData)
  } catch (error) {
    console.error('Failed to export workflow:', error)
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to export workflow'
    })
  }
})

/**
 * Save document from workflow
 * POST /api/workflow/:workflowId/save
 */
router.post('/:workflowId/save', async (req, res) => {
  try {
    const { workflowId } = req.params
    const { document, saveAsTemplate = false } = req.body

    if (!document) {
      return res.status(400).json({
        success: false,
        error: 'Document data is required'
      })
    }

    const savedDocument = await workflowService.saveDocument(workflowId, document, saveAsTemplate)
    
    res.json({
      success: true,
      data: savedDocument,
      message: saveAsTemplate ? 'Document saved as template' : 'Document saved successfully'
    })
  } catch (error) {
    console.error('Failed to save document:', error)
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to save document'
    })
  }
})

/**
 * Share document from workflow
 * POST /api/workflow/:workflowId/share
 */
router.post('/:workflowId/share', async (req, res) => {
  try {
    const { workflowId } = req.params
    const { shareOptions = {} } = req.body

    const shareData = await workflowService.shareDocument(workflowId, shareOptions)
    
    res.json({
      success: true,
      data: shareData,
      message: 'Document shared successfully'
    })
  } catch (error) {
    console.error('Failed to share document:', error)
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to share document'
    })
  }
})

/**
 * Clean up old workflows
 * DELETE /api/workflow/cleanup
 */
router.delete('/cleanup', async (req, res) => {
  try {
    const { olderThanDays = 30 } = req.query
    
    const cleanedCount = await workflowService.cleanupWorkflows(parseInt(olderThanDays as string))
    
    res.json({
      success: true,
      message: `Cleaned up ${cleanedCount} old workflows`
    })
  } catch (error) {
    console.error('Failed to cleanup workflows:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to cleanup workflows'
    })
  }
})

export default router