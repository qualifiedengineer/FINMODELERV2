import React, { useState, useEffect } from 'react'
import { CheckCircle, AlertTriangle, XCircle, TrendingUp, BarChart3, Info, Target } from 'lucide-react'
import { AppConfig } from './FinanceApp'

interface ForecastValidationPanelProps {
  data: any
  config: AppConfig
  forecastResults?: ForecastResult[]
}

interface ForecastResult {
  lineItem: string
  projectedValues: number[]
  confidence: number
  methodology: string
  assumptions: string[]
  qualityMetrics: {
    dataQuality: number
    historicalVariance: number
    seasonalityStrength: number
    trendReliability: number
    outlierCount: number
  }
}

interface ValidationResult {
  isValid: boolean
  errors: string[]
  warnings: string[]
  dataQualityScore: number
  recommendations: string[]
}

interface AccuracyMetrics {
  overallAccuracy: number
  highConfidenceItems: number
  mediumConfidenceItems: number
  lowConfidenceItems: number
  averageDataQuality: number
  totalOutliers: number
}

export function ForecastValidationPanel({ 
  data, 
  config, 
  forecastResults = [] 
}: ForecastValidationPanelProps) {
  const [validationResults, setValidationResults] = useState<ValidationResult[]>([])
  const [accuracyMetrics, setAccuracyMetrics] = useState<AccuracyMetrics | null>(null)
  const [selectedValidation, setSelectedValidation] = useState<ValidationResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (data?.rows) {
      validateForecastReadiness()
    }
  }, [data, config])

  useEffect(() => {
    if (forecastResults.length > 0) {
      calculateAccuracyMetrics()
    }
  }, [forecastResults])

  const validateForecastReadiness = async () => {
    setIsLoading(true)
    
    try {
      const validations: ValidationResult[] = []
      
      // Validate each non-calculated line item
      const forecastableItems = data.rows.filter((row: any) => 
        !row.isCalculated && 
        !row.category?.includes('section_header') &&
        row.values.some((val: number) => val !== 0)
      )

      for (const row of forecastableItems) {
        try {
          const response = await fetch('/api/forecast/validate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              historicalData: row.values,
              forecastParameters: {
                periods: 12,
                lineItem: row.name,
                industry: config.industry,
                companySize: config.companySize
              },
              config
            })
          })

          if (response.ok) {
            const result = await response.json()
            validations.push({
              ...result.validation,
              lineItem: row.name
            })
          }
        } catch (error) {
          console.warn(`Validation failed for ${row.name}:`, error)
        }
      }

      setValidationResults(validations)
    } catch (error) {
      console.error('Forecast validation error:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const calculateAccuracyMetrics = () => {
    if (forecastResults.length === 0) return

    const totalItems = forecastResults.length
    const highConfidence = forecastResults.filter(r => r.confidence >= 0.8).length
    const mediumConfidence = forecastResults.filter(r => r.confidence >= 0.6 && r.confidence < 0.8).length
    const lowConfidence = forecastResults.filter(r => r.confidence < 0.6).length

    const averageConfidence = forecastResults.reduce((sum, r) => sum + r.confidence, 0) / totalItems
    const averageDataQuality = forecastResults.reduce((sum, r) => sum + r.qualityMetrics.dataQuality, 0) / totalItems
    const totalOutliers = forecastResults.reduce((sum, r) => sum + r.qualityMetrics.outlierCount, 0)

    setAccuracyMetrics({
      overallAccuracy: averageConfidence,
      highConfidenceItems: highConfidence,
      mediumConfidenceItems: mediumConfidence,
      lowConfidenceItems: lowConfidence,
      averageDataQuality,
      totalOutliers
    })
  }

  const getValidationIcon = (validation: ValidationResult) => {
    if (validation.errors.length > 0) {
      return <XCircle className="w-5 h-5 text-red-600" />
    } else if (validation.warnings.length > 0) {
      return <AlertTriangle className="w-5 h-5 text-yellow-600" />
    } else {
      return <CheckCircle className="w-5 h-5 text-green-600" />
    }
  }

  const getValidationColor = (validation: ValidationResult) => {
    if (validation.errors.length > 0) {
      return 'border-red-200 bg-red-50'
    } else if (validation.warnings.length > 0) {
      return 'border-yellow-200 bg-yellow-50'
    } else {
      return 'border-green-200 bg-green-50'
    }
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600 bg-green-100'
    if (confidence >= 0.6) return 'text-yellow-600 bg-yellow-100'
    return 'text-red-600 bg-red-100'
  }

  const getDataQualityLabel = (score: number) => {
    if (score >= 0.9) return 'Excellent'
    if (score >= 0.8) return 'Good'
    if (score >= 0.7) return 'Fair'
    return 'Poor'
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center space-x-2 mb-4">
          <Target className="w-5 h-5 text-blue-600" />
          <h3 className="text-lg font-semibold">Forecast Validation</h3>
        </div>
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Validating forecast readiness...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <Target className="w-5 h-5 text-blue-600" />
          <h3 className="text-lg font-semibold">Forecast Validation</h3>
        </div>
        <div className="text-sm text-gray-500">
          {validationResults.length} items validated
        </div>
      </div>

      {/* Overall Accuracy Metrics */}
      {accuracyMetrics && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="font-semibold text-blue-800 mb-3">Forecast Accuracy Summary</h4>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {(accuracyMetrics.overallAccuracy * 100).toFixed(0)}%
              </div>
              <div className="text-sm text-gray-600">Overall Accuracy</div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {accuracyMetrics.highConfidenceItems}
              </div>
              <div className="text-sm text-gray-600">High Confidence</div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">
                {accuracyMetrics.mediumConfidenceItems}
              </div>
              <div className="text-sm text-gray-600">Medium Confidence</div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {accuracyMetrics.lowConfidenceItems}
              </div>
              <div className="text-sm text-gray-600">Low Confidence</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Data Quality:</span>
              <span className="ml-2 font-medium">
                {getDataQualityLabel(accuracyMetrics.averageDataQuality)} ({(accuracyMetrics.averageDataQuality * 100).toFixed(0)}%)
              </span>
            </div>
            <div>
              <span className="text-gray-600">Total Outliers:</span>
              <span className="ml-2 font-medium">{accuracyMetrics.totalOutliers}</span>
            </div>
          </div>
        </div>
      )}

      {/* Validation Results Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {validationResults.map((validation, index) => (
          <div 
            key={index}
            className={`border rounded-lg p-4 cursor-pointer transition-colors hover:shadow-md ${getValidationColor(validation)}`}
            onClick={() => setSelectedValidation(validation)}
          >
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium truncate">{validation.lineItem}</h4>
              {getValidationIcon(validation)}
            </div>
            
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Data Quality:</span>
                <span className="font-medium">
                  {(validation.dataQualityScore * 100).toFixed(0)}%
                </span>
              </div>
              
              {validation.errors.length > 0 && (
                <div className="text-red-600">
                  {validation.errors.length} error{validation.errors.length > 1 ? 's' : ''}
                </div>
              )}
              
              {validation.warnings.length > 0 && (
                <div className="text-yellow-600">
                  {validation.warnings.length} warning{validation.warnings.length > 1 ? 's' : ''}
                </div>
              )}
              
              {validation.errors.length === 0 && validation.warnings.length === 0 && (
                <div className="text-green-600">Ready for forecasting</div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Detailed Validation View */}
      {selectedValidation && (
        <div className="border-t pt-6">
          <h4 className="font-semibold mb-4">
            Validation Details: {selectedValidation.lineItem}
          </h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Issues */}
            <div>
              <h5 className="font-medium mb-3">Issues & Warnings</h5>
              
              {selectedValidation.errors.length > 0 && (
                <div className="mb-4">
                  <h6 className="text-sm font-medium text-red-800 mb-2">Errors:</h6>
                  <ul className="list-disc list-inside text-sm text-red-700 space-y-1">
                    {selectedValidation.errors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              {selectedValidation.warnings.length > 0 && (
                <div className="mb-4">
                  <h6 className="text-sm font-medium text-yellow-800 mb-2">Warnings:</h6>
                  <ul className="list-disc list-inside text-sm text-yellow-700 space-y-1">
                    {selectedValidation.warnings.map((warning, index) => (
                      <li key={index}>{warning}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              {selectedValidation.errors.length === 0 && selectedValidation.warnings.length === 0 && (
                <div className="text-green-600 text-sm">
                  ✓ No issues found - ready for forecasting
                </div>
              )}
            </div>
            
            {/* Recommendations */}
            <div>
              <h5 className="font-medium mb-3">Recommendations</h5>
              
              {selectedValidation.recommendations.length > 0 ? (
                <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                  {selectedValidation.recommendations.map((rec, index) => (
                    <li key={index}>{rec}</li>
                  ))}
                </ul>
              ) : (
                <div className="text-gray-600 text-sm">
                  No specific recommendations
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Forecast Confidence Distribution */}
      {forecastResults.length > 0 && (
        <div className="border-t pt-6">
          <h4 className="font-semibold mb-4">Forecast Confidence Distribution</h4>
          
          <div className="space-y-3">
            {forecastResults.map((result, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                <div className="flex-1">
                  <div className="font-medium">{result.lineItem}</div>
                  <div className="text-sm text-gray-600">
                    Data Quality: {(result.qualityMetrics.dataQuality * 100).toFixed(0)}% • 
                    Outliers: {result.qualityMetrics.outlierCount}
                  </div>
                </div>
                
                <div className="flex items-center space-x-3">
                  <div className={`px-3 py-1 rounded text-sm font-medium ${getConfidenceColor(result.confidence)}`}>
                    {(result.confidence * 100).toFixed(0)}%
                  </div>
                  
                  <div className="w-24 bg-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full ${
                        result.confidence >= 0.8 ? 'bg-green-500' :
                        result.confidence >= 0.6 ? 'bg-yellow-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${result.confidence * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Validation Guidelines */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <h4 className="font-medium mb-2 flex items-center">
          <Info className="w-4 h-4 mr-1" />
          Validation Guidelines
        </h4>
        <ul className="text-sm text-gray-700 space-y-1">
          <li>• <strong>High Confidence (80%+):</strong> Reliable historical data with clear trends</li>
          <li>• <strong>Medium Confidence (60-80%):</strong> Some data quality issues or volatility</li>
          <li>• <strong>Low Confidence (&lt;60%):</strong> Limited data or high uncertainty</li>
          <li>• <strong>Data Quality:</strong> Based on completeness, consistency, and outlier detection</li>
          <li>• <strong>Recommendations:</strong> Follow suggestions to improve forecast accuracy</li>
        </ul>
      </div>
    </div>
  )
}