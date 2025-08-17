import React, { useState, useCallback, useEffect, useMemo } from 'react'
import { 
  Calculator, 
  Download, 
  Share2, 
  Settings, 
  Eye, 
  EyeOff, 
  RotateCcw,
  Save,
  AlertCircle,
  CheckCircle,
  Info,
  Loader2
} from 'lucide-react'
import { FinancialGrid, GridCell, GridRow, GridColumn } from '../types/grid'
import { RuntimeGridCell } from './RuntimeGridCell'
import { GridToolbar } from './GridToolbar'
import { GridValidationPanel } from './GridValidationPanel'
import { GridExportDialog } from './GridExportDialog'
import { GridSettingsPanel } from './GridSettingsPanel'

interface RuntimeGridProps {
  grid: FinancialGrid
  onGridUpdate?: (updatedGrid: FinancialGrid) => void
  onCellUpdate?: (cellId: string, value: any) => void
  onExport?: (format: string, options: any) => void
  onSave?: (grid: FinancialGrid) => void
  isReadOnly?: boolean
  showToolbar?: boolean
  showValidation?: boolean
  className?: string
}

interface CellUpdateResult {
  success: boolean
  updatedCells: string[]
  errors: string[]
}

/**
 * Runtime Financial Grid Component
 * Displays and manages dynamically generated financial grids with real-time calculations
 */
