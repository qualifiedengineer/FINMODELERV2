// Error recovery and data repair system

import { FinancialModel, DataEntry, LineItem, ValidationResult } from '@/types/financial'
import { errorHandler, ErrorType, FinancialError, RecoverySuggestion } from './errorHandling'
import { ValidationUtils } from './validation'
import { logger } from './logger'

export interface RecoveryResult {
  success: boolean
  recoveredData?: any
  appliedFixes: string[]
  remainingErrors: FinancialError[]
  warnings: string[]
}

export interface BackupData {
  id: string
  modelId: string
  timestamp: Date
  data: any
  version: number
  checksum: string
}

export class ErrorRecoveryService {
  private static instance: ErrorRecoveryService
  private backups: Map<string, BackupData[]> = new Map()
  private maxBackupsPerModel = 10

  static getInstance(): ErrorRecoveryService {
    if (!ErrorRecoveryService.instance) {
      ErrorRecoveryService.instance = new ErrorRecoveryService()
    }
    return ErrorRecoveryService.instance
  }

  // Auto-recovery for common errors
  async autoRecover(error: FinancialError, context: any = {}): Promise<RecoveryResult> {
    const timerId = logger.time('ERROR_RECOVERY', `auto_recover_${error.type}`)
    
    try {
      logger.info('ERROR_RECOVERY', `Attempting auto-recovery for ${error.type}`, {
        errorId: error.id,
        errorType: error.type,
        context
      })

      let result: RecoveryResult

      switch (error.type) {
        case ErrorType.DIVISION_BY_ZERO:
          result = await this.recoverDivisionByZero(error, context)
          break
        case ErrorType.MISSING_DEPENDENCY:
          result = await this.recoverMissingDependency(error, context)
          break
        case ErrorType.SUSPICIOUS_VALUE:
          result = await this.recoverSuspiciousValue(error, context)
          break
        case ErrorType.CORRUPTED_MODEL:
          result = await this.recoverCorruptedModel(error, context)
          break
        case ErrorType.INVALID_DATA_TYPE:
          result = await this.recoverInvalidDataType(error, context)
          break
        case ErrorType.MISSING_DATA:
          result = await this.recoverMissingData(error, context)
          break
        default:
          result = {
            success: false,
            appliedFixes: [],
            remainingErrors: [error],
            warnings: [`No auto-recovery available for error type: ${error.type}`]
          }
      }

      logger.timeEnd(timerId, {
        success: result.success,
        appliedFixes: result.appliedFixes.length,
        remainingErrors: result.remainingErrors.length
      })

      return result

    } catch (recoveryError) {
      logger.error('ERROR_RECOVERY', 'Auto-recovery failed', {
        originalError: error,
        recoveryError: recoveryError instanceof Error ? recoveryError.message : 'Unknown error'
      }, recoveryError instanceof Error ? recoveryError : undefined)

      logger.timeEnd(timerId, { success: false, error: true })

      return {
        success: false,
        appliedFixes: [],
        remainingErrors: [error],
        warnings: [`Recovery failed: ${recoveryError instanceof Error ? recoveryError.message : 'Unknown error'}`]
      }
    }
  }

  // Apply recovery suggestions
  async applySuggestion(
    suggestion: RecoverySuggestion,
    error: FinancialError,
    context: any = {}
  ): Promise<RecoveryResult> {
    const timerId = logger.time('ERROR_RECOVERY', `apply_suggestion_${suggestion.action}`)

    try {
      logger.info('ERROR_RECOVERY', `Applying recovery suggestion: ${suggestion.title}`, {
        suggestionId: suggestion.id,
        errorId: error.id,
        action: suggestion.action,
        confidence: suggestion.confidence
      })

      let result: RecoveryResult

      switch (suggestion.action) {
        case 'auto_fix':
          result = await this.applyAutoFix(suggestion, error, context)
          break
        case 'user_input':
          result = await this.requestUserInput(suggestion, error, context)
          break
        case 'manual_review':
          result = await this.flagForManualReview(suggestion, error, context)
          break
        case 'ignore':
          result = await this.ignoreError(suggestion, error, context)
          break
        default:
          throw new Error(`Unknown suggestion action: ${suggestion.action}`)
      }

      logger.timeEnd(timerId, {
        success: result.success,
        appliedFixes: result.appliedFixes.length
      })

      return result

    } catch (error) {
      logger.error('ERROR_RECOVERY', 'Failed to apply suggestion', {
        suggestionId: suggestion.id,
        error: error instanceof Error ? error.message : 'Unknown error'
      }, error instanceof Error ? error : undefined)

      logger.timeEnd(timerId, { success: false, error: true })

      return {
        success: false,
        appliedFixes: [],
        remainingErrors: [error],
        warnings: [`Failed to apply suggestion: ${error instanceof Error ? error.message : 'Unknown error'}`]
      }
    }
  }

