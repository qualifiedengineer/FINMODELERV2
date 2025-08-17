// Simple data entry grid component for testing

import React, { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { RootState } from '@/store/store'
import { updateDataEntry } from '@/store/slices/financialModelSlice'
import { DataEntry, LineItem, TimePeriod } from '@/types/financial'
import { useDataValidation } from '@/hooks/useDataValidation'
import { ValidationIndicator } from '@/components/ValidationMessage'
import { SampleDataButton } from './SampleDataButton'

interface SimpleDataGridProps {
  onDataChange?: (data: DataEntry[]) => void
}

export function SimpleDataGrid({ onDataChange }: SimpleDataGridProps) {
  const dispatch = useDispatch()
  const { currentModel } = useSelector((state: RootState) => state.financialModel)
  const [editingCell, setEditingCell] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')

  const lineItems = currentModel.lineItems || []
  const periods = currentModel.config?.periods || []
  const dataEntries = currentModel.data || []

  // Use data validation hook
  const { validateEntry } = useDataValidation(currentModel)

  // Get value for a specific cell
  const getCellValue = (lineItemId: string, periodId: string): number | null => {
    const entry = dataEntries.find(
      e => e.lineItemId === lineItemId && e.periodId === periodId
    )
    return entry?.value ?? null
  }

  // Handle cell edit start
  const handleCellEdit = (lineItemId: string, periodId: string) => {
    const cellId = `${lineItemId}_${periodId}`
    const currentValue = getCellValue(lineItemId, periodId)
    setEditingCell(cellId)
    setEditValue(currentValue?.toString() || '')
  }

  // Handle cell save
  const handleCellSave = (lineItemId: string, periodId: string) => {
    const numericValue = editValue === '' ? null : parseFloat(editValue)
    
    if (editValue !== '' && isNaN(numericValue!)) {
      alert('Please enter a valid number')
      return
    }

    // Create or update data entry
    const existingEntry = dataEntries.find(
      e => e.lineItemId === lineItemId && e.periodId === periodId
    )

    const dataEntry: DataEntry = {
      id: existingEntry?.id || `${lineItemId}_${periodId}_${Date.now()}`,
      lineItemId,
      periodId,
      value: numericValue,
      type: 'actual',
      lastModified: new Date().toISOString(),
      isLocked: false
    }

    // Validate the entry
    const lineItem = lineItems.find(li => li.id === lineItemId)
    if (lineItem) {
      const validation = validateEntry(dataEntry, lineItem, dataEntries)
      if (!validation.isValid) {
        const errorMessages = validation.errors.map(e => e.userFriendlyMessage).join('\n')
        alert(`Validation errors:\n${errorMessages}`)
        return
      }
    }

    // Dispatch update
    dispatch(updateDataEntry(dataEntry))
    
    // Call callback if provided
    if (onDataChange) {
      const updatedEntries = existingEntry 
        ? dataEntries.map(e => e.id === existingEntry.id ? dataEntry : e)
        : [...dataEntries, dataEntry]
      onDataChange(updatedEntries)
    }

    setEditingCell(null)
    setEditValue('')
  }

  // Handle cell cancel
  const handleCellCancel = () => {
    setEditingCell(null)
    setEditValue('')
  }

  // Handle key press
  const handleKeyPress = (e: React.KeyboardEvent, lineItemId: string, periodId: string) => {
    if (e.key === 'Enter') {
      handleCellSave(lineItemId, periodId)
    } else if (e.key === 'Escape') {
      handleCellCancel()
    }
  }

  if (!currentModel.config) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Data Entry Grid</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Please create a financial model first to start entering data.
          </p>
        </CardContent>
      </Card>
    )
  }

  if (lineItems.length === 0 || periods.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Data Entry Grid</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            No line items or periods configured. Please set up your model structure first.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Data Entry Grid</CardTitle>
            <p className="text-sm text-muted-foreground">
              Click on cells to enter financial data. Press Enter to save, Escape to cancel.
            </p>
          </div>
          {lineItems.length === 0 && (
            <div className="text-right">
              <p className="text-sm text-muted-foreground mb-2">No data to display?</p>
              <SampleDataButton />
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse border border-gray-300">
            <thead>
              <tr className="bg-gray-50">
                <th className="border border-gray-300 p-2 text-left font-medium">
                  Line Item
                </th>
                {periods.map(period => (
                  <th key={period.id} className="border border-gray-300 p-2 text-center font-medium">
                    {period.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lineItems.map(lineItem => (
                <tr key={lineItem.id} className="hover:bg-gray-50">
                  <td className="border border-gray-300 p-2 font-medium">
                    <div>
                      <div>{lineItem.displayName || lineItem.name}</div>
                      {lineItem.isCalculated && (
                        <div className="text-xs text-blue-600">Calculated</div>
                      )}
                    </div>
                  </td>
                  {periods.map(period => {
                    const cellId = `${lineItem.id}_${period.id}`
                    const isEditing = editingCell === cellId
                    const cellValue = getCellValue(lineItem.id, period.id)
                    
                    // Get validation for this cell (only if there's a value to validate)
                    let validation = { isValid: true, errors: [], warnings: [], suggestions: [], dataQualityScore: 100 }
                    if (cellValue !== null) {
                      const dataEntry: DataEntry = {
                        id: cellId,
                        lineItemId: lineItem.id,
                        periodId: period.id,
                        value: cellValue,
                        type: 'actual',
                        lastModified: new Date().toISOString(),
                        isLocked: false
                      }
                      validation = validateEntry(dataEntry, lineItem, dataEntries)
                    }

                    return (
                      <td key={period.id} className="border border-gray-300 p-1">
                        {isEditing ? (
                          <Input
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onKeyDown={(e) => handleKeyPress(e, lineItem.id, period.id)}
                            onBlur={() => handleCellSave(lineItem.id, period.id)}
                            className="w-full h-8 text-sm"
                            placeholder="Enter value"
                            autoFocus
                          />
                        ) : (
                          <div
                            className="min-h-[32px] p-1 cursor-pointer hover:bg-blue-50 flex items-center justify-between"
                            onClick={() => !lineItem.isCalculated && handleCellEdit(lineItem.id, period.id)}
                          >
                            <span className="text-sm">
                              {cellValue !== null ? cellValue.toLocaleString() : ''}
                            </span>
                            <ValidationIndicator validation={validation} size="sm" />
                          </div>
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <h4 className="font-medium text-blue-900 mb-2">How to Enter Data:</h4>
          <div className="text-sm text-blue-800 space-y-1">
            <p>• <strong>Click on any empty cell</strong> to start entering numbers</p>
            <p>• <strong>Press Enter</strong> to save your entry, <strong>Escape</strong> to cancel</p>
            <p>• <strong>Calculated fields</strong> (like Gross Profit) are computed automatically</p>
            <p>• <strong>Validation indicators</strong> (✓ ⚠ ✗) show data quality status</p>
            <p>• Try entering different values to see validation in action!</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}