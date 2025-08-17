import { useState, useEffect, useRef, useCallback } from 'react'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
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
  RefreshCw
} from 'lucide-react'
import { RootState } from '@/store/store'
import { updateDataEntry } from '@/store/slices/financialModelSlice'
import { DataEntry, LineItem, TimePeriod } from '@/types/financial'
import { ValidationUtils } from '@/lib/validation'
import { FormulaEngine } from '@/lib/formulaEngine'
import { useToast } from '@/hooks/use-toast'

interface DataEntryGridProps {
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

export function DataEntryGrid({ onDataChange }: DataEntryGridProps) {
  const dispatch = useDispatch()
  const { toast } = useToast()
  const { currentModel } = useSelector((state: RootState) => state.financialModel)
  
  const [gridData, setGridData] = useState<GridCell[]>([])
  const [editingCell, setEditingCell] = useState<string | null>(null)
  const [selectedCells, setSelectedCells] = useState<Set<string>>(new Set())
  const [showFormulas, setShowFormulas] = useState(false)
  const [showOnlyErrors, setShowOnlyErrors] = useState(false)
  const [isCalculating, setIsCalculating] = useState(false)
  const [formulaEngine] = useState(() => new FormulaEngine())
  
  const tableContainerRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const lineItems = currentModel.lineItems || []
  const periods = currentModel.config?.periods || []
  const dataEntries = currentModel.data || []

  // Initialize grid data
  useEffect(() => {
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
    
    setGridData(cells)
  }, [lineItems, periods, dataEntries])

  // Set up formula engine data
  useEffect(() => {
    gridData.forEach(cell => {
      if (cell.value !== null) {
        formulaEngine.setData(cell.lineItemName, cell.periodId, cell.value)
      }
    })
  }, [gridData, formulaEngine])

  // Calculate formulas
  const calculateFormulas = useCallback(async () => {
    setIsCalculating(true)
    
    try {
      const updatedCells = [...gridData]
      const calculatedItems = lineItems.filter(item => item.isCalculated && item.formula)
      
      // Calculate in dependency order
      const calculationOrder = formulaEngine.getCalculationOrder(
        calculatedItems.map(item => item.name)
      )
      
      for (const lineItemName of calculationOrder) {
        const lineItem = lineItems.find(item => item.name === lineItemName)
        if (!lineItem?.formula) continue
        
        for (const period of periods) {
          const cellIndex = updatedCells.findIndex(
            cell => cell.lineItemName === lineItemName && cell.periodId === period.id
          )
          
          if (cellIndex === -1) continue
          
          const result = formulaEngine.calculateFormula(
            lineItem.formula,
            lineItemName,
            period.id
          )
          
          updatedCells[cellIndex] = {
            ...updatedCells[cellIndex],
            value: result.isValid ? result.value : null,
            hasError: !result.isValid,
            errorMessage: result.errors.join(', '),
            lastModified: new Date()
          }
          
          // Update formula engine with calculated value
          if (result.isValid) {
            formulaEngine.setData(lineItemName, period.id, result.value)
          }
        }
      }
      
      setGridData(updatedCells)
      
      toast({
        title: "Calculations Complete",
        description: `Updated ${calculationOrder.length} calculated line items`
      })
      
    } catch (error) {
      toast({
        title: "Calculation Error",
        description: error instanceof Error ? error.message : "Failed to calculate formulas",
        variant: "destructive"
      })
    } finally {
      setIsCalculating(false)
    }
  }, [gridData, lineItems, periods, formulaEngine, toast])

  // Auto-calculate when data changes
  useEffect(() => {
    const hasCalculatedItems = lineItems.some(item => item.isCalculated)
    if (hasCalculatedItems && gridData.length > 0) {
      const timeoutId = setTimeout(calculateFormulas, 500) // Debounce
      return () => clearTimeout(timeoutId)
    }
  }, [gridData, lineItems, calculateFormulas])

  // Update cell value
  const updateCellValue = (cellId: string, value: number | null, notes?: string) => {
    const updatedCells = gridData.map(cell => {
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
        
        // Update Redux store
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
        
        dispatch(updateDataEntry(dataEntry))
        onDataChange?.(dataEntries.map(entry => entry.id === cellId ? dataEntry : entry))
        
        return updatedCell
      }
      return cell
    })
    
    setGridData(updatedCells)
  }

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent, cellId: string) => {
    const currentIndex = gridData.findIndex(cell => cell.id === cellId)
    if (currentIndex === -1) return
    
    const currentCell = gridData[currentIndex]
    const lineItemIndex = lineItems.findIndex(item => item.id === currentCell.lineItemId)
    const periodIndex = periods.findIndex(period => period.id === currentCell.periodId)
    
    let newIndex = -1
    
    switch (e.key) {
      case 'ArrowUp':
        if (lineItemIndex > 0) {
          const newLineItem = lineItems[lineItemIndex - 1]
          newIndex = gridData.findIndex(
            cell => cell.lineItemId === newLineItem.id && cell.periodId === currentCell.periodId
          )
        }
        break
      case 'ArrowDown':
        if (lineItemIndex < lineItems.length - 1) {
          const newLineItem = lineItems[lineItemIndex + 1]
          newIndex = gridData.findIndex(
            cell => cell.lineItemId === newLineItem.id && cell.periodId === currentCell.periodId
          )
        }
        break
      case 'ArrowLeft':
        if (periodIndex > 0) {
          const newPeriod = periods[periodIndex - 1]
          newIndex = gridData.findIndex(
            cell => cell.lineItemId === currentCell.lineItemId && cell.periodId === newPeriod.id
          )
        }
        break
      case 'ArrowRight':
      case 'Tab':
        if (periodIndex < periods.length - 1) {
          const newPeriod = periods[periodIndex + 1]
          newIndex = gridData.findIndex(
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
      setEditingCell(gridData[newIndex].id)
      // Focus the new cell
      setTimeout(() => {
        const newCellElement = document.getElementById(`cell-${gridData[newIndex].id}`)
        newCellElement?.focus()
      }, 0)
    }
  }

  // Column helper for table
  const columnHelper = createColumnHelper<GridCell>()

  // Create dynamic columns
  const columns: ColumnDef<GridCell, any>[] = [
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
              <DataCell
                cell={cell}
                isEditing={editingCell === cell.id}
                showFormula={showFormulas}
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
  ]

  // Filter data based on current filters
  const filteredData = gridData.filter(cell => {
    if (showOnlyErrors && !cell.hasError) return false
    return true
  }).reduce((acc, cell) => {
    const existingRow = acc.find(row => row.lineItemId === cell.lineItemId)
    if (existingRow) {
      return acc
    }
    return [...acc, cell]
  }, [] as GridCell[])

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
    estimateSize: () => 60,
    overscan: 10,
  })

  const virtualRows = rowVirtualizer.getVirtualItems()
  const totalSize = rowVirtualizer.getTotalSize()
  const paddingTop = virtualRows.length > 0 ? virtualRows?.[0]?.start || 0 : 0
  const paddingBottom = virtualRows.length > 0 
    ? totalSize - (virtualRows?.[virtualRows.length - 1]?.end || 0) 
    : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Table className="h-5 w-5" />
                Financial Data Entry
              </CardTitle>
              <CardDescription>
                Enter your financial data across {periods.length} periods
              </CardDescription>
            </div>
            <div className="flex gap-2">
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
                onClick={calculateFormulas}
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
          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {gridData.filter(cell => cell.value !== null).length}
              </div>
              <div className="text-sm text-muted-foreground">Entries</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {gridData.filter(cell => cell.type === 'actual' && cell.value !== null).length}
              </div>
              <div className="text-sm text-muted-foreground">Actual</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {gridData.filter(cell => cell.type === 'forecast' && cell.value !== null).length}
              </div>
              <div className="text-sm text-muted-foreground">Forecast</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {gridData.filter(cell => cell.isCalculated && cell.value !== null).length}
              </div>
              <div className="text-sm text-muted-foreground">Calculated</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-red-600">
                {gridData.filter(cell => cell.hasError).length}
              </div>
              <div className="text-sm text-muted-foreground">Errors</div>
            </div>
          </div>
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

