// Basic working data entry grid without excessive validation

import React, { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { RootState } from '@/store/store'
import { updateDataEntry } from '@/store/slices/financialModelSlice'
import { DataEntry } from '@/types/financial'
import { SampleDataButton } from './SampleDataButton'

export function BasicDataGrid() {
  const dispatch = useDispatch()
  const { currentModel } = useSelector((state: RootState) => state.financialModel)
  const [editingCell, setEditingCell] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const [calculationTrigger, setCalculationTrigger] = useState(0)

  const lineItems = currentModel.lineItems || []
  const periods = currentModel.config?.periods || []
  const dataEntries = currentModel.data || []

  // Force recalculation when data changes
  useEffect(() => {
    setCalculationTrigger(prev => prev + 1)
  }, [dataEntries.length, JSON.stringify(dataEntries.map(e => ({ id: e.lineItemId, period: e.periodId, value: e.value })))])

  // Get value for a specific cell (with calculation support)
  const getCellValue = (lineItemId: string, periodId: string): number | null => {
    const lineItem = lineItems.find(li => li.id === lineItemId)
    
    // If it's a calculated field, compute the value
    if (lineItem?.isCalculated && lineItem.formula) {
      const calculatedValue = calculateFormula(lineItem.formula, periodId)
      console.log(`Calculated value for ${lineItem.displayName} (${periodId}): ${calculatedValue}`)
      return calculatedValue
    }
    
    // Otherwise get the stored value
    const entry = dataEntries.find(
      e => e.lineItemId === lineItemId && e.periodId === periodId
    )
    const storedValue = entry?.value ?? null
    console.log(`Stored value for ${lineItem?.displayName} (${periodId}): ${storedValue}`)
    return storedValue
  }

  // Enhanced formula calculator for basic operations
  const calculateFormula = (formula: string, periodId: string): number | null => {
    try {
      console.log(`🧮 Calculating formula: "${formula}" for period: ${periodId}`)
      
      // Handle simple formulas like "Revenue - COGS" or "Gross Profit - Operating Expenses"
      if (formula.includes(' - ')) {
        const [leftSide, rightSide] = formula.split(' - ')
        const leftValue = getValueByName(leftSide.trim(), periodId)
        const rightValue = getValueByName(rightSide.trim(), periodId)
        
        console.log(`➖ Subtraction: ${leftSide.trim()} (${leftValue}) - ${rightSide.trim()} (${rightValue})`)
        
        if (leftValue !== null && rightValue !== null) {
          const result = leftValue - rightValue
          console.log(`✅ Result: ${result}`)
          return result
        } else {
          console.log(`❌ Cannot calculate: missing values (left: ${leftValue}, right: ${rightValue})`)
        }
      }
      
      if (formula.includes(' + ')) {
        const [leftSide, rightSide] = formula.split(' + ')
        const leftValue = getValueByName(leftSide.trim(), periodId)
        const rightValue = getValueByName(rightSide.trim(), periodId)
        
        console.log(`➕ Addition: ${leftSide.trim()} (${leftValue}) + ${rightSide.trim()} (${rightValue})`)
        
        if (leftValue !== null && rightValue !== null) {
          const result = leftValue + rightValue
          console.log(`✅ Result: ${result}`)
          return result
        } else {
          console.log(`❌ Cannot calculate: missing values (left: ${leftValue}, right: ${rightValue})`)
        }
      }
      
      // Handle multiplication
      if (formula.includes(' * ')) {
        const [leftSide, rightSide] = formula.split(' * ')
        const leftValue = getValueByName(leftSide.trim(), periodId)
        const rightValue = getValueByName(rightSide.trim(), periodId)
        
        console.log(`✖️ Multiplication: ${leftSide.trim()} (${leftValue}) * ${rightSide.trim()} (${rightValue})`)
        
        if (leftValue !== null && rightValue !== null) {
          const result = leftValue * rightValue
          console.log(`✅ Result: ${result}`)
          return result
        } else {
          console.log(`❌ Cannot calculate: missing values (left: ${leftValue}, right: ${rightValue})`)
        }
      }
      
      // Handle division
      if (formula.includes(' / ')) {
        const [leftSide, rightSide] = formula.split(' / ')
        const leftValue = getValueByName(leftSide.trim(), periodId)
        const rightValue = getValueByName(rightSide.trim(), periodId)
        
        console.log(`➗ Division: ${leftSide.trim()} (${leftValue}) / ${rightSide.trim()} (${rightValue})`)
        
        if (leftValue !== null && rightValue !== null && rightValue !== 0) {
          const result = leftValue / rightValue
          console.log(`✅ Result: ${result}`)
          return result
        } else {
          console.log(`❌ Cannot calculate: missing values or division by zero (left: ${leftValue}, right: ${rightValue})`)
        }
      }
      
      console.log(`⚠️ No matching operation found for formula: ${formula}`)
      return null
    } catch (error) {
      console.error('❌ Formula calculation error:', error)
      return null
    }
  }

  // Get value by line item name - enhanced to match multiple name formats
  const getValueByName = (name: string, periodId: string): number | null => {
    console.log(`Looking for line item: "${name}"`)
    
    // Try exact matches first
    let lineItem = lineItems.find(li => 
      li.name === name || 
      li.displayName === name ||
      li.id === name
    )
    
    // If not found, try case-insensitive matches
    if (!lineItem) {
      lineItem = lineItems.find(li => 
        li.name.toLowerCase() === name.toLowerCase() || 
        li.displayName.toLowerCase() === name.toLowerCase() ||
        li.id.toLowerCase() === name.toLowerCase()
      )
    }
    
    // If still not found, try partial matches
    if (!lineItem) {
      lineItem = lineItems.find(li => 
        li.name.toLowerCase().includes(name.toLowerCase()) || 
        li.displayName.toLowerCase().includes(name.toLowerCase())
      )
    }
    
    if (!lineItem) {
      console.log(`Line item not found: "${name}". Available items:`, lineItems.map(li => ({ id: li.id, name: li.name, displayName: li.displayName })))
      return null
    }
    
    console.log(`Found line item: ${lineItem.name} (${lineItem.displayName})`)
    
    // If it's calculated, recursively calculate
    if (lineItem.isCalculated && lineItem.formula) {
      console.log(`Line item is calculated with formula: ${lineItem.formula}`)
      return calculateFormula(lineItem.formula, periodId)
    }
    
    // Get stored value
    const entry = dataEntries.find(
      e => e.lineItemId === lineItem.id && e.periodId === periodId
    )
    const value = entry?.value ?? null
    console.log(`Retrieved value for ${lineItem.name}: ${value}`)
    return value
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

    // Dispatch update
    dispatch(updateDataEntry(dataEntry))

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
          <p className="text-muted-foreground mb-4">
            Please create a financial model first to start entering data.
          </p>
          <SampleDataButton />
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
          <p className="text-muted-foreground mb-4">
            No line items or periods configured. Please set up your model structure first.
          </p>
          <SampleDataButton />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>📊 Financial Data Entry</CardTitle>
            <p className="text-sm text-muted-foreground">
              Click on cells to enter financial data. Press Enter to save, Escape to cancel.
            </p>
          </div>
          {dataEntries.length === 0 && (
            <div className="text-right">
              <p className="text-sm text-muted-foreground mb-2">Need sample data?</p>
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
                <th className="border border-gray-300 p-3 text-left font-medium">
                  Line Item
                </th>
                {periods.map(period => (
                  <th key={period.id} className="border border-gray-300 p-3 text-center font-medium">
                    {period.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lineItems.map(lineItem => (
                <tr key={lineItem.id} className="hover:bg-gray-50">
                  <td className="border border-gray-300 p-3 font-medium bg-gray-25">
                    <div>
                      <div className="font-semibold">{lineItem.displayName || lineItem.name}</div>
                      {lineItem.isCalculated && (
                        <div className="text-xs text-blue-600 mt-1">
                          🧮 Calculated: {lineItem.formula}
                        </div>
                      )}
                      {lineItem.isRequired && (
                        <div className="text-xs text-red-600 mt-1">* Required</div>
                      )}
                    </div>
                  </td>
                  {periods.map(period => {
                    const cellId = `${lineItem.id}_${period.id}`
                    const isEditing = editingCell === cellId
                    const cellValue = getCellValue(lineItem.id, period.id)
                    
                    return (
                      <td key={period.id} className="border border-gray-300 p-1">
                        {isEditing ? (
                          <Input
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onKeyDown={(e) => handleKeyPress(e, lineItem.id, period.id)}
                            onBlur={() => handleCellSave(lineItem.id, period.id)}
                            className="w-full h-10 text-sm"
                            placeholder="Enter value"
                            autoFocus
                          />
                        ) : (
                          <div
                            className={`min-h-[40px] p-2 cursor-pointer hover:bg-blue-50 flex items-center justify-center text-center ${
                              lineItem.isCalculated ? 'bg-blue-50 cursor-not-allowed border-l-4 border-blue-400' : ''
                            } ${
                              cellValue === null && lineItem.isRequired ? 'bg-red-50 border-red-200' : ''
                            }`}
                            onClick={() => !lineItem.isCalculated && handleCellEdit(lineItem.id, period.id)}
                            title={lineItem.isCalculated ? `Calculated: ${lineItem.formula}` : 'Click to edit'}
                          >
                            <span className={`text-sm font-medium ${
                              cellValue === null ? 'text-gray-400' : 
                              lineItem.isCalculated ? 'text-blue-700' : 'text-gray-900'
                            }`}>
                              {cellValue !== null ? cellValue.toLocaleString() : (
                                lineItem.isCalculated ? 'Calculating...' :
                                lineItem.isRequired ? 'Required' : 'Click to enter'
                              )}
                            </span>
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
        
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200 flex-1 mr-4">
              <h4 className="font-medium text-blue-900 mb-2">💡 How to Use:</h4>
              <div className="text-sm text-blue-800 space-y-1">
                <p>• <strong>Click on any empty cell</strong> to start entering numbers</p>
                <p>• <strong>Press Enter</strong> to save your entry, <strong>Escape</strong> to cancel</p>
                <p>• <strong>Blue cells with left border</strong> are calculated automatically</p>
                <p>• <strong>Red cells</strong> indicate required fields that need values</p>
                <p>• Try entering some revenue and cost numbers to see calculations work!</p>
              </div>
            </div>
            <div className="text-center">
              <button
                onClick={() => {
                  console.log('Manual refresh triggered')
                  setCalculationTrigger(prev => prev + 1)
                }}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium"
                title="Force recalculation of all formulas"
              >
                🔄 Refresh Calculations
              </button>
              <p className="text-xs text-gray-500 mt-1">Click if calculations seem stuck</p>
            </div>
          </div>
          
          {/* Debug info for calculated fields */}
          <div className="p-3 bg-gray-50 rounded border text-xs">
            <h5 className="font-medium mb-2">🔧 Debug Info:</h5>
            <div className="space-y-2">
              <div>
                <strong>Calculated Fields:</strong>
                {lineItems.filter(li => li.isCalculated).map(li => (
                  <div key={li.id} className="ml-2 flex justify-between">
                    <span>{li.displayName}:</span>
                    <span className="font-mono text-blue-600">{li.formula}</span>
                  </div>
                ))}
              </div>
              <div>
                <strong>Data Entries:</strong> {dataEntries.length} entries
                {dataEntries.map(entry => {
                  const lineItem = lineItems.find(li => li.id === entry.lineItemId)
                  const period = periods.find(p => p.id === entry.periodId)
                  return (
                    <div key={`${entry.lineItemId}_${entry.periodId}`} className="ml-2 text-xs">
                      {lineItem?.displayName} ({period?.label}): {entry.value}
                    </div>
                  )
                })}
              </div>
              <div>
                <strong>Calculation Trigger:</strong> {calculationTrigger}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}