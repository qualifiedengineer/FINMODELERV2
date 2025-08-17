/**
 * Service for managing document generation workflow integration
 * Handles seamless transition from generation to editing with validation and customization
 */
export class DocumentWorkflowService {
  private static instance: DocumentWorkflowService
  private workflows: Map<string, DocumentWorkflow> = new Map()
  private analytics: WorkflowAnalytics = {
    totalWorkflows: 0,
    completedWorkflows: 0,
    averageCompletionTime: 0,
    stepCompletionRates: new Map(),
    errorRates: new Map()
  }

  private constructor() {}

  static getInstance(): DocumentWorkflowService {
    if (!DocumentWorkflowService.instance) {
      DocumentWorkflowService.instance = new DocumentWorkflowService()
    }
    return DocumentWorkflowService.instance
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

    this.workflows.set(workflow.id, workflow)
    this.analytics.totalWorkflows++
    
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
    const workflow = this.workflows.get(workflowId)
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
        this.analytics.completedWorkflows++
      }
    }

    // Track analytics
    this.updateStepAnalytics(stepId, status)
  }

  /**
   * Add validation results to workflow
   */
  async addValidationResults(workflowId: string, results: ValidationResults): Promise<void> {
    const workflow = this.workflows.get(workflowId)
    if (!workflow) throw new Error('Workflow not found')

    workflow.metadata.validationResults = results
    
    // Track user action
    workflow.metadata.userActions.push({
      id: `action_${Date.now()}`,
      type: 'validation',
      timestamp: new Date(),
      details: { status: results.status, errorCount: results.errors.length }
    })
  }

  /**
   * Add customization to workflow
   */
  async addCustomization(workflowId: string, customization: DocumentCustomization): Promise<void> {
    const workflow = this.workflows.get(workflowId)
    if (!workflow) throw new Error('Workflow not found')

    workflow.metadata.customizations.push(customization)
    
    // Track user action
    workflow.metadata.userActions.push({
      id: `action_${Date.now()}`,
      type: 'customization',
      timestamp: new Date(),
      details: customization
    })
  }

  /**
   * Create document version
   */
  async createVersion(workflowId: string, version: DocumentVersion): Promise<void> {
    const workflow = this.workflows.get(workflowId)
    if (!workflow) throw new Error('Workflow not found')

    workflow.metadata.versions.push(version)
    
    // Track user action
    workflow.metadata.userActions.push({
      id: `action_${Date.now()}`,
      type: 'version_created',
      timestamp: new Date(),
      details: { versionId: version.id, versionNumber: version.version }
    })
  }

  /**
   * Get workflow by ID
   */
  getWorkflow(workflowId: string): DocumentWorkflow | null {
    return this.workflows.get(workflowId) || null
  }

  /**
   * Get all workflows for analytics
   */
  getAllWorkflows(): DocumentWorkflow[] {
    return Array.from(this.workflows.values())
  }

  /**
   * Get workflow analytics
   */
  getAnalytics(): WorkflowAnalytics {
    return { ...this.analytics }
  }

  /**
   * Export workflow data
   */
  async exportWorkflow(workflowId: string): Promise<WorkflowExport> {
    const workflow = this.workflows.get(workflowId)
    if (!workflow) throw new Error('Workflow not found')

    return {
      workflow,
      exportedAt: new Date(),
      format: 'json',
      size: JSON.stringify(workflow).length
    }
  }

  /**
   * Generate workflow report
   */
  async generateWorkflowReport(workflowId: string): Promise<WorkflowReport> {
    const workflow = this.workflows.get(workflowId)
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
   * Clean up completed workflows (for memory management)
   */
  cleanupWorkflows(olderThanDays: number = 30): void {
    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays)

    for (const [id, workflow] of this.workflows.entries()) {
      if (workflow.status === 'completed' && workflow.completedAt && workflow.completedAt < cutoffDate) {
        this.workflows.delete(id)
      }
    }
  }

  private updateStepAnalytics(stepId: string, status: WorkflowStepStatus): void {
    if (!this.analytics.stepCompletionRates.has(stepId)) {
      this.analytics.stepCompletionRates.set(stepId, { completed: 0, total: 0 })
    }
    
    const stepStats = this.analytics.stepCompletionRates.get(stepId)!
    stepStats.total++
    
    if (status === 'completed') {
      stepStats.completed++
    } else if (status === 'error') {
      if (!this.analytics.errorRates.has(stepId)) {
        this.analytics.errorRates.set(stepId, 0)
      }
      this.analytics.errorRates.set(stepId, this.analytics.errorRates.get(stepId)! + 1)
    }
  }
}

// Types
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

// Re-export types from other components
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