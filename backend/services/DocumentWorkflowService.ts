import { DatabaseService } from './DatabaseService'

/**
 * Backend service for managing document generation workflow integration
 * Handles workflow state, validation, customization, and analytics
 */
export class DocumentWorkflowService {
  private databaseService: DatabaseService

  constructor(databaseService: DatabaseService) {
    this.databaseService = databaseService
  }

  /**
   * Start a new document workflow
   */
  async startWorkflow(document: GeneratedDocument): Promise<DocumentWorkflow> {
    const workflow: DocumentWorkflow = {
      id: `workflow_${Date.now()}`,
      documentId: document.id,
      status: 'in_progress',
      currentStep: 'validate',
      steps: [
        { id: 'generate', name: 'Generate', status: 'completed', completedAt: new Date() },
        { id: 'validate', name: 'Validate', status: 'in_progress' },
        { id: 'customize', name: 'Customize', status: 'pending' },
        { id: 'edit', name: 'Edit', status: 'pending' },
        { id: 'save', name: 'Save', status: 'pending' },
        { id: 'share', name: 'Share', status: 'pending' }
      ],
      startedAt: new Date(),
      metadata: {
        documentType: document.type,
        industry: document.metadata?.industry || 'general',
        complexity: document.metadata?.complexity || 'intermediate',
        userActions: [],
        validationResults: null,
        customizations: [],
        versions: []
      }
    }

    // Save workflow to database
    await this.saveWorkflowToDatabase(workflow)
    
    return workflow
  }

  /**
   * Update workflow step status
   */
  async updateWorkflowStep(
    workflowId: string, 
    stepId: string, 
    status: WorkflowStepStatus,
    metadata?: any
  ): Promise<void> {
    const workflow = await this.getWorkflow(workflowId)
    if (!workflow) throw new Error('Workflow not found')

    const step = workflow.steps.find(s => s.id === stepId)
    if (!step) throw new Error('Step not found')

    step.status = status
    if (status === 'completed') {
      step.completedAt = new Date()
    } else if (status === 'error') {
      step.error = metadata?.error
    }

    // Update current step
    if (status === 'completed') {
      const nextStepIndex = workflow.steps.findIndex(s => s.id === stepId) + 1
      if (nextStepIndex < workflow.steps.length) {
        workflow.currentStep = workflow.steps[nextStepIndex].id
        workflow.steps[nextStepIndex].status = 'in_progress'
      } else {
        workflow.status = 'completed'
        workflow.completedAt = new Date()
      }
    }

    // Save updated workflow
    await this.saveWorkflowToDatabase(workflow)
  }

  /**
   * Add validation results to workflow
   */
  async addValidationResults(workflowId: string, results: ValidationResults): Promise<void> {
    const workflow = await this.getWorkflow(workflowId)
    if (!workflow) throw new Error('Workflow not found')

    workflow.metadata.validationResults = results
    
    // Track user action
    workflow.metadata.userActions.push({
      id: `action_${Date.now()}`,
      type: 'validation',
      timestamp: new Date(),
      details: { status: results.status, errorCount: results.errors.length }
    })

    await this.saveWorkflowToDatabase(workflow)
  }

  /**
   * Add customization to workflow
   */
  async addCustomization(workflowId: string, customization: DocumentCustomization): Promise<void> {
    const workflow = await this.getWorkflow(workflowId)
    if (!workflow) throw new Error('Workflow not found')

    workflow.metadata.customizations.push(customization)
    
    // Track user action
    workflow.metadata.userActions.push({
      id: `action_${Date.now()}`,
      type: 'customization',
      timestamp: new Date(),
      details: customization
    })

    await this.saveWorkflowToDatabase(workflow)
  }

  /**
   * Create document version
   */
  async createVersion(workflowId: string, version: DocumentVersion): Promise<void> {
    const workflow = await this.getWorkflow(workflowId)
    if (!workflow) throw new Error('Workflow not found')

    workflow.metadata.versions.push(version)
    
    // Track user action
    workflow.metadata.userActions.push({
      id: `action_${Date.now()}`,
      type: 'version_created',
      timestamp: new Date(),
      details: { versionId: version.id, versionNumber: version.version }
    })

    await this.saveWorkflowToDatabase(workflow)
  }

  /**
   * Get workflow by ID
   */
  async getWorkflow(workflowId: string): Promise<DocumentWorkflow | null> {
    try {
      const result = await this.databaseService.query(
        'SELECT * FROM document_workflows WHERE id = ?',
        [workflowId]
      )
      
      if (result.length === 0) return null
      
      return this.parseWorkflowFromDatabase(result[0])
    } catch (error) {
      console.error('Failed to get workflow:', error)
      return null
    }
  }

