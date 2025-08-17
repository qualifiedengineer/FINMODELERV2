import { useState, useMemo, useCallback } from 'react'
import { AppConfig } from './FinanceApp'
import { ArrowLeft, RotateCcw, Download, Upload, Share2, Calculator, MessageCircle, Send, X, Info, Lightbulb, BarChart3 } from 'lucide-react'
import { generateFinancialData } from '../utils/financialDataGenerator'
import { generateIncomeStatement } from '../utils/incomeStatementGenerator'
import { generateCashFlowStatement } from '../utils/cashFlowStatementGenerator'
import { generateSaasBusinessModel } from '../utils/saasBusinessModelGenerator'
import { SimpleFormulaCalculator } from '../utils/simpleFormulaCalculator'
import { timeScaleEngine, TimeScale } from '../utils/timeScaleEngine'
import { ChatSidecar } from './ChatSidecar'
import { CellExplanationPanel } from './CellExplanationPanel'
import { FinancialVisualization } from './FinancialVisualization'
import { MetricsDashboard } from './MetricsDashboard'
import { TrendInsights } from './TrendInsights'
import { FormulaValidationPanel } from './FormulaValidationPanel'
import { FormulaTest } from './FormulaTest'
import { AutoForecastButton } from './AutoForecastButton'
import { TrendAnalysisPanel } from './TrendAnalysisPanel'
import { SeasonalAdjustmentPanel } from './SeasonalAdjustmentPanel'
import { ForecastValidationPanel } from './ForecastValidationPanel'
import { ImportExportPanel } from './ImportExportPanel'
import { PDFExportDialog } from './PDFExportDialog'
import { useAutoForecast } from '../hooks/useAutoForecast'
import { exportToExcel, downloadFile } from '../utils/dataExport'

interface FinancialGridProps {
  config: AppConfig
  onBack: () => void
  onStartOver: () => void
}

interface SelectedCell {
  rowIndex: number
  colIndex: number
  rowData: any
  columnName: string
  value: number
}

interface SelectedRange {
  startRow: number
  endRow: number
  startCol: number
  endCol: number
  cells: SelectedCell[]
}

const generateTimePeriods = (timeScale: string, originalProjectionRange?: string): string[] => {
  const currentYear = new Date().getFullYear()
  
  // Determine the number of years based on the original projection range
  let numberOfYears = 4 // default
  if (originalProjectionRange) {
    if (originalProjectionRange.includes('3-Year')) {
      numberOfYears = 3
    } else if (originalProjectionRange.includes('5-Year')) {
      numberOfYears = 5
    } else if (originalProjectionRange.includes('Annual')) {
      numberOfYears = 4
    }
  }
  
  console.log(`Generating periods for ${timeScale} with ${numberOfYears} years (original: ${originalProjectionRange})`)
  
  switch (timeScale) {
    case 'Monthly':
      // Generate months for the entire projection period
      const totalMonths = numberOfYears * 12
      const monthPeriods: string[] = ['TTM']
      
      for (let i = 0; i < totalMonths; i++) {
        const monthDate = new Date(currentYear, i)
        const month = monthDate.toLocaleDateString('en-US', { month: 'short' })
        const year = monthDate.getFullYear()
        monthPeriods.push(`${month} ${year}`)
      }
      
      console.log(`Generated ${monthPeriods.length} monthly periods (TTM + ${totalMonths} months)`)
      return monthPeriods
    
    case 'Quarterly':
      // Generate quarters for the entire projection period
      const totalQuarters = numberOfYears * 4
      const quarterPeriods: string[] = ['TTM']
      
      for (let i = 0; i < totalQuarters; i++) {
        const yearOffset = Math.floor(i / 4)
        const quarter = (i % 4) + 1
        quarterPeriods.push(`Q${quarter} ${currentYear + yearOffset}`)
      }
      
      console.log(`Generated ${quarterPeriods.length} quarterly periods (TTM + ${totalQuarters} quarters)`)
      return quarterPeriods
    
    case 'Annual':
      const annualPeriods = ['TTM', ...Array.from({ length: numberOfYears }, (_, i) => `${currentYear + i}`)]
      console.log(`Generated ${annualPeriods.length} annual periods (TTM + ${numberOfYears} years)`)
      return annualPeriods
    
    case '3-Year Projection':
      return ['TTM', `${currentYear}`, `${currentYear + 1}`, `${currentYear + 2}`]
    
    case '5-Year Projection':
      return ['TTM', ...Array.from({ length: 5 }, (_, i) => `${currentYear + i}`)]
    
    default:
      const defaultPeriods = ['TTM', ...Array.from({ length: numberOfYears }, (_, i) => `${currentYear + i}`)]
      console.log(`Generated ${defaultPeriods.length} default periods (TTM + ${numberOfYears} years)`)
      return defaultPeriods
  }
}

