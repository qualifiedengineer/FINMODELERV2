import { useState, useEffect, useCallback } from 'react'
import { AppConfig } from '../components/FinanceApp'

interface SelectedCell {
  rowIndex: number
  colIndex: number
  rowData: any
  columnName: string
  value: number
}

interface AutoForecastState {
  showForecastButton: boolean
  updatedCell: SelectedCell | null
  isHistoricalUpdate: boolean
}

export function useAutoForecast(data: any, config: AppConfig) {
  const [autoForecastState, setAutoForecastState] = useState<AutoForecastState>({
    showForecastButton: false,
    updatedCell: null,
    isHistoricalUpdate: false
  })

  const [lastUpdateTime, setLastUpdateTime] = useState<number>(0)
  const [previousData, setPreviousData] = useState<any>(null)

  // Detect when data changes and determine if it's a historical update
  useEffect(() => {
    if (!previousData || !data) {
      setPreviousData(data)
      return
    }

    // Find which cell was updated
    const updatedCell = findUpdatedCell(previousData, data)
    
    if (updatedCell) {
      const isHistorical = isHistoricalDataUpdate(updatedCell, data)
      const hasFuturePeriods = updatedCell.colIndex < data.columns.length - 1
      
      // Show forecast button if:
      // 1. It's a historical data update (not calculated field)
      // 2. There are future periods to forecast
      // 3. The row is not a total/calculated row
      if (isHistorical && hasFuturePeriods && !updatedCell.rowData.isCalculated) {
        setAutoForecastState({
          showForecastButton: true,
          updatedCell,
          isHistoricalUpdate: true
        })
        setLastUpdateTime(Date.now())
      }
    }

    setPreviousData(data)
  }, [data, previousData])

  // Auto-hide forecast button after 10 seconds
  useEffect(() => {
    if (autoForecastState.showForecastButton) {
      const timer = setTimeout(() => {
        setAutoForecastState(prev => ({ ...prev, showForecastButton: false }))
      }, 10000) // 10 seconds

      return () => clearTimeout(timer)
    }
  }, [autoForecastState.showForecastButton, lastUpdateTime])

  const hideForecastButton = useCallback(() => {
    setAutoForecastState({
      showForecastButton: false,
      updatedCell: null,
      isHistoricalUpdate: false
    })
  }, [])

  const showForecastButtonManually = useCallback((cell: SelectedCell) => {
    const isHistorical = isHistoricalDataUpdate(cell, data)
    const hasFuturePeriods = cell.colIndex < data.columns.length - 1
    
    if (isHistorical && hasFuturePeriods && !cell.rowData.isCalculated) {
      setAutoForecastState({
        showForecastButton: true,
        updatedCell: cell,
        isHistoricalUpdate: true
      })
    }
  }, [data])

  return {
    ...autoForecastState,
    hideForecastButton,
    showForecastButtonManually
  }
}

// Helper function to find which cell was updated
function findUpdatedCell(previousData: any, currentData: any): SelectedCell | null {
  if (!previousData?.rows || !currentData?.rows) return null

  for (let rowIndex = 0; rowIndex < currentData.rows.length; rowIndex++) {
    const currentRow = currentData.rows[rowIndex]
    const previousRow = previousData.rows[rowIndex]

    if (!previousRow) continue

    for (let colIndex = 0; colIndex < currentRow.values.length; colIndex++) {
      const currentValue = currentRow.values[colIndex]
      const previousValue = previousRow.values[colIndex]

      if (currentValue !== previousValue) {
        return {
          rowIndex,
          colIndex,
          rowData: currentRow,
          columnName: currentData.columns[colIndex],
          value: currentValue
        }
      }
    }
  }

  return null
}

// Helper function to determine if an update is to historical data
function isHistoricalDataUpdate(cell: SelectedCell, data: any): boolean {
  // Consider it historical if:
  // 1. It's not the last column (current/future period)
  // 2. The column name suggests it's a past period (TTM, or past years)
  // 3. It's not a calculated field
  
  if (cell.rowData.isCalculated) return false
  
  const columnName = cell.columnName.toLowerCase()
  const currentYear = new Date().getFullYear()
  
  // Check if it's TTM
  if (columnName.includes('ttm')) return true
  
  // Check if it's a past year
  const yearMatch = columnName.match(/(\d{4})/)
  if (yearMatch) {
    const year = parseInt(yearMatch[1])
    return year <= currentYear
  }
  
  // Check if it's a past quarter or month
  if (columnName.includes('q1') || columnName.includes('q2') || 
      columnName.includes('q3') || columnName.includes('q4')) {
    return true
  }
  
  // For monthly data, check if it's in the past
  const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun',
                     'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
  const hasMonth = monthNames.some(month => columnName.includes(month))
  if (hasMonth) {
    return true // Assume monthly data is historical for now
  }
  
  // If it's not the last few columns, consider it historical
  return cell.colIndex < data.columns.length - 2
}

// Helper function to classify line item for forecasting
export function classifyLineItemForForecasting(lineItem: string): 'revenue' | 'expense' | 'balance_sheet' | 'cash_flow' {
  const item = lineItem.toLowerCase()
  
  if (item.includes('revenue') || item.includes('sales') || item.includes('income')) {
    return 'revenue'
  } else if (item.includes('cash') && item.includes('flow')) {
    return 'cash_flow'
  } else if (item.includes('assets') || item.includes('liabilities') || 
             item.includes('equity') || item.includes('inventory')) {
    return 'balance_sheet'
  } else {
    return 'expense'
  }
}

// Helper function to get forecast button position
export function getForecastButtonPosition(
  cell: SelectedCell, 
  containerRef: React.RefObject<HTMLElement>
): { top: number; left: number } | null {
  if (!containerRef.current) return null

  // Calculate position relative to the updated cell
  // This is a simplified version - in a real implementation,
  // you'd need to get the actual cell DOM element position
  
  return {
    top: cell.rowIndex * 40 + 100, // Approximate row height
    left: cell.colIndex * 120 + 300 // Approximate column width
  }
}