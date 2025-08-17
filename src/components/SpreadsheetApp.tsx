import { useState, useCallback, useMemo } from 'react'
import { DataGrid, Column } from 'react-data-grid'
import { useSelector, useDispatch } from 'react-redux'
import { RootState } from '@/store/store'
import { updateDataEntry, setModelConfig, addLineItem, resetCurrentModel } from '@/store/slices/financialModelSlice'
import { DataEntry } from '@/types/financial'
import { MenuBar } from './MenuBar'
import { TemplateModal } from './TemplateModal'
import { ModelConfigModal } from './ModelConfigModal'
import 'react-data-grid/lib/styles.css'
import '../styles/spreadsheet.css'

interface SpreadsheetRow {
  id: string
  lineItem: string
  category: string
  formula?: string
  isCalculated: boolean
  [key: string]: any // For dynamic period columns
}

export function SpreadsheetApp() {
  const dispatch = useDispatch()
  const { currentModel } = useSelector((state: RootState) => state.financialModel)
  const [showTemplateModal, setShowTemplateModal] = useState(false)
  const [showModelConfigModal, setShowModelConfigModal] = useState(false)

  const lineItems = currentModel.lineItems || []
  const periods = currentModel.config?.periods || []
  const dataEntries = currentModel.data || []

  // Debug logging
  console.log('🔍 SpreadsheetApp render:')
  console.log('  - Line items:', lineItems.length, lineItems)
  console.log('  - Periods:', periods.length, periods)
  console.log('  - Data entries:', dataEntries.length, dataEntries)

  // Enhanced formula calculator
  const calculateFormula = useCallback((formula: string, periodId: string, currentLineItems: any[], currentDataEntries: any[]): number | null => {
    try {
      console.log(`🧮 Calculating formula: "${formula}" for period: ${periodId}`)
      
      const getValueByNameInternal = (name: string): number | null => {
        let lineItem = currentLineItems.find(li => 
          li.name === name || 
          li.displayName === name ||
          li.id === name
        )
        
        if (!lineItem) {
          lineItem = currentLineItems.find(li => 
            li.name.toLowerCase() === name.toLowerCase() || 
            li.displayName.toLowerCase() === name.toLowerCase()
          )
        }
        
        if (!lineItem) {
          console.log(`❌ Line item not found: "${name}". Available:`, currentLineItems.map(li => li.name))
          return null
        }
        
        if (lineItem.isCalculated && lineItem.formula) {
          return calculateFormula(lineItem.formula, periodId, currentLineItems, currentDataEntries)
        }
        
        const entry = currentDataEntries.find(
          e => e.lineItemId === lineItem.id && e.periodId === periodId
        )
        return entry?.value ?? null
      }
      
      // Handle simple formulas
      if (formula.includes(' - ')) {
        const [leftSide, rightSide] = formula.split(' - ')
        const leftValue = getValueByNameInternal(leftSide.trim())
        const rightValue = getValueByNameInternal(rightSide.trim())
        
        if (leftValue !== null && rightValue !== null) {
          const result = leftValue - rightValue
          console.log(`✅ ${leftSide.trim()} (${leftValue}) - ${rightSide.trim()} (${rightValue}) = ${result}`)
          return result
        }
      }
      
      if (formula.includes(' + ')) {
        const [leftSide, rightSide] = formula.split(' + ')
        const leftValue = getValueByNameInternal(leftSide.trim())
        const rightValue = getValueByNameInternal(rightSide.trim())
        
        if (leftValue !== null && rightValue !== null) {
          const result = leftValue + rightValue
          console.log(`✅ ${leftSide.trim()} (${leftValue}) + ${rightSide.trim()} (${rightValue}) = ${result}`)
          return result
        }
      }
      
      if (formula.includes(' * ')) {
        const [leftSide, rightSide] = formula.split(' * ')
        const leftValue = getValueByNameInternal(leftSide.trim())
        const rightValue = getValueByNameInternal(rightSide.trim())
        
        if (leftValue !== null && rightValue !== null) {
          const result = leftValue * rightValue
          console.log(`✅ ${leftSide.trim()} (${leftValue}) * ${rightSide.trim()} (${rightValue}) = ${result}`)
          return result
        }
      }
      
      if (formula.includes(' / ')) {
        const [leftSide, rightSide] = formula.split(' / ')
        const leftValue = getValueByNameInternal(leftSide.trim())
        const rightValue = getValueByNameInternal(rightSide.trim())
        
        if (leftValue !== null && rightValue !== null && rightValue !== 0) {
          const result = leftValue / rightValue
          console.log(`✅ ${leftSide.trim()} (${leftValue}) / ${rightSide.trim()} (${rightValue}) = ${result}`)
          return result
        }
      }
      
      return null
    } catch (error) {
      console.error('❌ Formula calculation error:', error)
      return null
    }
  }, [])

  // Get value for a specific cell
  const getCellValue = useCallback((lineItemId: string, periodId: string): number | null => {
    const lineItem = lineItems.find(li => li.id === lineItemId)
    
    // If it's a calculated field, compute the value
    if (lineItem?.isCalculated && lineItem.formula) {
      return calculateFormula(lineItem.formula, periodId, lineItems, dataEntries)
    }
    
    // Otherwise get the stored value
    const entry = dataEntries.find(
      e => e.lineItemId === lineItemId && e.periodId === periodId
    )
    return entry?.value ?? null
  }, [lineItems, dataEntries, calculateFormula])

  // Create spreadsheet rows
  const rows: SpreadsheetRow[] = useMemo(() => {
    return lineItems.map(lineItem => {
      const row: SpreadsheetRow = {
        id: lineItem.id,
        lineItem: lineItem.displayName || lineItem.name,
        category: lineItem.category,
        formula: lineItem.formula,
        isCalculated: lineItem.isCalculated
      }
      
      // Add period columns
      periods.forEach(period => {
        const value = getCellValue(lineItem.id, period.id)
        row[period.id] = value
      })
      
      return row
    })
  }, [lineItems, periods, getCellValue])

  // Create columns
  const columns: Column<SpreadsheetRow>[] = useMemo(() => {
    const baseColumns: Column<SpreadsheetRow>[] = [
      {
        key: 'lineItem',
        name: 'Line Item',
        width: 200,
        frozen: true,
        renderCell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-medium">{row.lineItem}</span>
            {row.isCalculated && (
              <span className="text-xs text-blue-600">🧮 {row.formula}</span>
            )}
          </div>
        )
      },
      {
        key: 'category',
        name: 'Category',
        width: 120,
        frozen: true
      }
    ]

    // Add period columns
    const periodColumns: Column<SpreadsheetRow>[] = periods.map(period => ({
      key: period.id,
      name: period.label,
      width: 120,
      editable: (row) => !row.isCalculated,
      renderEditCell: ({ row, column, onRowChange }) => {
        const [value, setValue] = useState(row[column.key]?.toString() || '')
        
        return (
          <input
            className="w-full h-full px-2 border-0 outline-none"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onBlur={() => {
              const numericValue = value === '' ? null : parseFloat(value)
              if (value !== '' && isNaN(numericValue!)) {
                alert('Please enter a valid number')
                return
              }
              
              // Update the data entry
              const dataEntry: DataEntry = {
                id: `${row.id}_${period.id}_${Date.now()}`,
                lineItemId: row.id,
                periodId: period.id,
                value: numericValue!,
                type: 'actual',
                lastModified: new Date().toISOString(),
                isLocked: false
              }
              
              dispatch(updateDataEntry(dataEntry))
              onRowChange({ ...row, [column.key]: numericValue })
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.currentTarget.blur()
              }
            }}
            autoFocus
          />
        )
      },
      renderCell: ({ row, column }) => {
        const value = row[column.key]
        if (value === null || value === undefined) {
          return <span className="text-gray-400">-</span>
        }
        return (
          <span className={row.isCalculated ? 'text-blue-700 font-medium' : ''}>
            {typeof value === 'number' ? value.toLocaleString() : value}
          </span>
        )
      }
    }))

    return [...baseColumns, ...periodColumns]
  }, [periods, dispatch])

  const handleRowsChange = useCallback((newRows: SpreadsheetRow[]) => {
    console.log('Rows changed:', newRows)
  }, [])

  const createSampleData = useCallback(() => {
    console.log('🔧 Creating sample data...')
    
    // Clear existing model
    dispatch(resetCurrentModel())
    
    // Create sample periods
    const samplePeriods = [
      {
        id: 'q1-2024',
        label: 'Q1 2024',
        startDate: '2024-01-01',
        endDate: '2024-03-31',
        type: 'actual' as const,
        sortOrder: 1
      },
      {
        id: 'q2-2024',
        label: 'Q2 2024',
        startDate: '2024-04-01',
        endDate: '2024-06-30',
        type: 'actual' as const,
        sortOrder: 2
      },
      {
        id: 'q3-2024',
        label: 'Q3 2024',
        startDate: '2024-07-01',
        endDate: '2024-09-30',
        type: 'forecast' as const,
        sortOrder: 3
      },
      {
        id: 'q4-2024',
        label: 'Q4 2024',
        startDate: '2024-10-01',
        endDate: '2024-12-31',
        type: 'forecast' as const,
        sortOrder: 4
      }
    ]

    // Create sample config
    const sampleConfig = {
      id: 'sample-model',
      name: 'Sample Income Statement',
      description: 'A sample income statement for testing',
      timePeriod: 'QoQ' as const,
      outputType: 'IncomeStatement' as const,
      periods: samplePeriods,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: 1
    }

    // Create sample line items
    const sampleLineItems = [
      {
        id: 'revenue',
        name: 'revenue',
        displayName: 'Total Revenue',
        category: 'Revenue',
        isCustom: false,
        description: 'Total revenue from sales',
        dataType: 'currency' as const,
        dependencies: [],
        isCalculated: false,
        isRequired: true,
        sortOrder: 1,
        formatting: {
          decimals: 0,
          showCurrency: true,
          showPercentage: false,
          negativeInParentheses: false
        }
      },
      {
        id: 'cogs',
        name: 'cogs',
        displayName: 'Cost of Goods Sold',
        category: 'Expenses',
        isCustom: false,
        description: 'Direct costs of producing goods',
        dataType: 'currency' as const,
        dependencies: [],
        isCalculated: false,
        isRequired: true,
        sortOrder: 2,
        formatting: {
          decimals: 0,
          showCurrency: true,
          showPercentage: false,
          negativeInParentheses: false
        }
      },
      {
        id: 'gross-profit',
        name: 'gross_profit',
        displayName: 'Gross Profit',
        category: 'Profit',
        isCustom: false,
        formula: 'revenue - cogs',
        description: 'Revenue minus cost of goods sold',
        dataType: 'currency' as const,
        dependencies: ['revenue', 'cogs'],
        isCalculated: true,
        isRequired: false,
        sortOrder: 3,
        formatting: {
          decimals: 0,
          showCurrency: true,
          showPercentage: false,
          negativeInParentheses: false
        }
      },
      {
        id: 'operating-expenses',
        name: 'operating_expenses',
        displayName: 'Operating Expenses',
        category: 'Expenses',
        isCustom: false,
        description: 'General operating expenses',
        dataType: 'currency' as const,
        dependencies: [],
        isCalculated: false,
        isRequired: true,
        sortOrder: 4,
        formatting: {
          decimals: 0,
          showCurrency: true,
          showPercentage: false,
          negativeInParentheses: false
        }
      },
      {
        id: 'net-income',
        name: 'net_income',
        displayName: 'Net Income',
        category: 'Profit',
        isCustom: false,
        formula: 'gross_profit - operating_expenses',
        description: 'Final profit after all expenses',
        dataType: 'currency' as const,
        dependencies: ['gross_profit', 'operating_expenses'],
        isCalculated: true,
        isRequired: false,
        sortOrder: 5,
        formatting: {
          decimals: 0,
          showCurrency: true,
          showPercentage: false,
          negativeInParentheses: false
        }
      }
    ]

    // Sample data entries
    const sampleDataEntries = [
      {
        id: 'revenue-q1',
        lineItemId: 'revenue',
        periodId: 'q1-2024',
        value: 100000,
        type: 'actual' as const,
        lastModified: new Date().toISOString(),
        isLocked: false
      },
      {
        id: 'cogs-q1',
        lineItemId: 'cogs',
        periodId: 'q1-2024',
        value: 60000,
        type: 'actual' as const,
        lastModified: new Date().toISOString(),
        isLocked: false
      },
      {
        id: 'opex-q1',
        lineItemId: 'operating-expenses',
        periodId: 'q1-2024',
        value: 25000,
        type: 'actual' as const,
        lastModified: new Date().toISOString(),
        isLocked: false
      },
      {
        id: 'revenue-q2',
        lineItemId: 'revenue',
        periodId: 'q2-2024',
        value: 110000,
        type: 'actual' as const,
        lastModified: new Date().toISOString(),
        isLocked: false
      },
      {
        id: 'cogs-q2',
        lineItemId: 'cogs',
        periodId: 'q2-2024',
        value: 66000,
        type: 'actual' as const,
        lastModified: new Date().toISOString(),
        isLocked: false
      },
      {
        id: 'opex-q2',
        lineItemId: 'operating-expenses',
        periodId: 'q2-2024',
        value: 27000,
        type: 'actual' as const,
        lastModified: new Date().toISOString(),
        isLocked: false
      }
    ]

    // Dispatch to store
    dispatch(setModelConfig(sampleConfig))
    sampleLineItems.forEach(lineItem => {
      dispatch(addLineItem(lineItem))
    })
    sampleDataEntries.forEach(dataEntry => {
      dispatch(updateDataEntry(dataEntry))
    })

    console.log('✅ Sample data created successfully')
  }, [dispatch])

  const menuActions = {
    newModel: () => setShowModelConfigModal(true),
    loadTemplate: () => setShowTemplateModal(true),
    saveModel: () => console.log('Save model'),
    exportData: () => console.log('Export data'),
    importData: () => console.log('Import data')
  }

  return (
    <div className="h-screen flex flex-col bg-white">
      <MenuBar onAction={menuActions} />
      
      <div className="flex-1 overflow-hidden">
        {lineItems.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <h2 className="text-2xl font-semibold text-gray-700 mb-4">
                Welcome to Financial Modeling Tool
              </h2>
              <p className="text-gray-500 mb-6">
                Create a new model or load a template to get started
              </p>
              <div className="space-x-4">
                <button
                  onClick={() => setShowModelConfigModal(true)}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  New Model
                </button>
                <button
                  onClick={() => setShowTemplateModal(true)}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Load Template
                </button>
                <button
                  onClick={createSampleData}
                  className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                >
                  Create Sample Data
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="h-full">
            <DataGrid
              columns={columns}
              rows={rows}
              onRowsChange={handleRowsChange}
              className="h-full"
              style={{ height: '100%' }}
              rowHeight={50}
              headerRowHeight={40}
              defaultColumnOptions={{
                sortable: false,
                resizable: true
              }}
            />
          </div>
        )}
      </div>

      {showTemplateModal && (
        <TemplateModal onClose={() => setShowTemplateModal(false)} />
      )}
      
      {showModelConfigModal && (
        <ModelConfigModal onClose={() => setShowModelConfigModal(false)} />
      )}
    </div>
  )
}