  /**
   * Get all workflows with filtering
   */
  async getAllWorkflows(options: {
    limit?: number
    offset?: number
    status?: string
    documentType?: string
  } = {}): Promise<DocumentWorkflow[]> {
    const { limit = 50, offset = 0, status, documentType } = options
    
    let query = 'SELECT * FROM document_workflows WHERE 1=1'
    const params: any[] = []
    
    if (status) {
      query += ' AND status = ?'
      params.push(status)
    }
    
    if (documentType) {
      query += ' AND JSON_EXTRACT(metadata, "$.documentType") = ?'
      params.push(documentType)
    }
    
    query += ' ORDER BY started_at DESC LIMIT ? OFFSET ?'
    params.push(limit, offset)
    
    try {
      const results = await this.databaseService.query(query, params)
      return results.map(row => this.parseWorkflowFromDatabase(row))
    } catch (error) {
      console.error('Failed to get workflows:', error)
      return []
    }
  }

  /**
   * Get workflow analytics
   */
  async getAnalytics(): Promise<WorkflowAnalytics> {
    try {
      // Get total workflows
      const totalResult = await this.databaseService.query(
        'SELECT COUNT(*) as total FROM document_workflows'
      )
      const totalWorkflows = totalResult[0]?.total || 0

      // Get completed workflows
      const completedResult = await this.databaseService.query(
        'SELECT COUNT(*) as completed FROM document_workflows WHERE status = "completed"'
      )
      const completedWorkflows = completedResult[0]?.completed || 0

      // Get average completion time
      const avgTimeResult = await this.databaseService.query(`
        SELECT AVG(
          CASE 
            WHEN completed_at IS NOT NULL 
            THEN (julianday(completed_at) - julianday(started_at)) * 24 * 60 * 60 * 1000
            ELSE NULL 
          END
        ) as avg_time
        FROM document_workflows 
        WHERE status = "completed"
      `)
      const averageCompletionTime = avgTimeResult[0]?.avg_time || 0

      // Get step completion rates
      const stepStatsResult = await this.databaseService.query(`
        SELECT 
          JSON_EXTRACT(value, '$.id') as step_id,
          JSON_EXTRACT(value, '$.status') as status,
          COUNT(*) as count
        FROM document_workflows, JSON_EACH(steps)
        GROUP BY step_id, status
      `)

      const stepCompletionRates = new Map()
      const errorRates = new Map()

      stepStatsResult.forEach((row: any) => {
        const stepId = row.step_id
        const status = row.status
        const count = row.count

        if (!stepCompletionRates.has(stepId)) {
          stepCompletionRates.set(stepId, { completed: 0, total: 0 })
        }

        const stepStats = stepCompletionRates.get(stepId)
        stepStats.total += count

        if (status === 'completed') {
          stepStats.completed += count
        } else if (status === 'error') {
          errorRates.set(stepId, (errorRates.get(stepId) || 0) + count)
        }
      })

      return {
        totalWorkflows,
        completedWorkflows,
        averageCompletionTime,
        stepCompletionRates,
        errorRates
      }
    } catch (error) {
      console.error('Failed to get analytics:', error)
      return {
        totalWorkflows: 0,
        completedWorkflows: 0,
        averageCompletionTime: 0,
        stepCompletionRates: new Map(),
        errorRates: new Map()
      }
    }
  }

  /**
   * Generate workflow report
   */
  async generateWorkflowReport(workflowId: string): Promise<WorkflowReport> {
    const workflow = await this.getWorkflow(workflowId)
    if (!workflow) throw new Error('Workflow not found')

    const completedSteps = workflow.steps.filter(s => s.status === 'completed')
    const totalTime = workflow.completedAt 
      ? workflow.completedAt.getTime() - workflow.startedAt.getTime()
      : Date.now() - workflow.startedAt.getTime()

    return {
      workflowId: workflow.id,
      documentType: workflow.metadata.documentType,
      status: workflow.status,
      completionRate: completedSteps.length / workflow.steps.length,
      totalTime,
      stepBreakdown: workflow.steps.map(step => ({
        stepId: step.id,
        name: step.name,
        status: step.status,
        timeSpent: step.completedAt 
          ? step.completedAt.getTime() - workflow.startedAt.getTime()
          : null
      })),
      userActions: workflow.metadata.userActions.length,
      customizations: workflow.metadata.customizations.length,
      versions: workflow.metadata.versions.length,
      validationStatus: workflow.metadata.validationResults?.status || 'unknown'
    }
  }

