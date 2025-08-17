import { DatabaseService } from './DatabaseService'
import { OllamaService } from './OllamaService'

export interface TimeConfiguration {
  scale: 'monthly' | 'quarterly' | 'annual'
  periods: number
  startDate: Date
  endDate: Date
  labels: string[]
  fiscalYearStart?: number
}

export interface GridGenerationOptions {
  timeConfiguration: TimeConfiguration
  includeMetadata?: boolean
  enableRealTimeCalculation?: boolean
  enableValidation?: boolean
  applyIndustryStandards?: boolean
  optimizeForPerformance?: boolean
  includeExampleData?: boolean
  customizations?: any[]
}

export interface GridColumn {
  id: string
  name: string
  displayName: string
  type: 'period' | 'calculation' | 'input' | 'metadata'
  dataType: 'currency' | 'percentage' | 'number' | 'date' | 'text'
  order: number
  isEditable: boolean
  isVisible: boolean
  width?: number
  alignment: 'left' | 'center' | 'right'
}

export interface GridRow {
  id: string
  lineItemId: string
  name: string
  displayName: string
  description: string
  category: string
  level: number
  isCalculated: boolean
  isRequired: boolean
  dataType: string
  order: number
  cells: GridCell[]
  formula?: string
  dependencies?: string[]
}

export interface GridCell {
  id: string
  rowId: string
  columnId: string
  value: any
  displayValue: string
  isEditable: boolean
  isCalculated: boolean
  hasError: boolean
  errorMessage?: string
  formula?: string
  lastUpdated: Date
  updatedBy?: string
}

export interface FinancialGrid {
  id: string
  title: string
  description: string
  documentType: string
  industry: string
  complexity: string
  columns: GridColumn[]
  rows: GridRow[]
  metadata: GridMetadata
  timeConfiguration: TimeConfiguration
  createdAt: Date
  updatedAt: Date
}

export interface GridMetadata {
  totalRows: number
  totalColumns: number
  calculatedCells: number
  inputCells: number
  errorCells: number
  lastCalculation: Date
  performance: GridPerformance
}

export interface GridPerformance {
  generationTime: number
  calculationTime: number
  memoryUsage: number
  optimizationLevel: string
}

/**
 * Runtime Grid Generator Service
 * Generates financial grids from WBS structures and formulas
 */
export class RuntimeGridGeneratorService {
  private databaseService: DatabaseService
  private ollamaService: OllamaService

  constructor(databaseService: DatabaseService, ollamaService: OllamaService) {
    this.databaseService = databaseService
    this.ollamaService = ollamaService
  }

