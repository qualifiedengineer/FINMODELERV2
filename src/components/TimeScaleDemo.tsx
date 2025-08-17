import { useState } from 'react'
import { timeScaleEngine, TimeScale, FinancialData } from '../utils/timeScaleEngine'
import { ArrowRight, CheckCircle, AlertCircle, Info } from 'lucide-react'

// Demo data
const demoData: FinancialData = {
  columns: ['TTM', 'Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
  rows: [
    {
      name: 'Total Revenue',
      values: [10000, 2500, 2600, 2700, 2800],
      isCalculated: false,
      isTotal: true,
      category: 'revenue',
      description: 'Total sales revenue'
    },
    {
      name: 'Cost of Revenue',
      values: [6500, 1625, 1690, 1755, 1820],
      isCalculated: false,
      isTotal: false,
      category: 'cogs',
      description: 'Direct costs'
    },
    {
      name: 'Gross Profit',
      values: [3500, 875, 910, 945, 980],
      isCalculated: true,
      isTotal: true,
      category: 'gross_profit',
      formula: 'Total Revenue - Cost of Revenue',
      description: 'Revenue minus costs'
    }
  ]
}

export function TimeScaleDemo() {
  const [currentData, setCurrentData] = useState<FinancialData>(demoData)
  const [currentScale, setCurrentScale] = useState<TimeScale>('Quarterly')
  const [validationResult, setValidationResult] = useState<any>(null)
  const [isConverting, setIsConverting] = useState(false)

  const handleTimeScaleChange = async (newScale: TimeScale) => {
    if (newScale === currentScale) return

    setIsConverting(true)
    
    try {
      // Convert the data
      const convertedData = timeScaleEngine.convertTimeScale(
        currentData,
        currentScale,
        newScale,
        'income-statement',
        '5-Year Projection'
      )

      // Validate the conversion
      const validation = timeScaleEngine.validateConversion(
        currentData,
        convertedData,
        currentScale,
        newScale
      )

      setCurrentData(convertedData)
      setCurrentScale(newScale)
      setValidationResult(validation)
    } catch (error) {
      console.error('Conversion error:', error)
    } finally {
      setIsConverting(false)
    }
  }

  const formatNumber = (value: number): string => {
    if (value === 0) return '0'
    return Math.abs(value).toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    })
  }

  const getScaleColor = (scale: TimeScale) => {
    switch (scale) {
      case 'Monthly': return 'bg-blue-600 hover:bg-blue-700'
      case 'Quarterly': return 'bg-green-600 hover:bg-green-700'
      case 'Annual': return 'bg-purple-600 hover:bg-purple-700'
      default: return 'bg-gray-600 hover:bg-gray-700'
    }
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Proportional Time Scale Data Engine Demo
        </h1>
        <p className="text-gray-600">
          Intelligent conversion between Monthly, Quarterly, and Annual time scales
        </p>
      </div>

      {/* Time Scale Controls */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Time Scale Conversion</h2>
        
        <div className="flex items-center justify-center space-x-4 mb-6">
          {(['Monthly', 'Quarterly', 'Annual'] as TimeScale[]).map((scale) => (
            <button
              key={scale}
              onClick={() => handleTimeScaleChange(scale)}
              disabled={isConverting || scale === currentScale}
              className={`px-6 py-3 rounded-lg text-white font-medium transition-all duration-200 ${
                scale === currentScale
                  ? 'bg-gray-400 cursor-not-allowed'
                  : getScaleColor(scale)
              } ${isConverting ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {scale}
              {scale === currentScale && (
                <span className="ml-2 text-sm">(Current)</span>
              )}
            </button>
          ))}
        </div>

        {isConverting && (
          <div className="text-center">
            <div className="inline-flex items-center space-x-2 text-blue-600">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
              <span>Converting data...</span>
            </div>
          </div>
        )}
      </div>

      {/* Validation Results */}
      {validationResult && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Conversion Validation</h2>
          
          <div className="flex items-center space-x-2 mb-4">
            {validationResult.isValid ? (
              <CheckCircle className="w-5 h-5 text-green-600" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600" />
            )}
            <span className={`font-medium ${
              validationResult.isValid ? 'text-green-600' : 'text-red-600'
            }`}>
              {validationResult.isValid ? 'Conversion Valid' : 'Conversion Issues Detected'}
            </span>
          </div>

          {validationResult.errors && validationResult.errors.length > 0 && (
            <div className="mb-4">
              <h3 className="font-medium text-red-600 mb-2">Errors:</h3>
              <ul className="list-disc list-inside space-y-1">
                {validationResult.errors.map((error: string, index: number) => (
                  <li key={index} className="text-red-600 text-sm">{error}</li>
                ))}
              </ul>
            </div>
          )}

          {validationResult.warnings && validationResult.warnings.length > 0 && (
            <div>
              <h3 className="font-medium text-yellow-600 mb-2">Warnings:</h3>
              <ul className="list-disc list-inside space-y-1">
                {validationResult.warnings.map((warning: string, index: number) => (
                  <li key={index} className="text-yellow-600 text-sm">{warning}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Data Display */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            Financial Data - {currentScale} View
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            {currentData.columns.length} periods • All values in thousands
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Line Item
                </th>
                {currentData.columns.slice(0, 8).map((col, index) => (
                  <th key={index} className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {col}
                  </th>
                ))}
                {currentData.columns.length > 8 && (
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                    ... +{currentData.columns.length - 8} more
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {currentData.rows.map((row, rowIndex) => (
                <tr key={rowIndex} className={row.isTotal ? 'bg-blue-50' : ''}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <span className={`text-sm ${row.isTotal ? 'font-semibold text-gray-900' : 'text-gray-800'}`}>
                        {row.name}
                      </span>
                      {row.isCalculated && (
                        <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                          Calculated
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{row.description}</p>
                  </td>
                  {row.values.slice(0, 8).map((value, colIndex) => (
                    <td key={colIndex} className="px-6 py-4 whitespace-nowrap text-right text-sm font-mono">
                      <span className={row.isTotal ? 'font-semibold text-gray-900' : 'text-gray-800'}>
                        {formatNumber(value)}
                      </span>
                    </td>
                  ))}
                  {currentData.columns.length > 8 && (
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-500">
                      ...
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Features Explanation */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Engine Features</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="font-medium text-gray-900 mb-2">Flow vs Point-in-Time Data</h3>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Revenue/Expenses: Proportional distribution with seasonality</li>
              <li>• Balance Sheet: End-of-period values with interpolation</li>
              <li>• Cash Flow: Aggregation without seasonal adjustment</li>
            </ul>
          </div>
          
          <div>
            <h3 className="font-medium text-gray-900 mb-2">Intelligent Scaling</h3>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Maintains financial statement integrity</li>
              <li>• Preserves calculated field relationships</li>
              <li>• Applies appropriate rounding rules</li>
            </ul>
          </div>
          
          <div>
            <h3 className="font-medium text-gray-900 mb-2">Seasonal Adjustments</h3>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Revenue: Q4 boost, Q1 dip pattern</li>
              <li>• Marketing: Higher in Q1 and Q4</li>
              <li>• Utilities: Winter season adjustments</li>
            </ul>
          </div>
          
          <div>
            <h3 className="font-medium text-gray-900 mb-2">Validation System</h3>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Total value preservation checks</li>
              <li>• Column count ratio validation</li>
              <li>• Rounding tolerance management</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}