// Individual Data Cell Component
interface DataCellProps {
  cell: GridCell
  isEditing: boolean
  showFormula: boolean
  onEdit: () => void
  onSave: (value: number | null, notes?: string) => void
  onCancel: () => void
  onKeyDown: (e: React.KeyboardEvent) => void
}

function DataCell({ 
  cell, 
  isEditing, 
  showFormula, 
  onEdit, 
  onSave, 
  onCancel, 
  onKeyDown 
}: DataCellProps) {
  const [editValue, setEditValue] = useState(cell.value?.toString() || '')
  const [editNotes, setEditNotes] = useState(cell.notes || '')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [isEditing])

  const handleSave = () => {
    const numValue = editValue === '' ? null : parseFloat(editValue)
    if (editValue !== '' && isNaN(numValue!)) {
      return // Invalid number
    }
    onSave(numValue, editNotes)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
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
  }

  if (isEditing && !cell.isCalculated && !cell.isLocked) {
    return (
      <div className="p-2 min-h-[60px]">
        <Input
          ref={inputRef}
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleSave}
          className="mb-2"
          placeholder="Enter value..."
        />
        {cell.notes !== undefined && (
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
      className={`p-3 min-h-[60px] cursor-pointer transition-colors ${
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
          {cell.notes && (
            <div className="text-xs text-muted-foreground mt-1 truncate">
              {cell.notes}
            </div>
          )}
        </div>
        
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
      </div>
    </div>
  )
}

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