  // Backup and restore functionality
  createBackup(modelId: string, data: any): string {
    const backup: BackupData = {
      id: this.generateBackupId(),
      modelId,
      timestamp: new Date(),
      data: JSON.parse(JSON.stringify(data)), // Deep clone
      version: this.getNextVersion(modelId),
      checksum: this.calculateChecksum(data)
    }

    if (!this.backups.has(modelId)) {
      this.backups.set(modelId, [])
    }

    const modelBackups = this.backups.get(modelId)!
    modelBackups.push(backup)

    // Maintain backup limit
    if (modelBackups.length > this.maxBackupsPerModel) {
      modelBackups.shift() // Remove oldest backup
    }

    logger.info('ERROR_RECOVERY', 'Backup created', {
      backupId: backup.id,
      modelId,
      version: backup.version,
      checksum: backup.checksum
    })

    return backup.id
  }

  async restoreFromBackup(modelId: string, backupId?: string): Promise<RecoveryResult> {
    const modelBackups = this.backups.get(modelId)
    if (!modelBackups || modelBackups.length === 0) {
      return {
        success: false,
        appliedFixes: [],
        remainingErrors: [],
        warnings: ['No backups available for this model']
      }
    }

    let backup: BackupData
    if (backupId) {
      const foundBackup = modelBackups.find(b => b.id === backupId)
      if (!foundBackup) {
        return {
          success: false,
          appliedFixes: [],
          remainingErrors: [],
          warnings: [`Backup ${backupId} not found`]
        }
      }
      backup = foundBackup
    } else {
      // Use most recent backup
      backup = modelBackups[modelBackups.length - 1]
    }

    // Verify backup integrity
    const currentChecksum = this.calculateChecksum(backup.data)
    if (currentChecksum !== backup.checksum) {
      logger.warn('ERROR_RECOVERY', 'Backup checksum mismatch', {
        backupId: backup.id,
        expectedChecksum: backup.checksum,
        actualChecksum: currentChecksum
      })
      
      return {
        success: false,
        appliedFixes: [],
        remainingErrors: [],
        warnings: ['Backup data appears to be corrupted']
      }
    }

    logger.info('ERROR_RECOVERY', 'Restored from backup', {
      backupId: backup.id,
      modelId,
      version: backup.version,
      timestamp: backup.timestamp
    })

    return {
      success: true,
      recoveredData: backup.data,
      appliedFixes: [`Restored from backup ${backup.id} (version ${backup.version})`],
      remainingErrors: [],
      warnings: []
    }
  }

  // Specific recovery methods
  private async recoverDivisionByZero(error: FinancialError, context: any): Promise<RecoveryResult> {
    const appliedFixes: string[] = []
    const warnings: string[] = []

    // Try to find a reasonable default value
    let recoveredValue = 0

    if (context.numerator !== undefined) {
      if (context.numerator > 0) {
        recoveredValue = Infinity
        appliedFixes.push('Replaced division by zero with positive infinity')
      } else if (context.numerator < 0) {
        recoveredValue = -Infinity
        appliedFixes.push('Replaced division by zero with negative infinity')
      } else {
        recoveredValue = NaN
        appliedFixes.push('Replaced 0/0 with NaN')
      }
    }

    warnings.push('Division by zero was handled automatically. Please verify the result is appropriate.')

    return {
      success: true,
      recoveredData: { value: recoveredValue },
      appliedFixes,
      remainingErrors: [],
      warnings
    }
  }

  private async recoverMissingDependency(error: FinancialError, context: any): Promise<RecoveryResult> {
    const appliedFixes: string[] = []
    const warnings: string[] = []

    // Try to estimate missing value based on similar line items or historical data
    let estimatedValue = 0

    if (context.historicalData && context.historicalData.length > 0) {
      // Use historical average
      estimatedValue = context.historicalData.reduce((a: number, b: number) => a + b, 0) / context.historicalData.length
      appliedFixes.push(`Estimated missing value using historical average: ${estimatedValue}`)
    } else if (context.similarLineItems && context.similarLineItems.length > 0) {
      // Use average of similar line items
      estimatedValue = context.similarLineItems.reduce((a: number, b: number) => a + b, 0) / context.similarLineItems.length
      appliedFixes.push(`Estimated missing value using similar line items: ${estimatedValue}`)
    } else {
      // Use zero as fallback
      appliedFixes.push('Used zero as default value for missing dependency')
    }

    warnings.push('Missing dependency was estimated. Please provide actual value when available.')

    return {
      success: true,
      recoveredData: { 
        dependency: context.dependency,
        estimatedValue 
      },
      appliedFixes,
      remainingErrors: [],
      warnings
    }
  }