export function RuntimeGrid({
  grid: initialGrid,
  onGridUpdate,
  onCellUpdate,
  onExport,
  onSave,
  isReadOnly = false,
  showToolbar = true,
  showValidation = true,
  className = ''
}: RuntimeGridProps) {
  const [grid, setGrid] = useState<FinancialGrid>(initialGrid)
  const [selectedCells, setSelectedCells] = useState<Set<string>>(new Set())
  const [isCalculating, setIsCalculating] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showExportDialog, setShowExportDialog] = useState(false)
  const [showValidationPanel, setShowValidationPanel] = useState(false)
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)

  // Update grid when prop changes
  useEffect(() => {
    setGrid(initialGrid)
  }, [initialGrid])

  // Auto-save functionality
  useEffect(() => {
    if (hasUnsavedChanges && grid.configuration.autoSave && onSave) {
      const autoSaveTimer = setTimeout(() => {
        handleSave()
      }, grid.configuration.autoSaveInterval)

      return () => clearTimeout(autoSaveTimer)
    }
  }, [hasUnsavedChanges, grid.configuration.autoSave, grid.configuration.autoSaveInterval])

  // Memoized calculations for performance
  const gridStats = useMemo(() => {
    const totalCells = grid.rows.length * grid.columns.length
    const calculatedCells = grid.rows.reduce((count, row) => 
      count + row.cells.filter(cell => cell.isCalculated).length, 0
    )
    const errorCells = grid.rows.reduce((count, row) => 
      count + row.cells.filter(cell => cell.hasError).length, 0
    )
    const editableCells = grid.rows.reduce((count, row) => 
      count + row.cells.filter(cell => cell.isEditable && !cell.isLocked).length, 0
    )

    return {
      totalCells,
      calculatedCells,
      errorCells,
      editableCells,
      completeness: totalCells > 0 ? ((totalCells - errorCells) / totalCells) * 100 : 0
    }
  }, [grid.rows, grid.columns])

  // Handle cell value updates
  const handleCellUpdate = useCallback(async (cellId: string, newValue: any) => {
    if (isReadOnly) return

    setIsCalculating(true)
    setHasUnsavedChanges(true)

    try {
      // Find the cell and update it locally first for immediate feedback
      const updatedGrid = { ...grid }
      let cellFound = false

      for (const row of updatedGrid.rows) {
        const cell = row.cells.find(c => c.id === cellId)
        if (cell) {
          cell.value = newValue
          cell.formattedValue = formatCellValue(newValue, getCellColumn(cell.columnId), row)
          cell.lastModified = new Date()
          cellFound = true
          break
        }
      }

      if (!cellFound) {
        console.error('Cell not found:', cellId)
        return
      }

      // Update the grid state
      setGrid(updatedGrid)

      // Trigger external update handler if provided
      if (onCellUpdate) {
        await onCellUpdate(cellId, newValue)
      }

      // Recalculate dependent cells
      await recalculateDependentCells(cellId, updatedGrid)

      // Notify parent component
      if (onGridUpdate) {
        onGridUpdate(updatedGrid)
      }

    } catch (error) {
      console.error('Cell update failed:', error)
      // Revert the change on error
      setGrid(initialGrid)
    } finally {
      setIsCalculating(false)
    }
  }, [grid, isReadOnly, onCellUpdate, onGridUpdate, initialGrid])

  // Recalculate cells that depend on the updated cell
  const recalculateDependentCells = useCallback(async (updatedCellId: string, currentGrid: FinancialGrid) => {
    // Find the row and cell that was updated
    const updatedRow = currentGrid.rows.find(row => 
      row.cells.some(cell => cell.id === updatedCellId)
    )
    
    if (!updatedRow) return

    // Find cells that depend on this cell's line item
    const dependentCells: { row: GridRow; cell: GridCell }[] = []
    
    for (const row of currentGrid.rows) {
      for (const cell of row.cells) {
        if (cell.dependencies.includes(updatedRow.lineItemId)) {
          dependentCells.push({ row, cell })
        }
      }
    }

    // Recalculate dependent cells
    for (const { row, cell } of dependentCells) {
      if (cell.isCalculated && row.formula) {
        try {
          const newValue = await evaluateFormula(row.formula, row.lineItemId, currentGrid)
          cell.value = newValue
          cell.formattedValue = formatCellValue(newValue, getCellColumn(cell.columnId), row)
          cell.lastModified = new Date()
        } catch (error) {
          console.error(`Formula calculation failed for ${row.displayName}:`, error)
          cell.hasError = true
          cell.errorMessage = error.message
        }
      }
    }
  }, [])

  // Get column by ID
  const getCellColumn = useCallback((columnId: string): GridColumn => {
    return grid.columns.find(col => col.id === columnId) || grid.columns[0]
  }, [grid.columns])

  // Format cell value according to column format
  const formatCellValue = useCallback((value: any, column: GridColumn, row: GridRow): string => {
    if (value === null || value === undefined) return ''
    if (column.id === 'line_item') return value.toString()

    const dataType = row.metadata.dataType || column.dataType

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
    }

    return value.toString()
  }, [])

  // Simple formula evaluation (placeholder - would use proper expression parser in production)
  const evaluateFormula = useCallback(async (formula: string, lineItemId: string, currentGrid: FinancialGrid): Promise<number> => {
    // This is a simplified implementation
    // In production, you'd use a proper formula parser and evaluator
    return 0
  }, [])

  // Handle cell selection
  const handleCellSelect = useCallback((cellId: string, isMultiSelect: boolean = false) => {
    setSelectedCells(prev => {
      const newSelection = new Set(prev)
      
      if (isMultiSelect) {
        if (newSelection.has(cellId)) {
          newSelection.delete(cellId)
        } else {
          newSelection.add(cellId)
        }
      } else {
        newSelection.clear()
        newSelection.add(cellId)
      }
      
      return newSelection
    })
  }, [])

  // Handle save
  const handleSave = useCallback(async () => {
    if (onSave) {
      try {
        await onSave(grid)
        setLastSaved(new Date())
        setHasUnsavedChanges(false)
      } catch (error) {
        console.error('Save failed:', error)
      }
    }
  }, [grid, onSave])

  // Handle export
  const handleExport = useCallback(async (format: string, options: any) => {
    if (onExport) {
      try {
        await onExport(format, options)
      } catch (error) {
        console.error('Export failed:', error)
      }
    }
  }, [onExport])

  // Handle grid reset
  const handleReset = useCallback(() => {
    setGrid(initialGrid)
    setSelectedCells(new Set())
    setHasUnsavedChanges(false)
  }, [initialGrid])

  // Render validation status
  const renderValidationStatus = () => {
    const { validation } = grid
    const hasErrors = validation.errors.length > 0
    const hasWarnings = validation.warnings.length > 0

    if (hasErrors) {
      return (
        <div className="flex items-center gap-2 text-red-600">
          <AlertCircle className="w-4 h-4" />
          <span className="text-sm">{validation.errors.length} errors</span>
        </div>
      )
    }

    if (hasWarnings) {
      return (
        <div className="flex items-center gap-2 text-yellow-600">
          <AlertCircle className="w-4 h-4" />
          <span className="text-sm">{validation.warnings.length} warnings</span>
        </div>
      )
    }

    return (
      <div className="flex items-center gap-2 text-green-600">
        <CheckCircle className="w-4 h-4" />
        <span className="text-sm">Valid</span>
      </div>
    )
  }

  return (
    <div className={`runtime-grid ${className}`}>
      {/* Toolbar */}
      {showToolbar && (
        <GridToolbar
          grid={grid}
          onSave={handleSave}
          onExport={() => setShowExportDialog(true)}
          onSettings={() => setShowSettings(true)}
          onReset={handleReset}
          hasUnsavedChanges={hasUnsavedChanges}
          lastSaved={lastSaved}
          isReadOnly={isReadOnly}
        />
      )}

      {/* Grid Header */}
      <div className="bg-gray-50 border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div>
              <h3 className="font-semibold text-gray-900">{grid.title}</h3>
              <p className="text-sm text-gray-600">{grid.description}</p>
            </div>
            
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <span>{gridStats.totalCells} cells</span>
              <span>{gridStats.calculatedCells} calculated</span>
              <span>{gridStats.editableCells} editable</span>
              <span>{Math.round(gridStats.completeness)}% complete</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {isCalculating && (
              <div className="flex items-center gap-2 text-blue-600">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm">Calculating...</span>
              </div>
            )}
            
            {showValidation && renderValidationStatus()}
            
            <button
              onClick={() => setShowValidationPanel(!showValidationPanel)}
              className="p-2 text-gray-400 hover:text-gray-600 rounded"
              title="Toggle validation panel"
            >
              {showValidationPanel ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Validation Panel */}
      {showValidation && showValidationPanel && (
        <GridValidationPanel
          validation={grid.validation}
          onClose={() => setShowValidationPanel(false)}
        />
      )}

      {/* Grid Container */}
      <div className="grid-container overflow-auto" style={{ maxHeight: 'calc(100vh - 200px)' }}>
        <table className="w-full border-collapse">
          {/* Header */}
          <thead className="bg-white sticky top-0 z-10">
            <tr className="border-b border-gray-200">
              {grid.columns.map((column) => (
                <th
                  key={column.id}
                  className={`
                    px-4 py-3 font-medium text-gray-700 bg-gray-50 border-r border-gray-200
                    ${column.alignment === 'right' ? 'text-right' : 
                      column.alignment === 'center' ? 'text-center' : 'text-left'}
                  `}
                  style={{ width: column.width, minWidth: column.width }}
                >
                  {column.displayName}
                </th>
              ))}
            </tr>
          </thead>

          {/* Body */}
          <tbody className="bg-white">
            {grid.rows.map((row) => (
              <tr
                key={row.id}
                className={`
                  border-b border-gray-100 hover:bg-gray-50 transition-colors
                  ${row.isSection ? 'bg-blue-50 border-t-2 border-t-blue-200' : ''}
                  ${row.isTotal ? 'bg-gray-50 font-semibold' : ''}
                `}
              >
                {row.cells.map((cell) => (
                  <RuntimeGridCell
                    key={cell.id}
                    cell={cell}
                    row={row}
                    column={getCellColumn(cell.columnId)}
                    isSelected={selectedCells.has(cell.id)}
                    isReadOnly={isReadOnly || cell.isLocked}
                    onUpdate={(value) => handleCellUpdate(cell.id, value)}
                    onSelect={(isMulti) => handleCellSelect(cell.id, isMulti)}
                  />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Grid Footer */}
      <div className="bg-gray-50 border-t border-gray-200 px-4 py-2">
        <div className="flex items-center justify-between text-sm text-gray-600">
          <div className="flex items-center gap-4">
            <span>
              {selectedCells.size > 0 ? `${selectedCells.size} cells selected` : 'No selection'}
            </span>
            {gridStats.errorCells > 0 && (
              <span className="text-red-600">
                {gridStats.errorCells} errors
              </span>
            )}
          </div>
          
          <div className="flex items-center gap-4">
            <span>Last updated: {grid.updatedAt.toLocaleString()}</span>
            {lastSaved && (
              <span>Last saved: {lastSaved.toLocaleString()}</span>
            )}
          </div>
        </div>
      </div>

      {/* Dialogs */}
      {showExportDialog && (
        <GridExportDialog
          grid={grid}
          onExport={handleExport}
          onClose={() => setShowExportDialog(false)}
        />
      )}

      {showSettings && (
        <GridSettingsPanel
          grid={grid}
          onUpdate={(updatedGrid) => {
            setGrid(updatedGrid)
            setHasUnsavedChanges(true)
            if (onGridUpdate) onGridUpdate(updatedGrid)
          }}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  )
}

export default RuntimeGrid