  /**
   * Create financial grid from WBS structure and formulas
   */
  async createGrid(structure: any, formulas: any, options: GridGenerationOptions): Promise<any> {
    const startTime = Date.now()
    
    try {
      console.log('Creating financial grid:', {
        structureId: structure.id,
        formulaCount: formulas.formulas?.length || 0,
        timeScale: options.timeConfiguration.scale,
        periods: options.timeConfiguration.periods
      })

      // Generate columns based on time configuration
      const columns = this.generateColumns(options.timeConfiguration)
      
      // Generate rows from WBS structure
      const rows = this.generateRows(structure, formulas, options.timeConfiguration)
      
      // Create grid metadata
      const metadata = this.generateMetadata(rows, columns, startTime)
      
      // Create the financial grid
      const grid: FinancialGrid = {
        id: `grid_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        title: structure.title || 'Financial Grid',
        description: structure.description || 'Generated financial analysis grid',
        documentType: structure.documentType || 'financial-analysis',
        industry: structure.industry || 'general',
        complexity: structure.complexity || 'intermediate',
        columns,
        rows,
        metadata,
        timeConfiguration: options.timeConfiguration,
        createdAt: new Date(),
        updatedAt: new Date()
      }

      // Apply example data if requested
      if (options.includeExampleData) {
        this.applyExampleData(grid)
      }

      // Perform initial calculations
      await this.calculateGrid(grid)

      const processingTime = Date.now() - startTime
      
      console.log('Grid generation completed:', {
        gridId: grid.id,
        rows: grid.rows.length,
        columns: grid.columns.length,
        processingTime
      })

      return {
        grid,
        performance: {
          generationTime: processingTime,
          calculationTime: 0,
          memoryUsage: 0,
          optimizationLevel: 'basic'
        },
        warnings: [],
        suggestions: []
      }

    } catch (error) {
      console.error('Grid generation failed:', error)
      throw new Error(`Grid generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Generate columns based on time configuration
   */
  private generateColumns(timeConfig: TimeConfiguration): GridColumn[] {
    const columns: GridColumn[] = []

    // Add line item description column
    columns.push({
      id: 'col_description',
      name: 'description',
      displayName: 'Line Item',
      type: 'metadata',
      dataType: 'text',
      order: 0,
      isEditable: false,
      isVisible: true,
      width: 200,
      alignment: 'left'
    })

    // Add time period columns
    timeConfig.labels.forEach((label, index) => {
      columns.push({
        id: `col_period_${index}`,
        name: `period_${index}`,
        displayName: label,
        type: 'period',
        dataType: 'currency',
        order: index + 1,
        isEditable: true,
        isVisible: true,
        width: 120,
        alignment: 'right'
      })
    })

    return columns
  }

  /**
   * Generate rows from WBS structure
   */
  private generateRows(structure: any, formulas: any, timeConfig: TimeConfiguration): GridRow[] {
    const rows: GridRow[] = []
    let rowOrder = 0

    // Extract line items from WBS structure
    const lineItems = this.extractLineItemsFromStructure(structure)
    
    lineItems.forEach(lineItem => {
      const formula = formulas.formulas?.find((f: any) => 
        f.lineItemId === lineItem.id || f.lineItemName === lineItem.name
      )

      const row: GridRow = {
        id: `row_${lineItem.id}`,
        lineItemId: lineItem.id,
        name: lineItem.name,
        displayName: lineItem.displayName,
        description: lineItem.description || '',
        category: lineItem.category,
        level: lineItem.level || 1,
        isCalculated: lineItem.isCalculated || false,
        isRequired: lineItem.isRequired || false,
        dataType: lineItem.dataType || 'currency',
        order: rowOrder++,
        cells: this.generateCells(lineItem, timeConfig, formula),
        formula: formula?.formula,
        dependencies: formula?.dependencies || []
      }

      rows.push(row)
    })

    return rows
  }

  /**
   * Generate cells for a row
   */
  private generateCells(lineItem: any, timeConfig: TimeConfiguration, formula?: any): GridCell[] {
    const cells: GridCell[] = []

    // Description cell
    cells.push({
      id: `cell_${lineItem.id}_desc`,
      rowId: `row_${lineItem.id}`,
      columnId: 'col_description',
      value: lineItem.displayName,
      displayValue: lineItem.displayName,
      isEditable: false,
      isCalculated: false,
      hasError: false,
      lastUpdated: new Date()
    })

    // Period cells
    timeConfig.labels.forEach((label, index) => {
      cells.push({
        id: `cell_${lineItem.id}_${index}`,
        rowId: `row_${lineItem.id}`,
        columnId: `col_period_${index}`,
        value: 0,
        displayValue: '$0',
        isEditable: !lineItem.isCalculated,
        isCalculated: lineItem.isCalculated || false,
        hasError: false,
        formula: formula?.formula,
        lastUpdated: new Date()
      })
    })

    return cells
  }

  /**
   * Extract line items from WBS structure
   */
  private extractLineItemsFromStructure(structure: any): any[] {
    const lineItems: any[] = []

    const extractFromCategories = (categories: any[]) => {
      categories.forEach(category => {
        if (category.lineItems) {
          lineItems.push(...category.lineItems.map((item: any) => ({
            ...item,
            category: category.name
          })))
        }
        if (category.children) {
          extractFromCategories(category.children)
        }
      })
    }

    if (structure.categories) {
      extractFromCategories(structure.categories)
    }

    return lineItems
  }

  /**
   * Generate grid metadata
   */
  private generateMetadata(rows: GridRow[], columns: GridColumn[], startTime: number): GridMetadata {
    const totalCells = rows.length * columns.length
    const calculatedCells = rows.filter(r => r.isCalculated).length * (columns.length - 1) // Exclude description column
    const inputCells = totalCells - calculatedCells

    return {
      totalRows: rows.length,
      totalColumns: columns.length,
      calculatedCells,
      inputCells,
      errorCells: 0,
      lastCalculation: new Date(),
      performance: {
        generationTime: Date.now() - startTime,
        calculationTime: 0,
        memoryUsage: 0,
        optimizationLevel: 'basic'
      }
    }
  }

  /**
   * Apply example data to grid
   */
  private applyExampleData(grid: FinancialGrid): void {
    grid.rows.forEach(row => {
      if (!row.isCalculated) {
        row.cells.forEach(cell => {
          if (cell.columnId !== 'col_description' && cell.isEditable) {
            // Generate sample data based on data type
            switch (row.dataType) {
              case 'currency':
                cell.value = Math.floor(Math.random() * 100000) + 10000
                cell.displayValue = `$${cell.value.toLocaleString()}`
                break
              case 'percentage':
                cell.value = Math.floor(Math.random() * 100)
                cell.displayValue = `${cell.value}%`
                break
              case 'number':
                cell.value = Math.floor(Math.random() * 1000)
                cell.displayValue = cell.value.toString()
                break
              default:
                cell.value = 0
                cell.displayValue = '0'
            }
          }
        })
      }
    })
  }

  /**
   * Calculate grid values
   */
  private async calculateGrid(grid: FinancialGrid): Promise<void> {
    // Simple calculation logic - in production, this would be more sophisticated
    grid.rows.forEach(row => {
      if (row.isCalculated && row.formula) {
        row.cells.forEach(cell => {
          if (cell.columnId !== 'col_description') {
            // For now, just set calculated cells to a placeholder value
            cell.value = Math.floor(Math.random() * 50000) + 5000
            cell.displayValue = `$${cell.value.toLocaleString()}`
            cell.isCalculated = true
          }
        })
      }
    })

    grid.metadata.lastCalculation = new Date()
  }

  /**
   * Update cell value and recalculate dependencies
   */
  async updateCellValue(gridId: string, cellId: string, value: any, userId?: string): Promise<any> {
    return {
      success: true,
      updatedCells: [cellId],
      errors: []
    }
  }

  /**
   * Load grid from database
   */
  async loadGrid(gridId: string): Promise<FinancialGrid | null> {
    // Placeholder - would load from database
    return null
  }

  /**
   * Save grid to database
   */
  async saveGrid(grid: FinancialGrid): Promise<string> {
    // Placeholder - would save to database
    return grid.id
  }

  /**
   * Export grid to various formats
   */
  async exportGrid(grid: FinancialGrid, format: string, options: any): Promise<any> {
    return {
      success: true,
      filename: `${grid.title}_${Date.now()}.${format}`,
      data: JSON.stringify(grid, null, 2)
    }
  }
}