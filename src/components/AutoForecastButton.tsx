import React, { useState, useEffect } from 'react'
import { TrendingUp, Loader2, CheckCircle, AlertCircle, BarChart3, Info } from 'lucide-react'
import { AppConfig } from './FinanceApp'

interface AutoForecastButtonProps {
  updatedCell: {
    rowIndex: number
    colIndex: number
    rowData: any
    columnName: string
    value: number
  }
  data: any
  config: AppConfig
  onForecastGenerated: (forecastedData: any) => void
  onClose: () => void
}

interface ForecastResult {
  projectedValues: number[]
  methodology: string
  assumptions: string[]
  confidence: number
  seasonalFactors?: number[]
  growthRate: number
  trendAnalysis?: {
    trend: 'increasing' | 'decreasing' | 'stable' | 'volatile'
    growthRate: number
    volatility: number
    seasonality: 'strong' | 'moderate' | 'weak' | 'none'
    cyclical: boolean
  }
  qualityMetrics: {
    dataQuality: number
    historicalVariance: number
    seasonalityStrength: number
    trendReliability: number
    outlierCount: number
  }
}

export function AutoForecastButton({ 
  updatedCell, 
  data, 
  config, 
  onForecastGenerated, 
  onClose 
}: AutoForecastButtonProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [showDetails, setShowDetails] = useState(false)
  const [forecastResult, setForecastResult] = useState<ForecastResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [validationResult, setValidationResult] = useState<any>(null)

  // Validate forecast parameters on mount
  useEffect(() => {
    validateForecastParameters()
  }, [updatedCell])

  const validateForecastParameters = async () => {
    try {
      const response = await fetch('/api/forecast/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          historicalData: updatedCell.rowData.values.slice(0, updatedCell.colIndex + 1),
          forecastParameters: {
            periods: data.columns.length - updatedCell.colIndex - 1,
            lineItem: updatedCell.rowData.name,
            industry: config.industry,
            companySize: config.companySize
          },
          config
        })
      })

      if (response.ok) {
        const result = await response.json()
        setValidationResult(result.validation)
      }
    } catch (error) {
      console.warn('Forecast validation failed:', error)
    }
  }

  const handleAutoForecast = async () => {
    setIsLoading(true)
    setError(null)

    try {
      // Get historical data up to the updated cell
      const historicalData = updatedCell.rowData.values.slice(0, updatedCell.colIndex + 1)
      const futurePeriods = data.columns.length - updatedCell.colIndex - 1

      if (futurePeriods <= 0) {
        throw new Error('No future periods available for forecasting')
      }

      // Generate forecast
      const response = await fetch('/api/forecast/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          historicalData,
          lineItem: updatedCell.rowData.name,
          periods: futurePeriods,
          config,
          forecastOptions: {
            seasonalityEnabled: true,
            trendAnalysis: true,
            outlierDetection: true,
            confidenceLevel: 0.8
          }
        })
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || 'Forecast generation failed')
      }

      const result = await response.json()
      setForecastResult(result.forecast)

      // Update the data with forecasted values
      const updatedData = { ...data }
      const updatedRow = { ...updatedData.rows[updatedCell.rowIndex] }
      
      // Replace future values with forecasted values
      const newValues = [...updatedRow.values]
      result.forecast.projectedValues.forEach((value: number, index: number) => {
        const targetIndex = updatedCell.colIndex + 1 + index
        if (targetIndex < newValues.length) {
          newValues[targetIndex] = value
        }
      })
      
      updatedRow.values = newValues
      updatedData.rows[updatedCell.rowIndex] = updatedRow
      
      onForecastGenerated(updatedData)
      setShowDetails(true)

    } catch (error) {
      console.error('Auto-forecast error:', error)
      setError(error instanceof Error ? error.message : 'Forecast generation failed')
    } finally {
      setIsLoading(false)
    }
  }

  const handleBatchForecast = async () => {
    setIsLoading(true)
    setError(null)

    try {
      // Find related line items in the same category
      const relatedItems = data.rows
        .filter((row: any) => 
          row.category === updatedCell.rowData.category && 
          !row.isCalculated &&
          row.name !== updatedCell.rowData.name
        )
        .map((row: any) => row.name)

      if (relatedItems.length === 0) {
        // Fall back to single forecast
        await handleAutoForecast()
        return
      }

      const response = await fetch('/api/forecast/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          financialData: data,
          lineItems: [updatedCell.rowData.name, ...relatedItems],
          periods: data.columns.length - updatedCell.colIndex - 1,
          config,
          forecastOptions: {
            seasonalityEnabled: true,
            trendAnalysis: true
          }
        })
      })

      if (!response.ok) {
        throw new Error('Batch forecast failed')
      }

      const result = await response.json()
      
      // Update data with all forecasted values
      const updatedData = { ...data }
      
      result.results.forEach((forecastResult: any) => {
        const rowIndex = updatedData.rows.findIndex((row: any) => 
          row.name === forecastResult.lineItem
        )
        
        if (rowIndex >= 0) {
          const updatedRow = { ...updatedData.rows[rowIndex] }
          const newValues = [...updatedRow.values]
          
          forecastResult.forecast.projectedValues.forEach((value: number, index: number) => {
            const targetIndex = updatedCell.colIndex + 1 + index
            if (targetIndex < newValues.length) {
              newValues[targetIndex] = value
            }
          })
          
          updatedRow.values = newValues
          updatedData.rows[rowIndex] = updatedRow
        }
      })

      onForecastGenerated(updatedData)
      setShowDetails(true)

    } catch (error) {
      console.error('Batch forecast error:', error)
      setError(error instanceof Error ? error.message : 'Batch forecast failed')
    } finally {
      setIsLoading(false)
    }
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600'
    if (confidence >= 0.6) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getConfidenceLabel = (confidence: number) => {
    if (confidence >= 0.8) return 'High'
    if (confidence >= 0.6) return 'Medium'
    return 'Low'
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6 rounded-t-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <TrendingUp className="w-6 h-6" />
              <div>
                <h2 className="text-xl font-bold">Auto-Forecast Engine</h2>
                <p className="text-blue-100">
                  Generate projections for {updatedCell.rowData.name}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:text-gray-200 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="p-6">
          {/* Validation Status */}
          {validationResult && (
            <div className={`mb-6 p-4 rounded-lg border ${
              validationResult.isValid 
                ? 'bg-green-50 border-green-200' 
                : 'bg-yellow-50 border-yellow-200'
            }`}>
              <div className="flex items-center space-x-2 mb-2">
                {validationResult.isValid ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-yellow-600" />
                )}
                <h3 className="font-semibold">
                  {validationResult.isValid ? 'Ready for Forecasting' : 'Validation Warnings'}
                </h3>
              </div>
              
              <div className="text-sm space-y-1">
                <p>Data Quality Score: {(validationResult.dataQualityScore * 100).toFixed(0)}%</p>
                
                {validationResult.warnings.length > 0 && (
                  <div>
                    <p className="font-medium text-yellow-700">Warnings:</p>
                    <ul className="list-disc list-inside text-yellow-600">
                      {validationResult.warnings.map((warning: string, index: number) => (
                        <li key={index}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {validationResult.recommendations.length > 0 && (
                  <div>
                    <p className="font-medium text-blue-700">Recommendations:</p>
                    <ul className="list-disc list-inside text-blue-600">
                      {validationResult.recommendations.map((rec: string, index: number) => (
                        <li key={index}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Forecast Options */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-4">Forecast Options</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                onClick={handleAutoForecast}
                disabled={isLoading}
                className="flex items-center justify-center space-x-2 p-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <TrendingUp className="w-5 h-5" />
                )}
                <span>Single Line Forecast</span>
              </button>

              <button
                onClick={handleBatchForecast}
                disabled={isLoading}
                className="flex items-center justify-center space-x-2 p-4 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <BarChart3 className="w-5 h-5" />
                )}
                <span>Batch Forecast Related Items</span>
              </button>
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <h3 className="font-semibold text-red-800">Forecast Error</h3>
              </div>
              <p className="text-red-700 mt-1">{error}</p>
            </div>
          )}

          {/* Forecast Results */}
          {forecastResult && showDetails && (
            <div className="space-y-6">
              <div className="border-t pt-6">
                <h3 className="text-lg font-semibold mb-4">Forecast Results</h3>
                
                {/* Confidence Score */}
                <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Forecast Confidence:</span>
                    <span className={`font-bold ${getConfidenceColor(forecastResult.confidence)}`}>
                      {getConfidenceLabel(forecastResult.confidence)} ({(forecastResult.confidence * 100).toFixed(0)}%)
                    </span>
                  </div>
                  <div className="mt-2 bg-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${
                        forecastResult.confidence >= 0.8 ? 'bg-green-500' :
                        forecastResult.confidence >= 0.6 ? 'bg-yellow-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${forecastResult.confidence * 100}%` }}
                    />
                  </div>
                </div>

                {/* Growth Rate */}
                <div className="mb-4 p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="w-5 h-5 text-blue-600" />
                    <span className="font-medium">Applied Growth Rate:</span>
                    <span className="font-bold text-blue-600">
                      {(forecastResult.growthRate * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>

                {/* Trend Analysis */}
                {forecastResult.trendAnalysis && (
                  <div className="mb-4 p-4 bg-green-50 rounded-lg">
                    <h4 className="font-medium mb-2">Trend Analysis</h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Trend:</span>
                        <span className="ml-2 font-medium capitalize">
                          {forecastResult.trendAnalysis.trend}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-600">Volatility:</span>
                        <span className="ml-2 font-medium">
                          {(forecastResult.trendAnalysis.volatility * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-600">Seasonality:</span>
                        <span className="ml-2 font-medium capitalize">
                          {forecastResult.trendAnalysis.seasonality}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-600">Cyclical:</span>
                        <span className="ml-2 font-medium">
                          {forecastResult.trendAnalysis.cyclical ? 'Yes' : 'No'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Quality Metrics */}
                <div className="mb-4 p-4 bg-purple-50 rounded-lg">
                  <h4 className="font-medium mb-2">Data Quality Metrics</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Data Quality:</span>
                      <span className="ml-2 font-medium">
                        {(forecastResult.qualityMetrics.dataQuality * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">Trend Reliability:</span>
                      <span className="ml-2 font-medium">
                        {(forecastResult.qualityMetrics.trendReliability * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">Outliers:</span>
                      <span className="ml-2 font-medium">
                        {forecastResult.qualityMetrics.outlierCount}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-600">Seasonality Strength:</span>
                      <span className="ml-2 font-medium">
                        {(forecastResult.qualityMetrics.seasonalityStrength * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Methodology */}
                <div className="mb-4 p-4 bg-yellow-50 rounded-lg">
                  <div className="flex items-start space-x-2">
                    <Info className="w-5 h-5 text-yellow-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-yellow-800 mb-1">Methodology</h4>
                      <p className="text-yellow-700 text-sm">{forecastResult.methodology}</p>
                    </div>
                  </div>
                </div>

                {/* Assumptions */}
                <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-medium mb-2">Key Assumptions</h4>
                  <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                    {forecastResult.assumptions.map((assumption, index) => (
                      <li key={index}>{assumption}</li>
                    ))}
                  </ul>
                </div>

                {/* Seasonal Factors */}
                {forecastResult.seasonalFactors && (
                  <div className="mb-4 p-4 bg-indigo-50 rounded-lg">
                    <h4 className="font-medium mb-2">Seasonal Adjustment Factors</h4>
                    <div className="flex space-x-4 text-sm">
                      {forecastResult.seasonalFactors.map((factor, index) => (
                        <div key={index} className="text-center">
                          <div className="font-medium">Q{index + 1}</div>
                          <div className="text-indigo-600">{factor.toFixed(2)}x</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3 pt-6 border-t">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              Close
            </button>
            {forecastResult && (
              <button
                onClick={() => setShowDetails(!showDetails)}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
              >
                {showDetails ? 'Hide Details' : 'Show Details'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}