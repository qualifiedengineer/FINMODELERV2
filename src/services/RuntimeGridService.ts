import { 
  FinancialGrid, 
  GridGenerationOptions, 
  GridGenerationResult, 
  GridApiResponse,
  TimeConfiguration,
  GridExportOptions,
  GridExportResult
} from '../types/grid'
import { WBSStructure } from '../types/wbs'
import { FormulaSet } from '../types/formula'

/**
 * Frontend service for runtime grid generation and management
 */
export class RuntimeGridService {
  private baseUrl: string

  constructor(baseUrl: string = '/api') {
    this.baseUrl = baseUrl
  }

  /**
   * Generate a financial grid from WBS structure and formulas
   */
  async generateGrid(
    structure: WBSStructure,
    formulas: FormulaSet,
    options: GridGenerationOptions
  ): Promise<GridGenerationResult> {
    try {
      const response = await fetch(`${this.baseUrl}/grid/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          structure,
          formulas,
          options
        })
      })

      const result: GridApiResponse<GridGenerationResult> = await response.json()

      if (!result.success) {
        throw new Error(result.error || 'Grid generation failed')
      }

      return result.data!
    } catch (error) {
      console.error('Grid generation failed:', error)
      throw error
    }
  }

  /**
   * Generate complete financial document (WBS + Formulas + Grid)
   */
  async generateCompleteDocument(request: {
    documentType: string
    industry: string
    complexity?: string
    timeConfiguration: TimeConfiguration
    context?: any
    preferences?: any
  }): Promise<{
    structure: WBSStructure
    formulas: FormulaSet
    grid: FinancialGrid
    metadata: any
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/grid/generate-complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(request)
      })

      const result: GridApiResponse<any> = await response.json()

      if (!result.success) {
        throw new Error(result.error || 'Complete document generation failed')
      }

      return result.data!
    } catch (error) {
      console.error('Complete document generation failed:', error)
      throw error
    }
  }

  /**
   * Update a cell value and recalculate dependencies
   */
  async updateCellValue(
    gridId: string,
    cellId: string,
    value: any,
    userId?: string
  ): Promise<{
    success: boolean
    updatedCells: string[]
    errors: string[]
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/grid/${gridId}/cell/${cellId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ value, userId })
      })

      const result: GridApiResponse<any> = await response.json()

      if (!result.success) {
        throw new Error(result.error || 'Cell update failed')
      }

      return result.data!
    } catch (error) {
      console.error('Cell update failed:', error)
      throw error
    }
  }

  /**
   * Export grid to various formats
   */
  async exportGrid(
    gridId: string,
    format: 'excel' | 'csv' | 'json' | 'pdf',
    options: GridExportOptions = {} as GridExportOptions
  ): Promise<GridExportResult> {
    try {
      const response = await fetch(`${this.baseUrl}/grid/${gridId}/export`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ format, options })
      })

      const result: GridApiResponse<any> = await response.json()

      if (!result.success) {
        throw new Error(result.error || 'Grid export failed')
      }

      return {
        success: true,
        data: result.data,
        filename: result.data.filename,
        format,
        downloadUrl: result.data.downloadUrl
      }
    } catch (error) {
      console.error('Grid export failed:', error)
      throw error
    }
  }

  /**
   * Save grid to database
   */
  async saveGrid(grid: FinancialGrid): Promise<string> {
    try {
      const response = await fetch(`${this.baseUrl}/grid/save`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ grid })
      })

      const result: GridApiResponse<{ gridId: string }> = await response.json()

      if (!result.success) {
        throw new Error(result.error || 'Grid save failed')
      }

      return result.data!.gridId
    } catch (error) {
      console.error('Grid save failed:', error)
      throw error
    }
  }

  /**
   * Load grid from database
   */
  async loadGrid(gridId: string): Promise<FinancialGrid> {
    try {
      const response = await fetch(`${this.baseUrl}/grid/${gridId}`)
      const result: GridApiResponse<FinancialGrid> = await response.json()

      if (!result.success) {
        throw new Error(result.error || 'Grid load failed')
      }

      return result.data!
    } catch (error) {
      console.error('Grid load failed:', error)
      throw error
    }
  }

  /**
   * Generate time configuration
   */
  async generateTimeConfiguration(
    scale: 'monthly' | 'quarterly' | 'annual',
    periods: number,
    startDate?: Date,
    fiscalYearStart?: number
  ): Promise<TimeConfiguration> {
    try {
      const response = await fetch(`${this.baseUrl}/grid/time-config`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          scale,
          periods,
          startDate: startDate?.toISOString(),
          fiscalYearStart
        })
      })

      const result: GridApiResponse<TimeConfiguration> = await response.json()

      if (!result.success) {
        throw new Error(result.error || 'Time configuration generation failed')
      }

      return result.data!
    } catch (error) {
      console.error('Time configuration generation failed:', error)
      throw error
    }
  }

  /**
   * Validate grid structure and formulas
   */
  async validateGrid(grid: FinancialGrid): Promise<{
    isValid: boolean
    errors: any[]
    warnings: any[]
    suggestions: any[]
    performance: any
  }> {
    try {
      const response = await fetch(`${this.baseUrl}/grid/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ grid })
      })

      const result: GridApiResponse<any> = await response.json()

      if (!result.success) {
        throw new Error(result.error || 'Grid validation failed')
      }

      return result.data!
    } catch (error) {
      console.error('Grid validation failed:', error)
      throw error
    }
  }

  /**
   * Get available grid templates
   */
  async getGridTemplates(filters?: {
    industry?: string
    documentType?: string
    complexity?: string
  }): Promise<any[]> {
    try {
      const params = new URLSearchParams()
      if (filters?.industry) params.append('industry', filters.industry)
      if (filters?.documentType) params.append('documentType', filters.documentType)
      if (filters?.complexity) params.append('complexity', filters.complexity)

      const response = await fetch(`${this.baseUrl}/grid/templates?${params}`)
      const result: GridApiResponse<{ templates: any[] }> = await response.json()

      if (!result.success) {
        throw new Error(result.error || 'Template loading failed')
      }

      return result.data!.templates
    } catch (error) {
      console.error('Template loading failed:', error)
      throw error
    }
  }

  /**
   * Create a default time configuration
   */
  createDefaultTimeConfiguration(
    scale: 'monthly' | 'quarterly' | 'annual' = 'annual',
    periods: number = 5
  ): TimeConfiguration {
    const startDate = new Date()
    const labels: string[] = ['TTM']
    
    switch (scale) {
      case 'monthly':
        for (let i = 0; i < periods; i++) {
          const date = new Date(startDate.getFullYear(), startDate.getMonth() + i)
          const month = date.toLocaleDateString('en-US', { month: 'short' })
          const year = date.getFullYear()
          labels.push(`${month} ${year}`)
        }
        break
        
      case 'quarterly':
        for (let i = 0; i < periods; i++) {
          const yearOffset = Math.floor(i / 4)
          const quarter = (i % 4) + 1
          labels.push(`Q${quarter} ${startDate.getFullYear() + yearOffset}`)
        }
        break
        
      case 'annual':
      default:
        for (let i = 0; i < periods; i++) {
          labels.push(`${startDate.getFullYear() + i}`)
        }
        break
    }
    
    const endDate = new Date(startDate)
    switch (scale) {
      case 'monthly':
        endDate.setMonth(endDate.getMonth() + periods)
        break
      case 'quarterly':
        endDate.setMonth(endDate.getMonth() + (periods * 3))
        break
      case 'annual':
        endDate.setFullYear(endDate.getFullYear() + periods)
        break
    }
    
    return {
      scale,
      periods,
      startDate,
      endDate,
      labels,
      fiscalYearStart: 1
    }
  }

  /**
   * Create default grid generation options
   */
  createDefaultGridOptions(
    timeConfiguration: TimeConfiguration,
    overrides: Partial<GridGenerationOptions> = {}
  ): GridGenerationOptions {
    return {
      timeConfiguration,
      includeMetadata: true,
      enableRealTimeCalculation: true,
      enableValidation: true,
      applyIndustryStandards: true,
      optimizeForPerformance: false,
      includeExampleData: true,
      customizations: [],
      ...overrides
    }
  }

  /**
   * Format cell value for display
   */
  formatCellValue(
    value: any,
    dataType: string,
    format?: any
  ): string {
    if (value === null || value === undefined) return ''

    switch (dataType) {
      case 'currency':
        if (typeof value === 'number') {
          return value.toLocaleString('en-US', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
          })
        }
        break
      case 'percentage':
        if (typeof value === 'number') {
          return `${value.toFixed(1)}%`
        }
        break
      case 'number':
        if (typeof value === 'number') {
          return value.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          })
        }
        break
      case 'date':
        if (value instanceof Date) {
          return value.toLocaleDateString('en-US')
        }
        break
    }

    return value.toString()
  }

  /**
   * Parse cell value from string input
   */
  parseCellValue(
    input: string,
    dataType: string
  ): any {
    if (!input || input.trim() === '') return null

    switch (dataType) {
      case 'currency':
      case 'number':
        // Remove commas and parse as number
        const numericValue = parseFloat(input.replace(/,/g, ''))
        return isNaN(numericValue) ? 0 : numericValue
      case 'percentage':
        // Remove % sign and parse as number
        const percentValue = parseFloat(input.replace(/%/g, ''))
        return isNaN(percentValue) ? 0 : percentValue
      case 'date':
        const dateValue = new Date(input)
        return isNaN(dateValue.getTime()) ? null : dateValue
      default:
        return input
    }
  }
}

// Export singleton instance
export const runtimeGridService = new RuntimeGridService()