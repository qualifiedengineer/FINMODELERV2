import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { 
  useReactTable, 
  getCoreRowModel, 
  getFilteredRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
  ColumnDef
} from '@tanstack/react-table'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { 
  Table, 
  Save, 
  Download, 
  Upload, 
  Calculator, 
  AlertTriangle, 
  CheckCircle,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  RefreshCw,
  Zap,
  Activity
} from 'lucide-react'
import { RootState } from '@/store/store'
import { updateDataEntry } from '@/store/slices/financialModelSlice'
import { DataEntry, LineItem, TimePeriod } from '@/types/financial'
import { ValidationUtils } from '@/lib/validation'
import { FormulaEngine } from '@/lib/formulaEngine'
import { backgroundProcessor } from '@/lib/backgroundProcessor'
import { calculationCache } from '@/lib/calculationCache'
import { useDataValidation, useFieldValidation } from '@/hooks/useDataValidation'
import { ValidationIndicator } from '@/components/ValidationMessage'
import { useToast } from '@/hooks/use-toast'
import { useDebounce, useDebouncedCallback, useBatchedUpdates } from '@/hooks/useDebounce'
import { LoadingState, ProgressIndicator, BatchOperationStatus } from '@/components/ui/loading-states'

interface EnhancedDataEntryGridProps {
  onDataChange?: (data: DataEntry[]) => void
}

interface GridCell {
  id: string
  lineItemId: string
  lineItemName: string
  lineItemDisplayName: string
  periodId: string
  periodLabel: string
  value: number | null
  type: 'forecast' | 'actual'
  isCalculated: boolean
  formula?: string
  confidence?: number
  notes?: string
  isLocked: boolean
  hasError: boolean
  errorMessage?: string
  lastModified: Date
}

interface PerformanceMetrics {
  renderTime: number
  calculationTime: number
  cacheHitRate: number
  totalCells: number
  visibleCells: number
  memoryUsage: number
}

