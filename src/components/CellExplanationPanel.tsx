import { useState, useEffect } from 'react'
import { X, Calculator, TrendingUp, Info, Lightbulb, BarChart3 } from 'lucide-react'
import { AppConfig } from './FinanceApp'
import { generateCellExplanation } from '../utils/cellExplanationGenerator'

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

interface CellExplanationPanelProps {
  selectedCell: SelectedCell | null
  selectedRange: SelectedRange | null
  config: AppConfig
  onClose: () => void
}

export function CellExplanationPanel({ 
  selectedCell, 
  selectedRange, 
  config, 
  onClose 
}: CellExplanationPanelProps) {
  const [explanation, setExplanation] = useState<string>('')
  const [insights, setInsights] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const generateExplanation = async () => {
      setIsLoading(true)
      try {
        const result = await generateCellExplanation(
          selectedCell, 
          selectedRange, 
          config
        )
        setExplanation(result.explanation)
        setInsights(result.insights)
      } catch (error) {
        setExplanation('Unable to generate explanation at this time.')
        setInsights([])
      } finally {
        setIsLoading(false)
      }
    }

    generateExplanation()
  }, [selectedCell, selectedRange, config])

  const getSelectionInfo = () => {
    if (selectedCell) {
      return {
        title: selectedCell.rowData.name,
        subtitle: selectedCell.columnName,
        value: selectedCell.value,
        isCalculated: selectedCell.rowData.isCalculated,
        formula: selectedCell.rowData.formula
      }
    }
    
    if (selectedRange) {
      const totalValue = selectedRange.cells.reduce((sum, cell) => sum + (cell.value || 0), 0)
      const cellCount = selectedRange.cells.length
      return {
        title: `Selected Range (${cellCount} cells)`,
        subtitle: `${selectedRange.cells[0]?.columnName} - ${selectedRange.cells[selectedRange.cells.length - 1]?.columnName}`,
        value: totalValue,
        isCalculated: false,
        formula: null
      }
    }
    
    return null
  }

  const selectionInfo = getSelectionInfo()
  if (!selectionInfo) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-2xl max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-lg">
                {selectionInfo.isCalculated ? (
                  <Calculator className="w-5 h-5 text-white" />
                ) : (
                  <BarChart3 className="w-5 h-5 text-white" />
                )}
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  {selectionInfo.title}
                </h3>
                <p className="text-sm text-gray-600">
                  {selectionInfo.subtitle}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {/* Value Display */}
          <div className="bg-gray-50 rounded-xl p-4 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Current Value</p>
                <p className="text-2xl font-bold text-gray-900">
                  ${selectionInfo.value.toLocaleString()}
                </p>
              </div>
              {selectionInfo.isCalculated && selectionInfo.formula && (
                <div className="text-right">
                  <p className="text-sm text-gray-600 mb-1">Formula</p>
                  <p className="text-sm font-mono bg-white px-3 py-1 rounded border">
                    {selectionInfo.formula}
                  </p>
                  <p className="text-xs text-blue-600 mt-1">Auto-calculated</p>
                </div>
              )}
            </div>
          </div>

          {/* Explanation */}
          <div className="mb-6">
            <div className="flex items-center mb-3">
              <Info className="w-5 h-5 text-blue-600 mr-2" />
              <h4 className="text-lg font-semibold text-gray-900">Explanation</h4>
            </div>
            
            {isLoading ? (
              <div className="flex items-center space-x-2 text-gray-500">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                <span>Generating explanation...</span>
              </div>
            ) : (
              <div className="prose prose-sm max-w-none">
                <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">
                  {explanation}
                </p>
              </div>
            )}
          </div>

          {/* Insights */}
          {insights.length > 0 && (
            <div>
              <div className="flex items-center mb-3">
                <Lightbulb className="w-5 h-5 text-yellow-600 mr-2" />
                <h4 className="text-lg font-semibold text-gray-900">Key Insights</h4>
              </div>
              
              <div className="space-y-3">
                {insights.map((insight, index) => (
                  <div key={index} className="flex items-start space-x-3 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                    <TrendingUp className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-gray-700">{insight}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Range-specific information */}
          {selectedRange && (
            <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-200">
              <h5 className="font-semibold text-blue-900 mb-2">Range Summary</h5>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-blue-700">Cells Selected: {selectedRange.cells.length}</p>
                  <p className="text-blue-700">Total Value: ${selectionInfo.value.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-blue-700">Average: ${Math.round(selectionInfo.value / selectedRange.cells.length).toLocaleString()}</p>
                  <p className="text-blue-700">Range: {selectedRange.cells[0]?.rowData.name} to {selectedRange.cells[selectedRange.cells.length - 1]?.rowData.name}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">
              Click and drag to select multiple cells • Shift+click for range selection
            </p>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}