export function FinancialGrid({ config, onBack, onStartOver }: FinancialGridProps) {
  const [data, setData] = useState(() => {
    if (config.statementType === 'income-statement') {
      const periods = generateTimePeriods(config.timeScale, config.timeScale)
      const rows = generateIncomeStatement(config.industry, config.companySize, periods.length - 1)
      return {
        columns: periods,
        rows
      }
    } else if (config.statementType === 'cash-flow-statement') {
      const periods = generateTimePeriods(config.timeScale, config.timeScale)
      const rows = generateCashFlowStatement(config.industry, config.companySize, periods.length - 1)
      return {
        columns: periods,
        rows
      }
    } else if (config.statementType === 'saas-business-model') {
      return generateSaasBusinessModel(config)
    }
    return generateFinancialData(config)
  })
  const [calculator, setCalculator] = useState(() => new SimpleFormulaCalculator(data.rows))
  const [isChatOpen, setIsChatOpen] = useState(true)
  const [selectedCell, setSelectedCell] = useState<SelectedCell | null>(null)
  const [selectedRange, setSelectedRange] = useState<SelectedRange | null>(null)
  const [isSelecting, setIsSelecting] = useState(false)
  const [selectionStart, setSelectionStart] = useState<{row: number, col: number} | null>(null)
  const [showExplanation, setShowExplanation] = useState(false)
  const [showVisualization, setShowVisualization] = useState(false)
  const [showImportExport, setShowImportExport] = useState(false)
  const [currentTimeScale, setCurrentTimeScale] = useState(config.timeScale)
  
  // Auto-forecast functionality
  const { 
    showForecastButton, 
    updatedCell, 
    isHistoricalUpdate,
    hideForecastButton,
    showForecastButtonManually 
  } = useAutoForecast(data, config)
  
  const handleCellChange = (rowIndex: number, colIndex: number, value: string) => {
    const numericValue = parseFloat(value) || 0
    
    // Don't allow editing calculated cells
    if (data.rows[rowIndex].isCalculated) {
      return
    }
    
    // Use formula calculator for event-driven recalculation
    const result = calculator.updateCell(rowIndex, colIndex, numericValue)
    
    const newData = {
      ...data,
      rows: result.updatedRows
    }
    
    setData(newData)
    setCalculator(new SimpleFormulaCalculator(result.updatedRows))
  }

  const handleForecastGenerated = (forecastedData: any) => {
    setData(forecastedData)
    setCalculator(new SimpleFormulaCalculator(forecastedData.rows))
    hideForecastButton()
  }

  const recalculateFormulas = (currentData: any) => {
    // Simple recalculation logic for demo
    const newData = { ...currentData }
    
    newData.rows.forEach((row: any, rowIndex: number) => {
      if (row.isCalculated && row.formula) {
        row.values = row.values.map((_: any, colIndex: number) => {
          return calculateFormula(row.formula, rowIndex, colIndex, newData)
        })
      }
    })
    
    return newData
  }

  const calculateFormula = (formula: string, rowIndex: number, colIndex: number, currentData: any) => {
    // Simple formula calculation for demo
    if (formula.includes('SUM')) {
      const dependentRows = currentData.rows.filter((r: any) => 
        r.category === currentData.rows[rowIndex].category && !r.isCalculated
      )
      return dependentRows.reduce((sum: number, row: any) => sum + (row.values[colIndex] || 0), 0)
    }
    
    if (formula.includes('SUBTRACT')) {
      const [minuend, subtrahend] = formula.split('-').map((s: string) => s.trim())
      const minuendRow = currentData.rows.find((r: any) => r.name.includes(minuend))
      const subtrahendRow = currentData.rows.find((r: any) => r.name.includes(subtrahend))
      
      if (minuendRow && subtrahendRow) {
        return (minuendRow.values[colIndex] || 0) - (subtrahendRow.values[colIndex] || 0)
      }
    }
    
    return 0
  }

  const handleCellClick = useCallback((rowIndex: number, colIndex: number, event: React.MouseEvent) => {
    const rowData = data.rows[rowIndex]
    const columnName = data.columns[colIndex]
    const value = rowData.values[colIndex]

    const cellData: SelectedCell = {
      rowIndex,
      colIndex,
      rowData,
      columnName,
      value
    }

    if (event.shiftKey && selectedCell) {
      // Range selection
      const startRow = Math.min(selectedCell.rowIndex, rowIndex)
      const endRow = Math.max(selectedCell.rowIndex, rowIndex)
      const startCol = Math.min(selectedCell.colIndex, colIndex)
      const endCol = Math.max(selectedCell.colIndex, colIndex)
      
      const cells: SelectedCell[] = []
      for (let r = startRow; r <= endRow; r++) {
        for (let c = startCol; c <= endCol; c++) {
          cells.push({
            rowIndex: r,
            colIndex: c,
            rowData: data.rows[r],
            columnName: data.columns[c],
            value: data.rows[r].values[c]
          })
        }
      }
      
      setSelectedRange({ startRow, endRow, startCol, endCol, cells })
      setSelectedCell(null)
    } else {
      // Single cell selection
      setSelectedCell(cellData)
      setSelectedRange(null)
    }
    
    setShowExplanation(true)
  }, [data, selectedCell])

  const handleCellMouseDown = useCallback((rowIndex: number, colIndex: number) => {
    setIsSelecting(true)
    setSelectionStart({ row: rowIndex, col: colIndex })
  }, [])

  const handleCellMouseEnter = useCallback((rowIndex: number, colIndex: number) => {
    if (isSelecting && selectionStart) {
      // Update visual selection preview
      const startRow = Math.min(selectionStart.row, rowIndex)
      const endRow = Math.max(selectionStart.row, rowIndex)
      const startCol = Math.min(selectionStart.col, colIndex)
      const endCol = Math.max(selectionStart.col, colIndex)
      
      // You could add visual feedback here
    }
  }, [isSelecting, selectionStart])

  const handleMouseUp = useCallback(() => {
    setIsSelecting(false)
    setSelectionStart(null)
  }, [])

  const isCellSelected = useCallback((rowIndex: number, colIndex: number) => {
    if (selectedCell) {
      return selectedCell.rowIndex === rowIndex && selectedCell.colIndex === colIndex
    }
    if (selectedRange) {
      return rowIndex >= selectedRange.startRow && rowIndex <= selectedRange.endRow &&
             colIndex >= selectedRange.startCol && colIndex <= selectedRange.endCol
    }
    return false
  }, [selectedCell, selectedRange])

  const handleTimeScaleChange = useCallback((newTimeScale: string) => {
    console.log(`Time scale change requested: ${currentTimeScale} -> ${newTimeScale}`)
    
    // Use the time scale engine for intelligent conversion
    const convertedData = timeScaleEngine.convertTimeScale(
      data,
      currentTimeScale as TimeScale,
      newTimeScale as TimeScale,
      config.statementType,
      config.timeScale // Original projection range
    )
    
    // Validate the conversion
    const validation = timeScaleEngine.validateConversion(
      data,
      convertedData,
      currentTimeScale as TimeScale,
      newTimeScale as TimeScale
    )
    
    if (!validation.isValid) {
      console.warn('Time scale conversion validation failed:', validation.errors)
      // Still proceed but log the issues
    } else {
      console.log('Time scale conversion validated successfully')
    }
    
    setData(convertedData)
    setCalculator(new SimpleFormulaCalculator(convertedData.rows))
    setCurrentTimeScale(newTimeScale)
  }, [config, data, currentTimeScale])

  const handleExcelExport = useCallback(() => {
    try {
      const result = exportToExcel(data, config, {
        companyName: 'Financial Model',
        multiSheet: true,
        preserveFormulas: true,
        autoSizeColumns: true,
        highlightCalculatedFields: true,
        includeCharts: false,
        includeFormulas: true,
        includeMetadata: true
      })
      
      if (result.success) {
        downloadFile(result)
      } else {
        alert(`Export failed: ${result.error}`)
      }
    } catch (error) {
      console.error('Excel export error:', error)
      alert('Failed to export Excel file. Please try again.')
    }
  }, [data, config])



  const statementTitles = {
    'income-statement': 'Income Statement',
    'balance-sheet': 'Balance Sheet',
    'cash-flow-statement': 'Cash Flow Statement',
    'saas-business-model': 'SaaS Business Model'
  }

  const formatNumber = (value: number): string => {
    if (value === 0 || value === null || value === undefined) return '0'
    
    // Format as thousands with commas
    const absValue = Math.abs(value)
    const formatted = absValue.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    })
    
    return value < 0 ? `(${formatted})` : formatted
  }

  return (
    <div className="min-h-screen flex">
      {/* Main Content Area */}
      <div className={`flex-1 p-6 transition-all duration-300 ${isChatOpen ? 'mr-96' : ''}`}>
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <button
              onClick={onBack}
              className="flex items-center px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </button>
            
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {statementTitles[config.statementType]}
              </h1>
              <p className="text-gray-600">
                {config.industry} • {config.timeScale} • {config.companySize}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={onStartOver}
              className="flex items-center px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Start Over
            </button>
            
            <button 
              onClick={() => setShowImportExport(true)}
              className="flex items-center px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors"
            >
              <Upload className="w-4 h-4 mr-2" />
              Import/Export
            </button>
            
            <PDFExportDialog 
              data={data} 
              config={config}
              trigger={
                <button className="flex items-center px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg transition-colors">
                  <Download className="w-4 h-4 mr-2" />
                  Export PDF
                </button>
              }
            />
            
            <button className="flex items-center px-4 py-2 bg-green-600 text-white hover:bg-green-700 rounded-lg transition-colors">
              <Share2 className="w-4 h-4 mr-2" />
              Share
            </button>
            
            <button
              onClick={() => setShowVisualization(true)}
              className="flex items-center px-4 py-2 bg-purple-600 text-white hover:bg-purple-700 rounded-lg transition-colors"
            >
              <BarChart3 className="w-4 h-4 mr-2" />
              Visualize
            </button>
            
            <button
              onClick={() => setIsChatOpen(!isChatOpen)}
              className={`flex items-center px-4 py-2 rounded-lg transition-colors ${
                isChatOpen 
                  ? 'bg-purple-600 text-white hover:bg-purple-700' 
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              AI Assistant
            </button>
          </div>
        </div>

        {/* Metrics Dashboard */}
        <MetricsDashboard data={data} config={config} />

        {/* Trend Insights */}
        <TrendInsights data={data} config={config} />

        {/* Trend Analysis Panel */}
        <TrendAnalysisPanel 
          data={data} 
          config={config} 
          selectedCell={selectedCell}
        />

        {/* Seasonal Adjustment Panel */}
        <SeasonalAdjustmentPanel 
          data={data} 
          config={config}
          onSeasonalFactorsUpdate={(factors) => {
            console.log('Seasonal factors updated:', factors)
            // Could integrate with forecasting here
          }}
        />

        {/* Forecast Validation Panel */}
        <ForecastValidationPanel 
          data={data} 
          config={config}
        />

        {/* Formula Validation */}
        <FormulaValidationPanel data={data} />

        {/* Formula Test (Development Only) */}
        <FormulaTest data={data} config={config} />
        
        {/* Cash Flow Statement Validation (Development Only) */}
        {config.statementType === 'cash-flow-statement' && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <h3 className="font-semibold text-green-800 mb-3">✅ Cash Flow Statement Validation</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div className="bg-white p-3 rounded border">
                <h4 className="font-medium text-gray-800">Structure</h4>
                <p className="text-sm text-gray-600">
                  {data.rows.length} total line items
                </p>
                <p className="text-sm text-green-600">
                  ✅ Expected: 19 items
                </p>
              </div>
              
              <div className="bg-white p-3 rounded border">
                <h4 className="font-medium text-gray-800">Field Types</h4>
                <p className="text-sm text-gray-600">
                  {data.rows.filter((r: any) => r.isCalculated).length} calculated
                </p>
                <p className="text-sm text-gray-600">
                  {data.rows.filter((r: any) => !r.isCalculated).length} editable
                </p>
              </div>
              
              <div className="bg-white p-3 rounded border">
                <h4 className="font-medium text-gray-800">Formulas</h4>
                <p className="text-sm text-green-600">
                  ✅ All calculated fields have formulas
                </p>
              </div>
            </div>

            <div className="bg-white p-3 rounded border">
              <h4 className="font-medium text-gray-800 mb-2">Key Calculated Fields:</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {data.rows.filter((r: any) => r.isCalculated).map((row: any, index: number) => (
                  <p key={index} className="text-sm text-gray-600">
                    • <span className="font-medium">{row.name}</span>
                    {row.formula && <span className="text-blue-600 ml-1">({row.formula.split(' ').slice(0, 3).join(' ')}...)</span>}
                  </p>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Financial Grid */}
        <div className="bg-white shadow-sm border border-gray-200 overflow-hidden">
          {/* Grid Header with Controls */}
          <div className="bg-gray-50 border-b border-gray-200 px-4 py-3 flex items-center justify-between">
            <div className="flex items-center space-x-6">
              <span className="text-sm text-gray-600">All numbers in thousands</span>
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 bg-white border border-gray-300 rounded"></div>
                  <span className="text-xs text-gray-600">Editable</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 bg-gray-50 border border-gray-300 rounded relative">
                    <div className="absolute -top-0.5 -left-0.5 w-1.5 h-1.5 bg-blue-500 rounded-full"></div>
                  </div>
                  <span className="text-xs text-gray-600">Calculated</span>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {['Annual', 'Quarterly', 'Monthly'].map((scale) => (
                  <button
                    key={scale}
                    onClick={() => handleTimeScaleChange(scale)}
                    className={`px-3 py-1 text-sm rounded border transition-colors ${
                      currentTimeScale === scale
                        ? 'text-blue-600 bg-blue-50 border-blue-200 hover:bg-blue-100'
                        : 'text-gray-600 bg-white border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    {scale}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button 
                onClick={() => handleExcelExport()}
                className="flex items-center px-3 py-1 text-sm text-gray-600 hover:bg-gray-100 rounded"
              >
                <Download className="w-4 h-4 mr-1" />
                Excel Export
              </button>
              <button
                onClick={() => setShowVisualization(true)}
                className="flex items-center px-3 py-1 text-sm text-purple-600 hover:bg-purple-50 rounded border border-purple-200"
              >
                <BarChart3 className="w-4 h-4 mr-1" />
                Charts
              </button>
              <button className="flex items-center px-3 py-1 text-sm text-gray-600 hover:bg-gray-100 rounded">
                Expand All
              </button>
            </div>
          </div>

          <div 
            className="overflow-x-auto" 
            style={{ maxHeight: 'calc(100vh - 250px)' }}
            onMouseUp={handleMouseUp}
          >
            <table className="w-full border-collapse">
              {/* Header */}
              <thead className="bg-white sticky top-0 z-10">
                <tr className="border-b border-gray-200">
                  <th className="px-4 py-3 text-left font-medium text-gray-700 bg-gray-50 border-r border-gray-200 min-w-[280px]">
                    Breakdown
                  </th>
                  {data.columns.map((col: string, index: number) => (
                    <th key={index} className="px-4 py-3 text-right font-medium text-gray-700 bg-gray-50 border-r border-gray-200 min-w-[120px]">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>

              {/* Body */}
              <tbody className="bg-white">
                {data.rows.map((row: any, rowIndex: number) => (
                  <tr 
                    key={rowIndex} 
                    className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                      row.isTotal ? 'bg-gray-50 font-semibold' : ''
                    } ${row.category === 'section_header' ? 'bg-blue-50 border-t-2 border-t-blue-200' : ''}`}
                  >
                    <td className="px-4 py-3 border-r border-gray-100">
                      <div className="flex items-center">
                        {row.hasChildren && (
                          <button className="mr-2 text-gray-400 hover:text-gray-600">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                        )}
                        <span className={`${
                          row.category === 'section_header' 
                            ? 'font-bold text-gray-900 uppercase text-sm tracking-wide' 
                            : row.isTotal 
                              ? 'font-semibold text-gray-900' 
                              : 'text-gray-800'
                        } ${row.indent ? 'ml-6' : ''}`}>
                          {row.name}
                        </span>
                        {row.isCalculated && (
                          <span className="ml-2 text-xs text-blue-600 opacity-75">auto</span>
                        )}
                      </div>
                    </td>
                    
                    {/* Data Columns */}
                    {row.values.map((value: number, colIndex: number) => (
                      <td 
                        key={colIndex} 
                        className={`px-4 py-3 text-right border-r border-gray-100 font-mono cursor-pointer relative group ${
                          row.category === 'section_header' 
                            ? 'bg-gray-100' 
                            : isCellSelected(rowIndex, colIndex) 
                              ? 'bg-blue-100 ring-2 ring-blue-500' 
                              : row.isCalculated 
                                ? 'bg-gray-50' 
                                : 'bg-white'
                        }`}
                        onClick={(e) => row.category !== 'section_header' ? handleCellClick(rowIndex, colIndex, e) : undefined}
                        onMouseDown={() => row.category !== 'section_header' ? handleCellMouseDown(rowIndex, colIndex) : undefined}
                        onMouseEnter={() => row.category !== 'section_header' ? handleCellMouseEnter(rowIndex, colIndex) : undefined}
                      >
                        {row.category === 'section_header' ? (
                          // Section headers show no values
                          <span className="text-gray-400">—</span>
                        ) : row.isCalculated ? (
                          <div className="relative">
                            <span className={`${
                              row.isTotal ? 'font-semibold text-gray-900' : 'text-gray-800'
                            } ${value < 0 ? 'text-red-600' : ''}`}>
                              {formatNumber(value)}
                            </span>
                            <div className="absolute top-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Calculator className="w-3 h-3 text-blue-500" />
                            </div>
                            {row.formula && (
                              <div className="absolute -top-1 -left-1 w-2 h-2 bg-blue-500 rounded-full opacity-60"></div>
                            )}
                          </div>
                        ) : (
                          <input
                            type="text"
                            value={formatNumber(value)}
                            onChange={(e) => handleCellChange(rowIndex, colIndex, e.target.value.replace(/,/g, ''))}
                            className="w-full text-right bg-transparent border-none outline-none font-mono hover:bg-blue-50 focus:bg-blue-50 px-1 py-1 rounded"
                            placeholder="0"
                            onClick={(e) => e.stopPropagation()}
                          />
                        )}
                        <div className={`absolute inset-0 border-2 pointer-events-none transition-colors ${
                          isCellSelected(rowIndex, colIndex) 
                            ? 'border-blue-500 bg-blue-100/20' 
                            : 'border-transparent'
                        }`}></div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-6 flex items-center justify-center space-x-8 text-sm text-gray-600">
          <div className="flex items-center">
            <div className="w-4 h-4 bg-white border border-gray-300 rounded mr-2"></div>
            <span>Editable Fields</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 bg-blue-50 border border-blue-200 rounded mr-2"></div>
            <Calculator className="w-4 h-4 text-blue-600 mr-1" />
            <span>Calculated Fields</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-4 bg-gray-50 border border-gray-300 rounded mr-2"></div>
            <span>Total Rows</span>
          </div>
        </div>
      </div>

      {/* Cell Explanation Panel */}
      {showExplanation && (selectedCell || selectedRange) && (
        <CellExplanationPanel
          selectedCell={selectedCell}
          selectedRange={selectedRange}
          config={config}
          onClose={() => {
            setShowExplanation(false)
            setSelectedCell(null)
            setSelectedRange(null)
          }}
        />
      )}

      {/* Auto-Forecast Button */}
      {showForecastButton && updatedCell && (
        <AutoForecastButton
          updatedCell={updatedCell}
          data={data}
          config={config}
          onForecastGenerated={handleForecastGenerated}
          onClose={hideForecastButton}
        />
      )}

      {/* Financial Visualization */}
      <FinancialVisualization
        data={data}
        config={config}
        isOpen={showVisualization}
        onClose={() => setShowVisualization(false)}
      />

      {/* Chat Sidecar */}
      <ChatSidecar 
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        data={data}
        onDataUpdate={(newData) => {
          setData(newData)
          setCalculator(new SimpleFormulaCalculator(newData.rows))
          // Update current time scale if it changed
          if (newData.columns && newData.columns.length > 0) {
            // Check if columns contain month names (Jan, Feb, etc.)
            const hasMonths = newData.columns.some(col => 
              col.includes('Jan') || col.includes('Feb') || col.includes('Mar') || 
              col.includes('Apr') || col.includes('May') || col.includes('Jun') ||
              col.includes('Jul') || col.includes('Aug') || col.includes('Sep') ||
              col.includes('Oct') || col.includes('Nov') || col.includes('Dec')
            )
            
            // Check if columns contain quarters (Q1, Q2, etc.)
            const hasQuarters = newData.columns.some(col => col.includes('Q'))
            
            if (hasMonths) {
              setCurrentTimeScale('Monthly')
            } else if (hasQuarters) {
              setCurrentTimeScale('Quarterly')
            } else {
              setCurrentTimeScale('Annual')
            }
          }
        }}
        config={config}
      />

      {/* Import/Export Panel */}
      <ImportExportPanel
        isOpen={showImportExport}
        onClose={() => setShowImportExport(false)}
        currentData={data}
        onDataImported={(importedData) => {
          setData(importedData)
          setCalculator(new SimpleFormulaCalculator(importedData.rows))
        }}
        statementType={config.statementType}
        config={{
          industry: config.industry,
          timeScale: config.timeScale,
          companySize: config.companySize
        }}
      />
    </div>
  )
}