  private async recoverSuspiciousValue(error: FinancialError, context: any): Promise<RecoveryResult> {
    const appliedFixes: string[] = []
    const warnings: string[] = []

    // For suspicious values, we typically don't auto-fix but flag for review
    warnings.push('Suspicious value detected. Please verify this value is correct.')
    warnings.push('Consider checking source documents or calculation logic.')

    // If historical data is available, suggest the historical average as an alternative
    if (context.historicalData && context.historicalData.length > 0) {
      const historicalAverage = context.historicalData.reduce((a: number, b: number) => a + b, 0) / context.historicalData.length
      warnings.push(`Historical average for comparison: ${historicalAverage}`)
    }

    return {
      success: true,
      recoveredData: { 
        flaggedForReview: true,
        originalValue: context.value,
        suspicionReason: 'Value significantly different from historical data'
      },
      appliedFixes,
      remainingErrors: [],
      warnings
    }
  }

  private async recoverCorruptedModel(error: FinancialError, context: any): Promise<RecoveryResult> {
    const modelId = context.modelId
    if (!modelId) {
      return {
        success: false,
        appliedFixes: [],
        remainingErrors: [error],
        warnings: ['Cannot recover corrupted model: no model ID provided']
      }
    }

    // Try to restore from backup
    const restoreResult = await this.restoreFromBackup(modelId)
    if (restoreResult.success) {
      return {
        ...restoreResult,
        appliedFixes: [...(restoreResult.appliedFixes || []), 'Recovered corrupted model from backup']
      }
    }

    // If no backup available, try to repair what we can
    const appliedFixes: string[] = []
    const warnings: string[] = []

    if (context.model) {
      const model = context.model as FinancialModel
      const repairedModel = await this.repairModelStructure(model)
      
      if (repairedModel) {
        appliedFixes.push('Repaired model structure')
        return {
          success: true,
          recoveredData: repairedModel,
          appliedFixes,
          remainingErrors: [],
          warnings: ['Model was partially repaired. Some data may be lost.']
        }
      }
    }

    return {
      success: false,
      appliedFixes,
      remainingErrors: [error],
      warnings: ['Could not recover corrupted model. Manual intervention required.']
    }
  }

  private async recoverInvalidDataType(error: FinancialError, context: any): Promise<RecoveryResult> {
    const appliedFixes: string[] = []
    const warnings: string[] = []

    let recoveredValue: number | null = null

    if (context.value !== undefined) {
      const value = context.value

      // Try to convert to number
      if (typeof value === 'string') {
        // Remove common formatting characters
        const cleanValue = value.replace(/[$,\s%]/g, '')
        const numValue = parseFloat(cleanValue)
        
        if (!isNaN(numValue) && isFinite(numValue)) {
          recoveredValue = numValue
          appliedFixes.push(`Converted string "${value}" to number ${numValue}`)
        }
      } else if (typeof value === 'boolean') {
        recoveredValue = value ? 1 : 0
        appliedFixes.push(`Converted boolean ${value} to number ${recoveredValue}`)
      }
    }

    if (recoveredValue === null) {
      recoveredValue = 0
      appliedFixes.push('Used zero as default value for invalid data type')
      warnings.push('Could not convert invalid data type. Used zero as default.')
    }

    return {
      success: true,
      recoveredData: { value: recoveredValue },
      appliedFixes,
      remainingErrors: [],
      warnings
    }
  }

  private async recoverMissingData(error: FinancialError, context: any): Promise<RecoveryResult> {
    const appliedFixes: string[] = []
    const warnings: string[] = []

    // For missing required data, we can't auto-fix but can provide guidance
    warnings.push('Required data is missing. Please provide a value to continue.')
    
    if (context.lineItemName) {
      warnings.push(`Missing data for: ${context.lineItemName}`)
    }
    
    if (context.periodId) {
      warnings.push(`Period: ${context.periodId}`)
    }

    return {
      success: false, // Can't auto-fix missing required data
      recoveredData: { requiresUserInput: true },
      appliedFixes,
      remainingErrors: [error],
      warnings
    }
  }

  // Recovery action implementations
  private async applyAutoFix(suggestion: RecoverySuggestion, error: FinancialError, context: any): Promise<RecoveryResult> {
    // Apply the auto-fix based on suggestion parameters
    const appliedFixes: string[] = []
    
    if (suggestion.parameters?.defaultValue !== undefined) {
      appliedFixes.push(`Applied default value: ${suggestion.parameters.defaultValue}`)
      return {
        success: true,
        recoveredData: { value: suggestion.parameters.defaultValue },
        appliedFixes,
        remainingErrors: [],
        warnings: []
      }
    }

    if (suggestion.parameters?.historicalAverage !== undefined) {
      appliedFixes.push(`Applied historical average: ${suggestion.parameters.historicalAverage}`)
      return {
        success: true,
        recoveredData: { value: suggestion.parameters.historicalAverage },
        appliedFixes,
        remainingErrors: [],
        warnings: ['Value was estimated using historical data']
      }
    }

    return {
      success: false,
      appliedFixes,
      remainingErrors: [error],
      warnings: ['Auto-fix parameters not available']
    }
  }