  /**
   * Export workflow
   */
  async exportWorkflow(workflowId: string, format: string = 'json'): Promise<WorkflowExport> {
    const workflow = await this.getWorkflow(workflowId)
    if (!workflow) throw new Error('Workflow not found')

    return {
      workflow,
      exportedAt: new Date(),
      format,
      size: JSON.stringify(workflow).length
    }
  }

  /**
   * Save document from workflow
   */
  async saveDocument(workflowId: string, document: any, saveAsTemplate: boolean = false): Promise<any> {
    const workflow = await this.getWorkflow(workflowId)
    if (!workflow) throw new Error('Workflow not found')

    // Save document to database
    const savedDocument = {
      ...document,
      id: document.id || `doc_${Date.now()}`,
      savedAt: new Date(),
      isTemplate: saveAsTemplate,
      workflowId
    }

    await this.databaseService.query(`
      INSERT OR REPLACE INTO saved_documents 
      (id, title, type, data, is_template, workflow_id, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      savedDocument.id,
      savedDocument.title,
      savedDocument.type,
      JSON.stringify(savedDocument),
      saveAsTemplate ? 1 : 0,
      workflowId,
      new Date().toISOString(),
      new Date().toISOString()
    ])

    // Update workflow
    await this.updateWorkflowStep(workflowId, 'save', 'completed', { documentId: savedDocument.id })

    return savedDocument
  }

  /**
   * Share document from workflow
   */
  async shareDocument(workflowId: string, shareOptions: any = {}): Promise<any> {
    const workflow = await this.getWorkflow(workflowId)
    if (!workflow) throw new Error('Workflow not found')

    // Generate share data
    const shareData = {
      shareId: `share_${Date.now()}`,
      workflowId,
      url: `${process.env.BASE_URL || 'http://localhost:3000'}/shared/${workflowId}`,
      expiresAt: shareOptions.expiresAt || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      permissions: shareOptions.permissions || ['view'],
      createdAt: new Date()
    }

    // Save share record
    await this.databaseService.query(`
      INSERT INTO document_shares 
      (id, workflow_id, url, expires_at, permissions, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [
      shareData.shareId,
      workflowId,
      shareData.url,
      shareData.expiresAt.toISOString(),
      JSON.stringify(shareData.permissions),
      shareData.createdAt.toISOString()
    ])

    // Update workflow
    await this.updateWorkflowStep(workflowId, 'share', 'completed', { shareId: shareData.shareId })

    return shareData
  }

  /**
   * Clean up old workflows
   */
  async cleanupWorkflows(olderThanDays: number = 30): Promise<number> {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays)

    try {
      const result = await this.databaseService.query(`
        DELETE FROM document_workflows 
        WHERE status = 'completed' 
        AND completed_at < ?
      `, [cutoffDate.toISOString()])

      return result.changes || 0
    } catch (error) {
      console.error('Failed to cleanup workflows:', error)
      return 0
    }
  }

  /**
   * Initialize database tables
   */
  async initializeTables(): Promise<void> {
    try {
      // Create workflows table
      await this.databaseService.query(`
        CREATE TABLE IF NOT EXISTS document_workflows (
          id TEXT PRIMARY KEY,
          document_id TEXT NOT NULL,
          status TEXT NOT NULL,
          current_step TEXT NOT NULL,
          steps TEXT NOT NULL,
          started_at TEXT NOT NULL,
          completed_at TEXT,
          metadata TEXT NOT NULL
        )
      `)

      // Create saved documents table
      await this.databaseService.query(`
        CREATE TABLE IF NOT EXISTS saved_documents (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          type TEXT NOT NULL,
          data TEXT NOT NULL,
          is_template INTEGER DEFAULT 0,
          workflow_id TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          FOREIGN KEY (workflow_id) REFERENCES document_workflows (id)
        )
      `)

      // Create document shares table
      await this.databaseService.query(`
        CREATE TABLE IF NOT EXISTS document_shares (
          id TEXT PRIMARY KEY,
          workflow_id TEXT NOT NULL,
          url TEXT NOT NULL,
          expires_at TEXT NOT NULL,
          permissions TEXT NOT NULL,
          created_at TEXT NOT NULL,
          FOREIGN KEY (workflow_id) REFERENCES document_workflows (id)
        )
      `)

      // Create indexes
      await this.databaseService.query(`
        CREATE INDEX IF NOT EXISTS idx_workflows_status 
        ON document_workflows (status)
      `)

      await this.databaseService.query(`
        CREATE INDEX IF NOT EXISTS idx_workflows_started_at 
        ON document_workflows (started_at)
      `)

      await this.databaseService.query(`
        CREATE INDEX IF NOT EXISTS idx_documents_type 
        ON saved_documents (type)
      `)

      await this.databaseService.query(`
        CREATE INDEX IF NOT EXISTS idx_documents_template 
        ON saved_documents (is_template)
      `)

    } catch (error) {
      console.error('Failed to initialize workflow tables:', error)
      throw error
    }
  }

