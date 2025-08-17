import React, { useState, useEffect } from 'react'
import { TrendingUp, TrendingDown, Minus, Activity, BarChart3, Info, AlertTriangle } from 'lucide-react'
import { AppConfig } from './FinanceApp'

interface TrendAnalysisPanelProps {
  data: any
  config: AppConfig
  selectedCell?: {
    rowIndex: number
    colIndex: number
    rowData: any
    columnName: string
    value: number
  } | null
}

interface TrendAnalysis {
  lineItem: string
  trend: 'increasing' | 'decreasing' | 'stable' | 'volatile'
  growthRate: number
  volatility: number
  seasonality: 'strong' | 'moderate' | 'weak' | 'none'
  cyclical: boolean
  confidence: number
  dataPoints: number
  outliers: number[]
  recommendations: string[]
}

interface HistoricalPattern {
  period: string
  value: number
  growthRate?: number
  isOutlier: boolean
  seasonalFactor?: number
}

export function TrendAnalysisPanel({ data, config, selectedCell }: TrendAnalysisPanelProps) {
  const [trendAnalyses, setTrendAnalyses] = useState<TrendAnalysis[]>([])
  const [selectedAnalysis, setSelectedAnalysis] = useState<TrendAnalysis | null>(null)
  const [historicalPatterns, setHistoricalPatterns] = useState<HistoricalPattern[]>([])
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (data?.rows) {
      analyzeTrends()
    }
  }, [data, config])

  useEffect(() => {
    if (selectedCell) {
      analyzeSelectedCellTrend()
    }
  }, [selectedCell])

  const analyzeTrends = async () => {
    setIsLoading(true)
    
    try {
      // Analyze trends for key line items
      const keyLineItems = data.rows.filter((row: any) => 
        !row.isCalculated && 
        row.values.some((val: number) => val !== 0) &&
        !row.category?.includes('section_header')
      )

      const analyses: TrendAnalysis[] = []

      for (const row of keyLineItems) {
        const analysis = await analyzeLineItemTrend(row, data.columns)
        if (analysis) {
          analyses.push(analysis)
        }
      }

      setTrendAnalyses(analyses)
    } catch (error) {
      console.error('Trend analysis error:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const analyzeSelectedCellTrend = async () => {
    if (!selectedCell) return

    try {
      const analysis = await analyzeLineItemTrend(selectedCell.rowData, data.columns)
      if (analysis) {
        setSelectedAnalysis(analysis)
        
        // Generate historical patterns for visualization
        const patterns = generateHistoricalPatterns(selectedCell.rowData, data.columns)
        setHistoricalPatterns(patterns)
      }
    } catch (error) {
      console.error('Selected cell trend analysis error:', error)
    }
  }

  const analyzeLineItemTrend = async (row: any, columns: string[]): Promise<TrendAnalysis | null> => {
    const values = row.values.filter((val: number) => val !== null && val !== undefined && !isNaN(val))
    
    if (values.length < 3) return null

    // Calculate growth rates
    const growthRates: number[] = []
    for (let i = 1; i < values.length; i++) {
      if (values[i - 1] !== 0) {
        growthRates.push((values[i] - values[i - 1]) / Math.abs(values[i - 1]))
      }
    }

    if (growthRates.length === 0) return null

    // Calculate average growth rate
    const avgGrowthRate = growthRates.reduce((sum, rate) => sum + rate, 0) / growthRates.length

    // Calculate volatility (standard deviation)
    const variance = growthRates.reduce((sum, rate) => 
      sum + Math.pow(rate - avgGrowthRate, 2), 0) / growthRates.length
    const volatility = Math.sqrt(variance)

    // Determine trend direction
    let trend: 'increasing' | 'decreasing' | 'stable' | 'volatile'
    if (volatility > 0.3) {
      trend = 'volatile'
    } else if (avgGrowthRate > 0.05) {
      trend = 'increasing'
    } else if (avgGrowthRate < -0.05) {
      trend = 'decreasing'
    } else {
      trend = 'stable'
    }

    // Analyze seasonality
    const seasonalityStrength = calculateSeasonalityStrength(values)
    let seasonality: 'strong' | 'moderate' | 'weak' | 'none'
    if (seasonalityStrength > 0.3) {
      seasonality = 'strong'
    } else if (seasonalityStrength > 0.15) {
      seasonality = 'moderate'
    } else if (seasonalityStrength > 0.05) {
      seasonality = 'weak'
    } else {
      seasonality = 'none'
    }

    // Detect outliers
    const outliers = detectOutliers(values)

    // Calculate confidence
    const confidence = calculateTrendConfidence(values, volatility, outliers.length)

    // Generate recommendations
    const recommendations = generateTrendRecommendations(trend, volatility, seasonality, avgGrowthRate)

    return {
      lineItem: row.name,
      trend,
      growthRate: avgGrowthRate,
      volatility,
      seasonality,
      cyclical: seasonalityStrength > 0.2 && values.length >= 8,
      confidence,
      dataPoints: values.length,
      outliers,
      recommendations
    }
  }

  const generateHistoricalPatterns = (row: any, columns: string[]): HistoricalPattern[] => {
    const patterns: HistoricalPattern[] = []
    const outliers = detectOutliers(row.values)

    for (let i = 0; i < row.values.length; i++) {
      const value = row.values[i]
      let growthRate: number | undefined

      if (i > 0 && row.values[i - 1] !== 0) {
        growthRate = (value - row.values[i - 1]) / Math.abs(row.values[i - 1])
      }

      patterns.push({
        period: columns[i] || `Period ${i + 1}`,
        value,
        growthRate,
        isOutlier: outliers.includes(value),
        seasonalFactor: calculateSeasonalFactor(i, row.values)
      })
    }

    return patterns
  }

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'increasing':
        return <TrendingUp className="w-5 h-5 text-green-600" />
      case 'decreasing':
        return <TrendingDown className="w-5 h-5 text-red-600" />
      case 'volatile':
        return <Activity className="w-5 h-5 text-orange-600" />
      default:
        return <Minus className="w-5 h-5 text-gray-600" />
    }
  }

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'increasing':
        return 'text-green-600 bg-green-50 border-green-200'
      case 'decreasing':
        return 'text-red-600 bg-red-50 border-red-200'
      case 'volatile':
        return 'text-orange-600 bg-orange-50 border-orange-200'
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200'
    }
  }

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600'
    if (confidence >= 0.6) return 'text-yellow-600'
    return 'text-red-600'
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center space-x-2 mb-4">
          <BarChart3 className="w-5 h-5 text-blue-600" />
          <h3 className="text-lg font-semibold">Trend Analysis</h3>
        </div>
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Analyzing trends...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <BarChart3 className="w-5 h-5 text-blue-600" />
          <h3 className="text-lg font-semibold">Trend Analysis</h3>
        </div>
        <div className="text-sm text-gray-500">
          {trendAnalyses.length} line items analyzed
        </div>
      </div>

      {/* Selected Cell Analysis */}
      {selectedAnalysis && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="font-semibold text-blue-800 mb-3">
            Selected: {selectedAnalysis.lineItem}
          </h4>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="text-center">
              <div className="flex items-center justify-center mb-1">
                {getTrendIcon(selectedAnalysis.trend)}
              </div>
              <div className="text-sm font-medium capitalize">{selectedAnalysis.trend}</div>
              <div className="text-xs text-gray-600">Trend</div>
            </div>
            
            <div className="text-center">
              <div className="text-lg font-bold text-blue-600">
                {(selectedAnalysis.growthRate * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-gray-600">Avg Growth</div>
            </div>
            
            <div className="text-center">
              <div className="text-lg font-bold text-purple-600">
                {(selectedAnalysis.volatility * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-gray-600">Volatility</div>
            </div>
            
            <div className="text-center">
              <div className={`text-lg font-bold ${getConfidenceColor(selectedAnalysis.confidence)}`}>
                {(selectedAnalysis.confidence * 100).toFixed(0)}%
              </div>
              <div className="text-xs text-gray-600">Confidence</div>
            </div>
          </div>

          {/* Historical Patterns Visualization */}
          {historicalPatterns.length > 0 && (
            <div className="mb-4">
              <h5 className="font-medium mb-2">Historical Pattern</h5>
              <div className="flex space-x-2 overflow-x-auto">
                {historicalPatterns.map((pattern, index) => (
                  <div 
                    key={index}
                    className={`flex-shrink-0 p-2 rounded text-center min-w-[80px] ${
                      pattern.isOutlier ? 'bg-red-100 border border-red-300' : 'bg-gray-100'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-700">
                      {pattern.period}
                    </div>
                    <div className="text-sm font-bold">
                      {pattern.value.toLocaleString()}
                    </div>
                    {pattern.growthRate !== undefined && (
                      <div className={`text-xs ${
                        pattern.growthRate > 0 ? 'text-green-600' : 
                        pattern.growthRate < 0 ? 'text-red-600' : 'text-gray-600'
                      }`}>
                        {pattern.growthRate > 0 ? '+' : ''}{(pattern.growthRate * 100).toFixed(1)}%
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recommendations */}
          {selectedAnalysis.recommendations.length > 0 && (
            <div>
              <h5 className="font-medium mb-2 flex items-center">
                <Info className="w-4 h-4 mr-1" />
                Recommendations
              </h5>
              <ul className="list-disc list-inside text-sm text-gray-700 space-y-1">
                {selectedAnalysis.recommendations.map((rec, index) => (
                  <li key={index}>{rec}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Overall Trend Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Trend Distribution */}
        <div className="p-4 bg-gray-50 rounded-lg">
          <h4 className="font-medium mb-3">Trend Distribution</h4>
          <div className="space-y-2">
            {['increasing', 'decreasing', 'stable', 'volatile'].map(trend => {
              const count = trendAnalyses.filter(a => a.trend === trend).length
              const percentage = trendAnalyses.length > 0 ? (count / trendAnalyses.length) * 100 : 0
              
              return (
                <div key={trend} className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {getTrendIcon(trend)}
                    <span className="text-sm capitalize">{trend}</span>
                  </div>
                  <div className="text-sm font-medium">
                    {count} ({percentage.toFixed(0)}%)
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* High Volatility Items */}
        <div className="p-4 bg-yellow-50 rounded-lg">
          <h4 className="font-medium mb-3 flex items-center">
            <AlertTriangle className="w-4 h-4 mr-1 text-yellow-600" />
            High Volatility
          </h4>
          <div className="space-y-2">
            {trendAnalyses
              .filter(a => a.volatility > 0.2)
              .sort((a, b) => b.volatility - a.volatility)
              .slice(0, 3)
              .map((analysis, index) => (
                <div key={index} className="text-sm">
                  <div className="font-medium truncate">{analysis.lineItem}</div>
                  <div className="text-yellow-600">
                    {(analysis.volatility * 100).toFixed(1)}% volatility
                  </div>
                </div>
              ))}
            {trendAnalyses.filter(a => a.volatility > 0.2).length === 0 && (
              <div className="text-sm text-gray-600">No high volatility items</div>
            )}
          </div>
        </div>

        {/* Strong Growth Items */}
        <div className="p-4 bg-green-50 rounded-lg">
          <h4 className="font-medium mb-3 flex items-center">
            <TrendingUp className="w-4 h-4 mr-1 text-green-600" />
            Strong Growth
          </h4>
          <div className="space-y-2">
            {trendAnalyses
              .filter(a => a.growthRate > 0.1)
              .sort((a, b) => b.growthRate - a.growthRate)
              .slice(0, 3)
              .map((analysis, index) => (
                <div key={index} className="text-sm">
                  <div className="font-medium truncate">{analysis.lineItem}</div>
                  <div className="text-green-600">
                    +{(analysis.growthRate * 100).toFixed(1)}% growth
                  </div>
                </div>
              ))}
            {trendAnalyses.filter(a => a.growthRate > 0.1).length === 0 && (
              <div className="text-sm text-gray-600">No strong growth items</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// Helper functions
function calculateSeasonalityStrength(data: number[]): number {
  if (data.length < 4) return 0

  const mean = data.reduce((sum, val) => sum + val, 0) / data.length
  let autocorrelation = 0
  const lag = Math.min(4, Math.floor(data.length / 2))

  for (let i = 0; i < data.length - lag; i++) {
    autocorrelation += (data[i] - mean) * (data[i + lag] - mean)
  }

  const variance = data.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / data.length
  return variance > 0 ? Math.abs(autocorrelation / ((data.length - lag) * variance)) : 0
}

function detectOutliers(data: number[]): number[] {
  if (data.length < 4) return []

  const sorted = [...data].sort((a, b) => a - b)
  const q1 = sorted[Math.floor(sorted.length * 0.25)]
  const q3 = sorted[Math.floor(sorted.length * 0.75)]
  const iqr = q3 - q1
  const lowerBound = q1 - 1.5 * iqr
  const upperBound = q3 + 1.5 * iqr

  return data.filter(val => val < lowerBound || val > upperBound)
}

function calculateTrendConfidence(data: number[], volatility: number, outlierCount: number): number {
  let confidence = 0.5

  // More data points = higher confidence
  confidence += Math.min(0.3, data.length * 0.05)

  // Lower volatility = higher confidence
  confidence += Math.max(0, (0.5 - volatility)) * 0.4

  // Fewer outliers = higher confidence
  confidence -= Math.min(0.2, outlierCount * 0.1)

  return Math.max(0.1, Math.min(1.0, confidence))
}

function calculateSeasonalFactor(index: number, data: number[]): number {
  if (data.length < 4) return 1

  const mean = data.reduce((sum, val) => sum + val, 0) / data.length
  return mean > 0 ? data[index] / mean : 1
}

function generateTrendRecommendations(
  trend: string, 
  volatility: number, 
  seasonality: string, 
  growthRate: number
): string[] {
  const recommendations: string[] = []

  if (trend === 'volatile') {
    recommendations.push('Consider smoothing techniques for more stable projections')
    recommendations.push('Investigate causes of high volatility in historical data')
  }

  if (volatility > 0.3) {
    recommendations.push('Use conservative growth assumptions due to high volatility')
  }

  if (seasonality === 'strong') {
    recommendations.push('Apply seasonal adjustments to improve forecast accuracy')
    recommendations.push('Consider quarterly or monthly forecasting for better precision')
  }

  if (growthRate > 0.2) {
    recommendations.push('Validate sustainability of high growth rates')
    recommendations.push('Consider market saturation effects in long-term projections')
  }

  if (growthRate < -0.1) {
    recommendations.push('Investigate causes of declining trend')
    recommendations.push('Consider turnaround strategies or market changes')
  }

  if (recommendations.length === 0) {
    recommendations.push('Historical trend appears stable and suitable for forecasting')
  }

  return recommendations
}