  private async requestUserInput(suggestion: RecoverySuggestion, error: FinancialError, context: any): Promise<RecoveryResult> {
    // This would typically trigger a UI prompt for user input
    // For now, we just flag it as requiring user input
    return {
      success: false,
      recoveredData: { 
        requiresUserInput: true,
        field: suggestion.parameters?.field,
        suggestion: suggestion.description
      },
      appliedFixes: [],
      remainingErrors: [error],
      warnings: ['User input required to resolve this error']
    }
  }

  private async flagForManualReview(suggestion: RecoverySuggestion, error: FinancialError, context: any): Promise<RecoveryResult> {
    return {
      success: true,
      recoveredData: { 
        flaggedForReview: true,
        reviewReason: suggestion.description
      },
      appliedFixes: ['Flagged for manual review'],
      remainingErrors: [],
      warnings: [suggestion.description]
    }
  }

  private async ignoreError(suggestion: RecoverySuggestion, error: FinancialError, context: any): Promise<RecoveryResult> {
    return {
      success: true,
      recoveredData: { ignored: true },
      appliedFixes: ['Error ignored per user request'],
      remainingErrors: [],
      warnings: ['Error was ignored and may affect calculations']
    }
  }

  // Model repair utilities
  private async repairModelStructure(model: FinancialModel): Promise<FinancialModel | null> {
    try {
      const repairedModel = JSON.parse(JSON.stringify(model)) // Deep clone

      // Repair missing required fields
      if (!repairedModel.id) {
        repairedModel.id = `repaired_${Date.now()}`
      }

      if (!repairedModel.config) {
        repairedModel.config = {
          id: repairedModel.id,
          name: 'Repaired Model',
          timePeriod: 'YoY',
          outputType: 'Custom',
          periods: [],
          createdAt: new Date(),
          updatedAt: new Date(),
          version: 1
        }
      }

      if (!repairedModel.lineItems) {
        repairedModel.lineItems = []
      }

      if (!repairedModel.data) {
        repairedModel.data = []
      }

      // Remove orphaned data entries
      const validLineItemIds = new Set(repairedModel.lineItems.map((li: LineItem) => li.id))
      repairedModel.data = repairedModel.data.filter((entry: DataEntry) => 
        validLineItemIds.has(entry.lineItemId)
      )

      // Validate the repaired model
      const validation = ValidationUtils.validateModel(repairedModel, { validateIntegrity: true })
      
      if (validation.isValid || validation.errors.length < model.lineItems?.length) {
        return repairedModel
      }

      return null
    } catch (error) {
      logger.error('ERROR_RECOVERY', 'Failed to repair model structure', {
        modelId: model.id,
        error: error instanceof Error ? error.message : 'Unknown error'
      }, error instanceof Error ? error : undefined)
      
      return null
    }
  }

  // Utility methods
  private generateBackupId(): string {
    return `backup_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private getNextVersion(modelId: string): number {
    const modelBackups = this.backups.get(modelId)
    if (!modelBackups || modelBackups.length === 0) {
      return 1
    }
    return Math.max(...modelBackups.map(b => b.version)) + 1
  }

  private calculateChecksum(data: any): string {
    // Simple checksum calculation (in production, use a proper hash function)
    const str = JSON.stringify(data)
    let hash = 0
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // Convert to 32-bit integer
    }
    return hash.toString(16)
  }

  // Get available backups
  getBackups(modelId: string): BackupData[] {
    return this.backups.get(modelId) || []
  }

  // Clear old backups
  clearOldBackups(olderThanDays: number = 30): void {
    const cutoffDate = new Date(Date.now() - olderThanDays * 24 * 60 * 60 * 1000)
    
    this.backups.forEach((backups, modelId) => {
      const filteredBackups = backups.filter(backup => backup.timestamp >= cutoffDate)
      if (filteredBackups.length !== backups.length) {
        this.backups.set(modelId, filteredBackups)
        logger.info('ERROR_RECOVERY', 'Cleared old backups', {
          modelId,
          removedCount: backups.length - filteredBackups.length,
          remainingCount: filteredBackups.length
        })
      }
    })
  }
}

// Export singleton instance
export const errorRecovery = ErrorRecoveryService.getInstance()