  private async saveWorkflowToDatabase(workflow: DocumentWorkflow): Promise<void> {
    try {
      await this.databaseService.query(`
        INSERT OR REPLACE INTO document_workflows 
        (id, document_id, status, current_step, steps, started_at, completed_at, metadata)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        workflow.id,
        workflow.documentId,
        workflow.status,
        workflow.currentStep,
        JSON.stringify(workflow.steps),
        workflow.startedAt.toISOString(),
        workflow.completedAt?.toISOString() || null,
        JSON.stringify(workflow.metadata)
      ])
    } catch (error) {
      console.error('Failed to save workflow to database:', error)
      throw error
    }
  }

  private parseWorkflowFromDatabase(row: any): DocumentWorkflow {
    return {
      id: row.id,
      documentId: row.document_id,
      status: row.status,
      currentStep: row.current_step,
      steps: JSON.parse(row.steps),
      startedAt: new Date(row.started_at),
      completedAt: row.completed_at ? new Date(row.completed_at) : undefined,
      metadata: JSON.parse(row.metadata)
    }
  }
}

// Types (matching frontend types)
export interface DocumentWorkflow {
  id: string
  documentId: string
  status: 'in_progress' | 'completed' | 'error' | 'cancelled'
  currentStep: string
  steps: WorkflowStep[]
  startedAt: Date
  completedAt?: Date
  metadata: WorkflowMetadata
}

export interface WorkflowStep {
  id: string
  name: string
  status: WorkflowStepStatus
  completedAt?: Date
  error?: string
}

export type WorkflowStepStatus = 'pending' | 'in_progress' | 'completed' | 'error' | 'skipped'

export interface WorkflowMetadata {
  documentType: string
  industry: string
  complexity: string
  userActions: UserAction[]
  validationResults: ValidationResults | null
  customizations: DocumentCustomization[]
  versions: DocumentVersion[]
}

export interface UserAction {
  id: string
  type: 'validation' | 'customization' | 'edit' | 'save' | 'share' | 'version_created'
  timestamp: Date
  details: any
}

export interface WorkflowAnalytics {
  totalWorkflows: number
  completedWorkflows: number
  averageCompletionTime: number
  stepCompletionRates: Map<string, { completed: number; total: number }>
  errorRates: Map<string, number>
}

export interface WorkflowExport {
  workflow: DocumentWorkflow
  exportedAt: Date
  format: string
  size: number
}

export interface WorkflowReport {
  workflowId: string
  documentType: string
  status: string
  completionRate: number
  totalTime: number
  stepBreakdown: Array<{
    stepId: string
    name: string
    status: string
    timeSpent: number | null
  }>
  userActions: number
  customizations: number
  versions: number
  validationStatus: string
}

export interface GeneratedDocument {
  id: string
  title: string
  type: string
  structure: any
  formulas: any
  grid: any
  confidence: number
  processingTime: number
  createdAt: Date
  updatedAt: Date
  version: number
  isTemplate: boolean
  tags: string[]
  metadata: DocumentMetadata
}

export interface DocumentMetadata {
  industry: string
  complexity: 'basic' | 'intermediate' | 'advanced'
  lineItemCount: number
  formulaCount: number
  validationStatus: 'valid' | 'warning' | 'error'
  customizations: DocumentCustomization[]
}

export interface DocumentCustomization {
  id: string
  type: 'line_item_added' | 'formula_modified' | 'structure_changed'
  description: string
  timestamp: Date
  userId?: string
}

export interface ValidationResults {
  status: 'valid' | 'warning' | 'error'
  errors: string[]
  warnings: string[]
  suggestions: string[]
}

export interface DocumentVersion {
  id: string
  title: string
  version: number
  createdAt: Date
  updatedAt: Date
  author?: string
  changeLog: any[]
  tags: string[]
  notes: string
  isSnapshot: boolean
  parentVersionId?: string
  metadata: any
}