export function EnhancedDataEntryGrid({ onDataChange }: EnhancedDataEntryGridProps) {
  const dispatch = useDispatch()
  const { toast } = useToast()
  const { currentModel } = useSelector((state: RootState) => state.financialModel)
  
  const [gridData, setGridData] = useState<GridCell[]>([])
  const [editingCell, setEditingCell] = useState<string | null>(null)
  const [selectedCells, setSelectedCells] = useState<Set<string>>(new Set())
  const [showFormulas, setShowFormulas] = useState(false)
  const [showOnlyErrors, setShowOnlyErrors] = useState(false)
  const [isCalculating, setIsCalculating] = useState(false)
  const [calculationProgress, setCalculationProgress] = useState(0)
  const [performanceMode, setPerformanceMode] = useState(false)
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    renderTime: 0,
    calculationTime: 0,
    cacheHitRate: 0,
    totalCells: 0,
    visibleCells: 0,
    memoryUsage: 0
  })
  
  const [formulaEngine] = useState(() => new FormulaEngine())
  const tableContainerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const renderStartTime = useRef<number>(0)

  const lineItems = currentModel.lineItems || []
  const periods = currentModel.config?.periods || []
  const dataEntries = currentModel.data || []

  // Memoized grid data initialization
  const initializedGridData = useMemo(() => {
    const startTime = performance.now()
    const cells: GridCell[] = []
    
    lineItems.forEach(lineItem => {
      periods.forEach(period => {
        const existingEntry = dataEntries.find(
          entry => entry.lineItemId === lineItem.id && entry.periodId === period.id
        )
        
        cells.push({
          id: `${lineItem.id}_${period.id}`,
          lineItemId: lineItem.id,
          lineItemName: lineItem.name,
          lineItemDisplayName: lineItem.displayName,
          periodId: period.id,
          periodLabel: period.label,
          value: existingEntry?.value ?? null,
          type: existingEntry?.type || period.type,
          isCalculated: lineItem.isCalculated,
          formula: lineItem.formula,
          confidence: existingEntry?.confidence,
          notes: existingEntry?.notes,
          isLocked: existingEntry?.isLocked || false,
          hasError: false,
          lastModified: existingEntry?.lastModified || new Date()
        })
      })
    })
    
    const endTime = performance.now()
    setMetrics(prev => ({ 
      ...prev, 
      renderTime: endTime - startTime,
      totalCells: cells.length 
    }))
    
    return cells
  }, [lineItems, periods, dataEntries])

  // Update grid data when initialized data changes
  useEffect(() => {
    setGridData(initializedGridData)
  }, [initializedGridData])

  // Batched updates for better performance
  const [batchedGridData, addGridUpdate, flushGridUpdates] = useBatchedUpdates(
    gridData,
    100 // 100ms batch delay
  )

  // Debounced calculation trigger
  const debouncedCalculateFormulas = useDebouncedCallback(
    async () => {
      if (!lineItems.some(item => item.isCalculated)) return
      
      setIsCalculating(true)
      setCalculationProgress(0)
      
      try {
        const taskId = await backgroundProcessor.processCalculations(
          currentModel,
          [] // Calculate all
        )
        
        backgroundProcessor.onTaskComplete(taskId, (result) => {
          if (result.success) {
            // Update grid with calculation results
            const updatedCells = gridData.map(cell => {
              const resultKey = `${cell.lineItemId}_${cell.periodId}`
              const calculationResult = result.result[resultKey]
              
              if (calculationResult) {
                return {
                  ...cell,
                  value: calculationResult.isValid ? calculationResult.value : null,
                  hasError: !calculationResult.isValid,
                  errorMessage: calculationResult.errors.join(', '),
                  lastModified: new Date()
                }
              }
              
              return cell
            })
            
            setGridData(updatedCells)
            
            // Update metrics
            const cacheStats = calculationCache.getStats()
            setMetrics(prev => ({
              ...prev,
              calculationTime: result.duration,
              cacheHitRate: cacheStats.hitRate,
              memoryUsage: cacheStats.memoryUsage
            }))
            
            toast({
              title: "Calculations Complete",
              description: `Updated calculations in ${result.duration}ms (${Math.round(cacheStats.hitRate * 100)}% cache hit rate)`
            })
          } else {
            toast({
              title: "Calculation Error",
              description: result.error,
              variant: "destructive"
            })
          }
          
          setIsCalculating(false)
          setCalculationProgress(100)
        })
        
      } catch (error) {
        setIsCalculating(false)
        toast({
          title: "Calculation Error",
          description: error instanceof Error ? error.message : "Failed to start calculations",
          variant: "destructive"
        })
      }
    },
    500, // 500ms debounce
    [gridData, lineItems, currentModel, toast]
  )

  // Set up formula engine data with debouncing
  const debouncedSetupFormulaEngine = useDebouncedCallback(
    () => {
      gridData.forEach(cell => {
        if (cell.value !== null) {
          formulaEngine.setData(cell.lineItemName, cell.periodId, cell.value)
        }
      })
    },
    200,
    [gridData, formulaEngine]
  )

  useEffect(() => {
    debouncedSetupFormulaEngine()
  }, [debouncedSetupFormulaEngine])

  // Auto-calculate when data changes
  useEffect(() => {
    const hasCalculatedItems = lineItems.some(item => item.isCalculated)
    if (hasCalculatedItems && gridData.length > 0) {
      debouncedCalculateFormulas()
    }
  }, [gridData, lineItems, debouncedCalculateFormulas])

  // Optimized cell value update with batching
  const updateCellValue = useCallback((cellId: string, value: number | null, notes?: string) => {
    addGridUpdate(currentData => 
      currentData.map(cell => {
        if (cell.id === cellId && !cell.isLocked && !cell.isCalculated) {
          const validation = ValidationUtils.validateDataEntry({
            lineItemId: cell.lineItemId,
            periodId: cell.periodId,
            value: value ?? 0,
            type: cell.type
          })
          
          const updatedCell = {
            ...cell,
            value,
            notes,
            hasError: !validation.isValid,
            errorMessage: validation.errors[0]?.message,
            lastModified: new Date()
          }
          
          // Update Redux store (debounced)
          const dataEntry: DataEntry = {
            id: cellId,
            lineItemId: cell.lineItemId,
            periodId: cell.periodId,
            value: value ?? 0,
            type: cell.type,
            notes,
            isLocked: cell.isLocked,
            lastModified: new Date(),
            confidence: cell.confidence
          }
          
          // Invalidate cache for dependent calculations
          calculationCache.invalidateDependencies(cell.lineItemName)
          
          dispatch(updateDataEntry(dataEntry))
          onDataChange?.(dataEntries.map(entry => entry.id === cellId ? dataEntry : entry))
          
          return updatedCell
        }
        return cell
      })
    )
  }, [addGridUpdate, dataEntries, dispatch, onDataChange])

  // Handle keyboard navigation with performance optimization
  const handleKeyDown = useCallback((e: React.KeyboardEvent, cellId: string) => {
    const currentIndex = batchedGridData.findIndex(cell => cell.id === cellId)
    if (currentIndex === -1) return
    
    const currentCell = batchedGridData[currentIndex]
    const lineItemIndex = lineItems.findIndex(item => item.id === currentCell.lineItemId)
    const periodIndex = periods.findIndex(period => period.id === currentCell.periodId)
    
    let newIndex = -1
    
    switch (e.key) {
      case 'ArrowUp':
        if (lineItemIndex > 0) {
          const newLineItem = lineItems[lineItemIndex - 1]
          newIndex = batchedGridData.findIndex(
            cell => cell.lineItemId === newLineItem.id && cell.periodId === currentCell.periodId
          )
        }
        break
      case 'ArrowDown':
        if (lineItemIndex < lineItems.length - 1) {
          const newLineItem = lineItems[lineItemIndex + 1]
          newIndex = batchedGridData.findIndex(
            cell => cell.lineItemId === newLineItem.id && cell.periodId === currentCell.periodId
          )
        }
        break
      case 'ArrowLeft':
        if (periodIndex > 0) {
          const newPeriod = periods[periodIndex - 1]
          newIndex = batchedGridData.findIndex(
            cell => cell.lineItemId === currentCell.lineItemId && cell.periodId === newPeriod.id
          )
        }
        break
      case 'ArrowRight':
      case 'Tab':
        if (periodIndex < periods.length - 1) {
          const newPeriod = periods[periodIndex + 1]
          newIndex = batchedGridData.findIndex(
            cell => cell.lineItemId === currentCell.lineItemId && cell.periodId === newPeriod.id
          )
        }
        break
      case 'Enter':
        setEditingCell(cellId)
        return
      case 'Escape':
        setEditingCell(null)
        return
    }
    
    if (newIndex !== -1) {
      e.preventDefault()
      setEditingCell(batchedGridData[newIndex].id)
      // Focus the new cell with requestAnimationFrame for better performance
      requestAnimationFrame(() => {
        const newCellElement = document.getElementById(`cell-${batchedGridData[newIndex].id}`)
        newCellElement?.focus()
      })
    }
  }, [batchedGridData, lineItems, periods])

  // Column helper for table
  const columnHelper = createColumnHelper<GridCell>()

  // Memoized columns for better performance
  const columns: ColumnDef<GridCell, any>[] = useMemo(() => [
    columnHelper.accessor('lineItemDisplayName', {
      header: 'Line Item',
      cell: info => (
        <div className="font-medium min-w-[200px]">
          {info.getValue()}
          {info.row.original.isCalculated && (
            <Badge variant="outline" className="ml-2 text-xs">
              <Calculator className="h-3 w-3 mr-1" />
              Calc
            </Badge>
          )}
        </div>
      ),
      enableSorting: false,
    }),
    ...periods.map(period =>
      columnHelper.accessor(
        row => row.periodId === period.id ? row : null,
        {
          id: period.id,
          header: () => (
            <div className="text-center min-w-[120px]">
              <div className="font-medium">{period.label}</div>
              <Badge 
                variant={period.type === 'actual' ? 'default' : 'secondary'} 
                className="text-xs mt-1"
              >
                {period.type}
              </Badge>
            </div>
          ),
          cell: info => {
            const cell = info.getValue() as GridCell | null
            if (!cell) return null
            
            return (
              <EnhancedDataCell
                cell={cell}
                isEditing={editingCell === cell.id}
                showFormula={showFormulas}
                performanceMode={performanceMode}
                onEdit={() => setEditingCell(cell.id)}
                onSave={(value, notes) => {
                  updateCellValue(cell.id, value, notes)
                  setEditingCell(null)
                }}
                onCancel={() => setEditingCell(null)}
                onKeyDown={(e) => handleKeyDown(e, cell.id)}
              />
            )
          },
          enableSorting: false,
        }
      )
    )
  ], [periods, columnHelper, editingCell, showFormulas, performanceMode, updateCellValue, handleKeyDown])

  // Filter data based on current filters with memoization
  const filteredData = useMemo(() => {
    return batchedGridData.filter(cell => {
      if (showOnlyErrors && !cell.hasError) return false
      return true
    }).reduce((acc, cell) => {
      const existingRow = acc.find(row => row.lineItemId === cell.lineItemId)
      if (existingRow) {
        return acc
      }
      return [...acc, cell]
    }, [] as GridCell[])
  }, [batchedGridData, showOnlyErrors])

  const table = useReactTable({
    data: filteredData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  // Virtual scrolling for large datasets
  const { rows } = table.getRowModel()
  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => tableContainerRef.current,
    estimateSize: () => performanceMode ? 50 : 60, // Smaller rows in performance mode
    overscan: performanceMode ? 5 : 10, // Less overscan in performance mode
  })

  const virtualRows = rowVirtualizer.getVirtualItems()
  const totalSize = rowVirtualizer.getTotalSize()
  const paddingTop = virtualRows.length > 0 ? virtualRows?.[0]?.start || 0 : 0
  const paddingBottom = virtualRows.length > 0 
    ? totalSize - (virtualRows?.[virtualRows.length - 1]?.end || 0) 
    : 0

  // Update visible cells metric
  useEffect(() => {
    setMetrics(prev => ({ ...prev, visibleCells: virtualRows.length }))
  }, [virtualRows.length])

  // Performance monitoring
  useEffect(() => {
    renderStartTime.current = performance.now()
  })

  useEffect(() => {
    const endTime = performance.now()
    setMetrics(prev => ({ 
      ...prev, 
      renderTime: endTime - renderStartTime.current 
    }))
  })

  return (
    <div className="space-y-6">
      {/* Header with Performance Controls */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Table className="h-5 w-5" />
                Enhanced Financial Data Entry
                {performanceMode && (
                  <Badge variant="secondary" className="ml-2">
                    <Zap className="h-3 w-3 mr-1" />
                    Performance Mode
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                Enter your financial data across {periods.length} periods with enhanced performance
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPerformanceMode(!performanceMode)}
              >
                <Activity className="h-4 w-4 mr-1" />
                {performanceMode ? 'Standard' : 'Performance'} Mode
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setShowFormulas(!showFormulas)}
              >
                {showFormulas ? <EyeOff className="h-4 w-4 mr-1" /> : <Eye className="h-4 w-4 mr-1" />}
                {showFormulas ? 'Hide' : 'Show'} Formulas
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setShowOnlyErrors(!showOnlyErrors)}
              >
                <AlertTriangle className="h-4 w-4 mr-1" />
                {showOnlyErrors ? 'Show All' : 'Errors Only'}
              </Button>
              <Button 
                size="sm" 
                onClick={() => {
                  flushGridUpdates()
                  debouncedCalculateFormulas()
                }}
                disabled={isCalculating}
              >
                {isCalculating ? (
                  <RefreshCw className="h-4 w-4 mr-1 animate-spin" />
                ) : (
                  <Calculator className="h-4 w-4 mr-1" />
                )}
                Calculate
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* Performance Metrics */}
          {!performanceMode && (
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
              <div className="text-center p-3 bg-muted rounded-lg">
                <div className="text-lg font-bold text-primary">
                  {metrics.totalCells}
                </div>
                <div className="text-xs text-muted-foreground">Total Cells</div>
              </div>
              <div className="text-center p-3 bg-muted rounded-lg">
                <div className="text-lg font-bold text-blue-600">
                  {metrics.visibleCells}
                </div>
                <div className="text-xs text-muted-foreground">Visible</div>
              </div>
              <div className="text-center p-3 bg-muted rounded-lg">
                <div className="text-lg font-bold text-green-600">
                  {Math.round(metrics.renderTime)}ms
                </div>
                <div className="text-xs text-muted-foreground">Render Time</div>
              </div>
              <div className="text-center p-3 bg-muted rounded-lg">
                <div className="text-lg font-bold text-purple-600">
                  {Math.round(metrics.calculationTime)}ms
                </div>
                <div className="text-xs text-muted-foreground">Calc Time</div>
              </div>
              <div className="text-center p-3 bg-muted rounded-lg">
                <div className="text-lg font-bold text-orange-600">
                  {Math.round(metrics.cacheHitRate * 100)}%
                </div>
                <div className="text-xs text-muted-foreground">Cache Hit</div>
              </div>
              <div className="text-center p-3 bg-muted rounded-lg">
                <div className="text-lg font-bold text-red-600">
                  {Math.round(metrics.memoryUsage / 1024)}KB
                </div>
                <div className="text-xs text-muted-foreground">Memory</div>
              </div>
            </div>
          )}

          {/* Loading State */}
          {isCalculating && (
            <div className="mb-4">
              <LoadingState
                isLoading={isCalculating}
                type="calculation"
                progress={calculationProgress}
                message="Calculating formulas in background..."
                showProgress={true}
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Data Grid */}
      <Card>
        <CardContent className="p-0">
          <div 
            ref={tableContainerRef}
            className="h-[600px] overflow-auto border rounded-lg"
          >
            <table className="w-full">
              <thead className="sticky top-0 bg-background border-b">
                {table.getHeaderGroups().map(headerGroup => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map(header => (
                      <th
                        key={header.id}
                        className="p-3 text-left font-medium border-r last:border-r-0"
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())
                        }
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {paddingTop > 0 && (
                  <tr>
                    <td style={{ height: `${paddingTop}px` }} />
                  </tr>
                )}
                {virtualRows.map(virtualRow => {
                  const row = rows[virtualRow.index]
                  return (
                    <tr key={row.id} className="border-b hover:bg-muted/50">
                      {row.getVisibleCells().map(cell => (
                        <td
                          key={cell.id}
                          className="p-0 border-r last:border-r-0 relative"
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </tr>
                  )
                })}
                {paddingBottom > 0 && (
                  <tr>
                    <td style={{ height: `${paddingBottom}px` }} />
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// Enhanced Individual Data Cell Component with performance optimizations
interface EnhancedDataCellProps {
  cell: GridCell
  isEditing: boolean
  showFormula: boolean
  performanceMode: boolean
  onEdit: () => void
  onSave: (value: number | null, notes?: string) => void
  onCancel: () => void
  onKeyDown: (e: React.KeyboardEvent) => void
}

const EnhancedDataCell = React.memo(function EnhancedDataCell({ 
  cell, 
  isEditing, 
  showFormula, 
  performanceMode,
  onEdit, 
  onSave, 
  onCancel, 
  onKeyDown 
}: EnhancedDataCellProps) {
  const [editValue, setEditValue] = useState(cell.value?.toString() || '')
  const [editNotes, setEditNotes] = useState(cell.notes || '')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [isEditing])

  const handleSave = useCallback(() => {
    const numValue = editValue === '' ? null : parseFloat(editValue)
    if (editValue !== '' && isNaN(numValue!)) {
      return // Invalid number
    }
    onSave(numValue, editNotes)
  }, [editValue, editNotes, onSave])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (isEditing) {
      switch (e.key) {
        case 'Enter':
          e.preventDefault()
          handleSave()
          break
        case 'Escape':
          e.preventDefault()
          onCancel()
          break
        case 'Tab':
          e.preventDefault()
          handleSave()
          onKeyDown(e)
          break
      }
    } else {
      onKeyDown(e)
    }
  }, [isEditing, handleSave, onCancel, onKeyDown])

  if (isEditing && !cell.isCalculated && !cell.isLocked) {
    return (
      <div className={`p-2 ${performanceMode ? 'min-h-[50px]' : 'min-h-[60px]'}`}>
        <Input
          ref={inputRef}
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleSave}
          className="mb-2"
          placeholder="Enter value..."
        />
        {!performanceMode && cell.notes !== undefined && (
          <Textarea
            value={editNotes}
            onChange={(e) => setEditNotes(e.target.value)}
            placeholder="Notes..."
            rows={2}
            className="text-xs"
          />
        )}
      </div>
    )
  }

  const displayValue = showFormula && cell.formula 
    ? cell.formula 
    : cell.value !== null 
      ? formatValue(cell.value, cell.lineItemName) 
      : ''

  return (
    <div
      id={`cell-${cell.id}`}
      className={`p-3 ${performanceMode ? 'min-h-[50px]' : 'min-h-[60px]'} cursor-pointer transition-colors ${
        cell.hasError 
          ? 'bg-red-50 border-red-200' 
          : cell.isCalculated 
            ? 'bg-blue-50' 
            : cell.isLocked 
              ? 'bg-gray-50' 
              : 'hover:bg-muted/50'
      }`}
      onClick={!cell.isCalculated && !cell.isLocked ? onEdit : undefined}
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className={`font-mono ${cell.hasError ? 'text-red-600' : ''}`}>
            {displayValue}
          </div>
          {cell.hasError && cell.errorMessage && (
            <div className="text-xs text-red-500 mt-1">
              {cell.errorMessage}
            </div>
          )}
          {!performanceMode && cell.notes && (
            <div className="text-xs text-muted-foreground mt-1 truncate">
              {cell.notes}
            </div>
          )}
        </div>
        
        {!performanceMode && (
          <div className="flex items-center gap-1 ml-2">
            {cell.isLocked && <Lock className="h-3 w-3 text-muted-foreground" />}
            {cell.hasError && <AlertTriangle className="h-3 w-3 text-red-500" />}
            {cell.isCalculated && <Calculator className="h-3 w-3 text-blue-500" />}
            {cell.confidence && cell.confidence < 0.8 && (
              <Badge variant="outline" className="text-xs">
                {Math.round(cell.confidence * 100)}%
              </Badge>
            )}
          </div>
        )}
      </div>
    </div>
  )
})

// Utility function to format values
function formatValue(value: number, lineItemName: string): string {
  // Simple formatting - can be enhanced based on data type
  if (Math.abs(value) >= 1000000) {
    return `${(value / 1000000).toFixed(1)}M`
  } else if (Math.abs(value) >= 1000) {
    return `${(value / 1000).toFixed(1)}K`
  } else {
    return value.toLocaleString()
  }
}