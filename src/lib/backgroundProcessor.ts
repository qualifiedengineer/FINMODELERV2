import { FormulaEngine } from './formulaEngine'
import { calculationCache } from './calculationCache'
import { FinancialModel, LineItem, DataEntry, FormulaResult } from '@/types/financial'

export interface ProcessingTask {
  id: string
  type: 'calculation' | 'analysis' | 'validation'
  priority: 'low' | 'medium' | 'high'
  data: any
  createdAt: number
  estimatedDuration?: number
}

export interface ProcessingResult {
  taskId: string
  success: boolean
  result?: any
  error?: string
  duration: number
  completedAt: number
}

export interface ProcessorStats {
  totalTasks: number
  completedTasks: number
  failedTasks: number
  averageProcessingTime: number
  queueLength: number
  isProcessing: boolean
}

export class BackgroundProcessor {
  private queue: ProcessingTask[] = []
  private isProcessing = false
  private maxConcurrentTasks = 2
  private activeTasks = new Set<string>()
  private completedTasks: ProcessingResult[] = []
  private listeners = new Map<string, (result: ProcessingResult) => void>()
  private formulaEngine: FormulaEngine

  constructor() {
    this.formulaEngine = new FormulaEngine()
  }

  /**
   * Add a task to the processing queue
   */
  addTask(task: Omit<ProcessingTask, 'id' | 'createdAt'>): string {
    const taskId = `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    const fullTask: ProcessingTask = {
      ...task,
      id: taskId,
      createdAt: Date.now()
    }

    // Insert task based on priority
    const insertIndex = this.findInsertIndex(fullTask)
    this.queue.splice(insertIndex, 0, fullTask)

    // Start processing if not already running
    if (!this.isProcessing) {
      this.startProcessing()
    }

    return taskId
  }

  /**
   * Add a listener for task completion
   */
  onTaskComplete(taskId: string, callback: (result: ProcessingResult) => void): void {
    this.listeners.set(taskId, callback)
  }

  /**
   * Remove a task listener
   */
  removeTaskListener(taskId: string): void {
    this.listeners.delete(taskId)
  }

  /**
   * Cancel a pending task
   */
  cancelTask(taskId: string): boolean {
    const taskIndex = this.queue.findIndex(task => task.id === taskId)
    if (taskIndex !== -1) {
      this.queue.splice(taskIndex, 1)
      return true
    }
    return false
  }

  /**
   * Get current processor statistics
   */
  getStats(): ProcessorStats {
    const completedCount = this.completedTasks.length
    const failedCount = this.completedTasks.filter(t => !t.success).length
    const totalProcessingTime = this.completedTasks.reduce((sum, t) => sum + t.duration, 0)

    return {
      totalTasks: completedCount + this.queue.length + this.activeTasks.size,
      completedTasks: completedCount,
      failedTasks: failedCount,
      averageProcessingTime: completedCount > 0 ? totalProcessingTime / completedCount : 0,
      queueLength: this.queue.length,
      isProcessing: this.isProcessing
    }
  }

  /**
   * Process formula calculations in background
   */
  async processCalculations(
    model: FinancialModel,
    changedLineItems: string[] = []
  ): Promise<string> {
    return this.addTask({
      type: 'calculation',
      priority: 'high',
      data: { model, changedLineItems },
      estimatedDuration: this.estimateCalculationTime(model)
    })
  }

  /**
   * Process financial analysis in background
   */
  async processAnalysis(model: FinancialModel): Promise<string> {
    return this.addTask({
      type: 'analysis',
      priority: 'medium',
      data: { model },
      estimatedDuration: this.estimateAnalysisTime(model)
    })
  }

  /**
   * Process data validation in background
   */
  async processValidation(model: FinancialModel): Promise<string> {
    return this.addTask({
      type: 'validation',
      priority: 'low',
      data: { model },
      estimatedDuration: 1000 // 1 second estimate
    })
  }

  /**
   * Find the correct insertion index based on priority
   */
  private findInsertIndex(task: ProcessingTask): number {
    const priorityOrder = { high: 0, medium: 1, low: 2 }
    
    for (let i = 0; i < this.queue.length; i++) {
      if (priorityOrder[task.priority] < priorityOrder[this.queue[i].priority]) {
        return i
      }
    }
    
    return this.queue.length
  }

  /**
   * Start processing tasks from the queue
   */
  private async startProcessing(): Promise<void> {
    if (this.isProcessing) return
    
    this.isProcessing = true

    while (this.queue.length > 0 || this.activeTasks.size > 0) {
      // Start new tasks up to the concurrent limit
      while (this.queue.length > 0 && this.activeTasks.size < this.maxConcurrentTasks) {
        const task = this.queue.shift()!
        this.activeTasks.add(task.id)
        this.processTask(task)
      }

      // Wait a bit before checking again
      await new Promise(resolve => setTimeout(resolve, 100))
    }

    this.isProcessing = false
  }

  /**
   * Process a single task
   */
  private async processTask(task: ProcessingTask): Promise<void> {
    const startTime = Date.now()
    
    try {
      let result: any

      switch (task.type) {
        case 'calculation':
          result = await this.executeCalculationTask(task.data)
          break
        case 'analysis':
          result = await this.executeAnalysisTask(task.data)
          break
        case 'validation':
          result = await this.executeValidationTask(task.data)
          break
        default:
          throw new Error(`Unknown task type: ${task.type}`)
      }

      const processingResult: ProcessingResult = {
        taskId: task.id,
        success: true,
        result,
        duration: Date.now() - startTime,
        completedAt: Date.now()
      }

      this.completeTask(processingResult)

    } catch (error) {
      const processingResult: ProcessingResult = {
        taskId: task.id,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        duration: Date.now() - startTime,
        completedAt: Date.now()
      }

      this.completeTask(processingResult)
    }
  }

  /**
   * Complete a task and notify listeners
   */
  private completeTask(result: ProcessingResult): void {
    this.activeTasks.delete(result.taskId)
    this.completedTasks.push(result)

    // Keep only the last 100 completed tasks
    if (this.completedTasks.length > 100) {
      this.completedTasks.shift()
    }

    // Notify listener if exists
    const listener = this.listeners.get(result.taskId)
    if (listener) {
      listener(result)
      this.listeners.delete(result.taskId)
    }
  }

  /**
   * Execute calculation task
   */
  private async executeCalculationTask(data: {
    model: FinancialModel
    changedLineItems: string[]
  }): Promise<Record<string, FormulaResult>> {
    const { model, changedLineItems } = data
    const results: Record<string, FormulaResult> = {}

    // Set up formula engine with current data
    model.data.forEach(entry => {
      const lineItem = model.lineItems.find(item => item.id === entry.lineItemId)
      if (lineItem) {
        this.formulaEngine.setData(lineItem.name, entry.periodId, entry.value)
      }
    })

    // Get calculated line items that need updating
    const calculatedItems = model.lineItems.filter(item => 
      item.isCalculated && item.formula &&
      (changedLineItems.length === 0 || 
       changedLineItems.some(changed => item.dependencies.includes(changed)))
    )

    // Calculate in dependency order
    const calculationOrder = this.formulaEngine.getCalculationOrder(
      calculatedItems.map(item => item.name)
    )

    for (const lineItemName of calculationOrder) {
      const lineItem = model.lineItems.find(item => item.name === lineItemName)
      if (!lineItem?.formula) continue

      for (const period of model.config.periods) {
        const cacheKey = `${lineItem.id}_${period.id}`
        
        // Check cache first
        const cachedResult = calculationCache.get(
          lineItem.formula,
          lineItem.id,
          period.id,
          {}
        )

        if (cachedResult) {
          results[cacheKey] = cachedResult
          continue
        }

        // Calculate and cache result
        const result = this.formulaEngine.calculateFormula(
          lineItem.formula,
          lineItem.name,
          period.id
        )

        results[cacheKey] = result

        // Cache the result
        calculationCache.set(
          lineItem.formula,
          lineItem.id,
          period.id,
          {},
          result
        )

        // Update formula engine with calculated value
        if (result.isValid) {
          this.formulaEngine.setData(lineItem.name, period.id, result.value)
        }

        // Yield control periodically for long calculations
        if (Object.keys(results).length % 10 === 0) {
          await new Promise(resolve => setTimeout(resolve, 0))
        }
      }
    }

    return results
  }

  /**
   * Execute analysis task
   */
  private async executeAnalysisTask(data: { model: FinancialModel }): Promise<any> {
    const { model } = data
    
    // Simulate complex analysis processing
    await new Promise(resolve => setTimeout(resolve, 500))
    
    // This would contain actual analysis logic
    return {
      ratios: [],
      trends: [],
      insights: [],
      completedAt: Date.now()
    }
  }

  /**
   * Execute validation task
   */
  private async executeValidationTask(data: { model: FinancialModel }): Promise<any> {
    const { model } = data
    
    const warnings: any[] = []
    const errors: any[] = []

    // Validate data completeness
    model.lineItems.forEach(lineItem => {
      if (lineItem.isRequired) {
        const hasData = model.data.some(entry => 
          entry.lineItemId === lineItem.id && entry.value !== null
        )
        
        if (!hasData) {
          warnings.push({
            type: 'missing_data',
            message: `Required line item "${lineItem.displayName}" has no data`,
            lineItemId: lineItem.id
          })
        }
      }
    })

    // Validate formulas
    model.lineItems.forEach(lineItem => {
      if (lineItem.formula) {
        const validation = this.formulaEngine.validateFormula(lineItem.formula)
        if (!validation.isValid) {
          errors.push({
            type: 'formula_error',
            message: `Invalid formula in "${lineItem.displayName}": ${validation.errors.join(', ')}`,
            lineItemId: lineItem.id
          })
        }
      }
    })

    return { warnings, errors }
  }

  /**
   * Estimate calculation time based on model complexity
   */
  private estimateCalculationTime(model: FinancialModel): number {
    const calculatedItems = model.lineItems.filter(item => item.isCalculated).length
    const periods = model.config.periods.length
    const totalCalculations = calculatedItems * periods
    
    // Rough estimate: 10ms per calculation
    return Math.max(100, totalCalculations * 10)
  }

  /**
   * Estimate analysis time based on model size
   */
  private estimateAnalysisTime(model: FinancialModel): number {
    const dataPoints = model.data.length
    
    // Rough estimate: 1ms per data point + base time
    return Math.max(500, dataPoints * 1 + 1000)
  }
}

// Global background processor instance
export const backgroundProcessor = new BackgroundProcessor()