import React, { useState, useCallback, useRef, useEffect } from 'react'
import { Calculator, AlertCircle, Info, Lock, Edit3 } from 'lucide-react'
import { GridCell, GridRow, GridColumn } from '../types/grid'

interface RuntimeGridCellProps {
  cell: GridCell
  row: GridRow
  column: GridColumn
  isSelected: boolean
  isReadOnly: boolean
  onUpdate: (value: any) => void
  onSelect: (isMultiSelect: boolean) => void
  className?: string
}

/**
 * Individual cell component for the runtime grid
 * Handles editing, validation, and display of cell values
 */
export function RuntimeGridCell({
  cell,
  row,
  column,
  isSelected,
  isReadOnly,
  onUpdate,
  onSelect,
  className = ''
}: RuntimeGridCellProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState('')
  const [showTooltip, setShowTooltip] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const cellRef = useRef<HTMLTableCellElement>(null)

  // Focus input when editing starts
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [isEditing])

  // Handle cell click
  const handleCellClick = useCallback((event: React.MouseEvent) => {
    event.stopPropagation()
    
    const isMultiSelect = event.ctrlKey || event.metaKey
    onSelect(isMultiSelect)

    // Don't start editing for section headers or read-only cells
    if (row.isSection || isReadOnly || cell.isLocked) {
      return
    }

    // Start editing on double-click for editable cells
    if (event.detail === 2 && cell.isEditable) {
      startEditing()
    }
  }, [onSelect, row.isSection, isReadOnly, cell.isLocked, cell.isEditable])

  // Start editing mode
  const startEditing = useCallback(() => {
    if (!cell.isEditable || isReadOnly || cell.isLocked) return
    
    setEditValue(cell.value?.toString() || '')
    setIsEditing(true)
  }, [cell.isEditable, cell.value, isReadOnly, cell.isLocked])

  // Cancel editing
  const cancelEditing = useCallback(() => {
    setIsEditing(false)
    setEditValue('')
  }, [])

  // Save edited value
  const saveEdit = useCallback(() => {
    if (editValue !== cell.value?.toString()) {
      // Parse the value based on data type
      let parsedValue: any = editValue

      switch (row.metadata.dataType) {
        case 'currency':
        case 'number':
          // Remove commas and parse as number
          const numericValue = parseFloat(editValue.replace(/,/g, ''))
          parsedValue = isNaN(numericValue) ? 0 : numericValue
          break
        case 'percentage':
          // Remove % sign and parse as number
          const percentValue = parseFloat(editValue.replace(/%/g, ''))
          parsedValue = isNaN(percentValue) ? 0 : percentValue
          break
        case 'date':
          parsedValue = new Date(editValue)
          break
        default:
          parsedValue = editValue
      }

      onUpdate(parsedValue)
    }
    
    setIsEditing(false)
    setEditValue('')
  }, [editValue, cell.value, row.metadata.dataType, onUpdate])

  // Handle key events during editing
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    switch (event.key) {
      case 'Enter':
        event.preventDefault()
        saveEdit()
        break
      case 'Escape':
        event.preventDefault()
        cancelEditing()
        break
      case 'Tab':
        // Allow tab to move to next cell
        saveEdit()
        break
    }
  }, [saveEdit, cancelEditing])

  // Handle input blur
  const handleBlur = useCallback(() => {
    saveEdit()
  }, [saveEdit])

  // Get cell display content
  const getCellContent = () => {
    if (column.id === 'line_item') {
      return (
        <div className="flex items-center">
          {row.isCollapsible && (
            <button className="mr-2 text-gray-400 hover:text-gray-600">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d={row.isExpanded ? "M19 9l-7 7-7-7" : "M9 5l7 7-7 7"} 
                />
              </svg>
            </button>
          )}
          
          <span 
            className={`
              ${row.isSection ? 'font-bold text-gray-900 uppercase text-sm tracking-wide' : 
                row.isTotal ? 'font-semibold text-gray-900' : 'text-gray-800'}
              ${row.level > 1 ? `ml-${(row.level - 1) * 4}` : ''}
            `}
            style={{ marginLeft: row.level > 1 ? `${(row.level - 1) * 16}px` : '0' }}
          >
            {cell.formattedValue || cell.value}
          </span>
          
          {cell.isCalculated && (
            <Calculator className="w-3 h-3 text-blue-500 ml-2 opacity-60" />
          )}
        </div>
      )
    }

    if (row.isSection) {
      return <span className="text-gray-400">—</span>
    }

    if (isEditing) {
      return (
        <input
          ref={inputRef}
          type="text"
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          className="w-full bg-transparent border-none outline-none text-right font-mono"
          placeholder="0"
        />
      )
    }

    return (
      <div className="relative group">
        <span 
          className={`
            font-mono
            ${row.isTotal ? 'font-semibold text-gray-900' : 'text-gray-800'}
            ${cell.value < 0 ? 'text-red-600' : ''}
            ${cell.hasError ? 'text-red-600' : ''}
          `}
        >
          {cell.formattedValue || '0'}
        </span>
        
        {/* Cell indicators */}
        <div className="absolute top-0 right-0 flex items-center gap-1">
          {cell.isCalculated && (
            <div className="w-2 h-2 bg-blue-500 rounded-full opacity-60" />
          )}
          {cell.isLocked && (
            <Lock className="w-3 h-3 text-gray-400 opacity-60" />
          )}
          {cell.hasError && (
            <AlertCircle className="w-3 h-3 text-red-500" />
          )}
          {cell.isEditable && !cell.isLocked && !isReadOnly && (
            <Edit3 className="w-3 h-3 text-gray-400 opacity-0 group-hover:opacity-60 transition-opacity" />
          )}
        </div>
      </div>
    )
  }

  // Get cell tooltip content
  const getTooltipContent = () => {
    const content = []
    
    if (cell.formula) {
      content.push(`Formula: ${cell.formula}`)
    }
    
    if (cell.description || row.description) {
      content.push(cell.description || row.description)
    }
    
    if (cell.hasError && cell.errorMessage) {
      content.push(`Error: ${cell.errorMessage}`)
    }
    
    if (cell.validation.warnings.length > 0) {
      content.push(`Warnings: ${cell.validation.warnings.join(', ')}`)
    }
    
    if (cell.lastModified) {
      content.push(`Last modified: ${cell.lastModified.toLocaleString()}`)
    }
    
    return content.join('\n')
  }

  // Get cell CSS classes
  const getCellClasses = () => {
    const classes = [
      'px-4 py-3 border-r border-gray-100 cursor-pointer relative transition-colors',
      className
    ]
    
    // Alignment
    if (column.alignment === 'right') classes.push('text-right')
    else if (column.alignment === 'center') classes.push('text-center')
    else classes.push('text-left')
    
    // Background colors
    if (row.isSection) {
      classes.push('bg-gray-100')
    } else if (isSelected) {
      classes.push('bg-blue-100 ring-2 ring-blue-500')
    } else if (cell.isCalculated) {
      classes.push('bg-gray-50')
    } else {
      classes.push('bg-white')
    }
    
    // Error state
    if (cell.hasError) {
      classes.push('bg-red-50 border-red-200')
    }
    
    // Hover effects
    if (!row.isSection && !isReadOnly) {
      classes.push('hover:bg-blue-50')
    }
    
    return classes.join(' ')
  }

  return (
    <>
      <td
        ref={cellRef}
        className={getCellClasses()}
        onClick={handleCellClick}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        style={{ width: column.width, minWidth: column.width }}
        title={getTooltipContent()}
      >
        {getCellContent()}
        
        {/* Selection border */}
        <div 
          className={`
            absolute inset-0 border-2 pointer-events-none transition-colors
            ${isSelected ? 'border-blue-500 bg-blue-100/20' : 'border-transparent'}
          `}
        />
      </td>
      
      {/* Tooltip */}
      {showTooltip && getTooltipContent() && (
        <div className="fixed z-50 px-3 py-2 text-sm bg-gray-900 text-white rounded shadow-lg pointer-events-none max-w-xs">
          <div className="whitespace-pre-line">
            {getTooltipContent()}
          </div>
        </div>
      )}
    </>
  )
}

export default RuntimeGridCell