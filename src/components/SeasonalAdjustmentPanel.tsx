import React, { useState, useEffect } from 'react'
import { Calendar, TrendingUp, BarChart3, Settings, Info } from 'lucide-react'
import { AppConfig } from './FinanceApp'

interface SeasonalAdjustmentPanelProps {
  data: any
  config: AppConfig
  onSeasonalFactorsUpdate?: (factors: SeasonalFactors) => void
}

interface SeasonalFactors {
  industry: string
  lineItemType: string
  timeScale: string
  factors: number[]
  strength: 'strong' | 'moderate' | 'weak' | 'none'
  confidence: number
}

interface IndustrySeasonalPattern {
  industry: string
  patterns: {
    revenue: number[]
    expense: number[]
    cash_flow: number[]
    balance_sheet: number[]
  }
  description: string
}

export function SeasonalAdjustmentPanel({ 
  data, 
  config, 
  onSeasonalFactorsUpdate 
}: SeasonalAdjustmentPanelProps) {
  const [seasonalFactors, setSeasonalFactors] = useState<SeasonalFactors[]>([])
  const [selectedLineItem, setSelectedLineItem] = useState<string>('')
  const [customFactors, setCustomFactors] = useState<number[]>([1.0, 1.0, 1.0, 1.0])
  const [showCustomEditor, setShowCustomEditor] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    loadSeasonalFactors()
  }, [config.industry, config.timeScale])

  const loadSeasonalFactors = async () => {
    setIsLoading(true)
    
    try {
      // Get seasonal factors for different line item types
      const lineItemTypes = ['revenue', 'expense', 'cash_flow', 'balance_sheet']
      const factors: SeasonalFactors[] = []

      for (const lineItemType of lineItemTypes) {
        const response = await fetch(
          `/api/forecast/seasonal-factors?industry=${encodeURIComponent(config.industry)}&lineItemType=${lineItemType}&timeScale=${config.timeScale.toLowerCase()}`
        )

        if (response.ok) {
          const result = await response.json()
          factors.push({
            industry: config.industry,
            lineItemType,
            timeScale: config.timeScale,
            factors: result.seasonalFactors,
            strength: calculateSeasonalStrength(result.seasonalFactors),
            confidence: calculateSeasonalConfidence(result.seasonalFactors)
          })
        }
      }

      setSeasonalFactors(factors)
    } catch (error) {
      console.error('Error loading seasonal factors:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const calculateSeasonalStrength = (factors: number[]): 'strong' | 'moderate' | 'weak' | 'none' => {
    const mean = factors.reduce((sum, f) => sum + f, 0) / factors.length
    const variance = factors.reduce((sum, f) => sum + Math.pow(f - mean, 2), 0) / factors.length
    const coefficient = Math.sqrt(variance) / mean

    if (coefficient > 0.15) return 'strong'
    if (coefficient > 0.08) return 'moderate'
    if (coefficient > 0.03) return 'weak'
    return 'none'
  }

  const calculateSeasonalConfidence = (factors: number[]): number => {
    // Higher confidence for more consistent patterns
    const mean = factors.reduce((sum, f) => sum + f, 0) / factors.length
    const variance = factors.reduce((sum, f) => sum + Math.pow(f - mean, 2), 0) / factors.length
    const coefficient = Math.sqrt(variance) / mean
    
    // Inverse relationship: lower coefficient = higher confidence
    return Math.max(0.3, Math.min(1.0, 1 - coefficient))
  }

  const handleCustomFactorChange = (index: number, value: string) => {
    const numericValue = parseFloat(value) || 1.0
    const newFactors = [...customFactors]
    newFactors[index] = numericValue
    setCustomFactors(newFactors)
  }

  const applyCustomFactors = () => {
    if (selectedLineItem && onSeasonalFactorsUpdate) {
      const customSeasonalFactors: SeasonalFactors = {
        industry: 'Custom',
        lineItemType: classifyLineItemType(selectedLineItem),
        timeScale: config.timeScale,
        factors: customFactors,
        strength: calculateSeasonalStrength(customFactors),
        confidence: 0.8 // User-defined factors get high confidence
      }
      
      onSeasonalFactorsUpdate(customSeasonalFactors)
    }
  }

  const classifyLineItemType = (lineItem: string): string => {
    const item = lineItem.toLowerCase()
    if (item.includes('revenue') || item.includes('sales')) return 'revenue'
    if (item.includes('cash') && item.includes('flow')) return 'cash_flow'
    if (item.includes('assets') || item.includes('liabilities')) return 'balance_sheet'
    return 'expense'
  }

  const getSeasonalStrengthColor = (strength: string) => {
    switch (strength) {
      case 'strong': return 'text-red-600 bg-red-50 border-red-200'
      case 'moderate': return 'text-orange-600 bg-orange-50 border-orange-200'
      case 'weak': return 'text-yellow-600 bg-yellow-50 border-yellow-200'
      default: return 'text-gray-600 bg-gray-50 border-gray-200'
    }
  }

  const getPeriodLabel = (index: number, timeScale: string): string => {
    switch (timeScale.toLowerCase()) {
      case 'monthly':
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                       'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        return months[index % 12] || `M${index + 1}`
      case 'quarterly':
        return `Q${(index % 4) + 1}`
      default:
        return `P${index + 1}`
    }
  }

  const getIndustrySeasonalDescription = (industry: string): string => {
    const descriptions: Record<string, string> = {
      'Retail': 'Strong Q4 seasonality due to holiday shopping, weaker Q1 performance',
      'Technology': 'Moderate seasonality with stronger Q4 due to enterprise budget cycles',
      'Healthcare': 'Minimal seasonality, steady demand throughout the year',
      'Manufacturing': 'Seasonal patterns vary by product type, often stronger in Q2-Q3',
      'Financial Services': 'Q4 strength from year-end activities, Q1 typically slower',
      'Real Estate': 'Strong spring/summer seasonality (Q2-Q3), weaker winter months',
      'Energy': 'Seasonal demand patterns, higher in winter (heating) and summer (cooling)',
      'Consumer Goods': 'Holiday-driven seasonality similar to retail',
      'Media & Entertainment': 'Q4 advertising strength, summer content consumption peaks'
    }
    
    return descriptions[industry] || 'Industry-specific seasonal patterns may apply'
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center space-x-2 mb-4">
          <Calendar className="w-5 h-5 text-blue-600" />
          <h3 className="text-lg font-semibold">Seasonal Adjustments</h3>
        </div>
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Loading seasonal patterns...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <Calendar className="w-5 h-5 text-blue-600" />
          <h3 className="text-lg font-semibold">Seasonal Adjustments</h3>
        </div>
        <button
          onClick={() => setShowCustomEditor(!showCustomEditor)}
          className="flex items-center space-x-1 px-3 py-1 text-sm bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition-colors"
        >
          <Settings className="w-4 h-4" />
          <span>Custom</span>
        </button>
      </div>

      {/* Industry Description */}
      <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-start space-x-2">
          <Info className="w-5 h-5 text-blue-600 mt-0.5" />
          <div>
            <h4 className="font-medium text-blue-800 mb-1">
              {config.industry} Industry Patterns
            </h4>
            <p className="text-blue-700 text-sm">
              {getIndustrySeasonalDescription(config.industry)}
            </p>
          </div>
        </div>
      </div>

      {/* Seasonal Factors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {seasonalFactors.map((factor, index) => (
          <div key={index} className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-medium capitalize">
                {factor.lineItemType.replace('_', ' ')} Items
              </h4>
              <div className={`px-2 py-1 rounded text-xs font-medium border ${getSeasonalStrengthColor(factor.strength)}`}>
                {factor.strength} seasonality
              </div>
            </div>

            {/* Seasonal Factors Visualization */}
            <div className="mb-3">
              <div className="flex justify-between items-end h-20 bg-gray-50 rounded p-2">
                {factor.factors.map((f, i) => (
                  <div key={i} className="flex flex-col items-center">
                    <div 
                      className="bg-blue-500 rounded-t"
                      style={{ 
                        height: `${Math.max(5, f * 40)}px`,
                        width: '20px'
                      }}
                    />
                    <div className="text-xs mt-1 font-medium">
                      {getPeriodLabel(i, factor.timeScale)}
                    </div>
                    <div className="text-xs text-gray-600">
                      {f.toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Confidence Score */}
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">Confidence:</span>
              <span className="font-medium">
                {(factor.confidence * 100).toFixed(0)}%
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Custom Seasonal Factors Editor */}
      {showCustomEditor && (
        <div className="border-t pt-6">
          <h4 className="font-medium mb-4">Custom Seasonal Factors</h4>
          
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Line Item
            </label>
            <select
              value={selectedLineItem}
              onChange={(e) => setSelectedLineItem(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Choose a line item...</option>
              {data.rows
                .filter((row: any) => !row.isCalculated && !row.category?.includes('section_header'))
                .map((row: any, index: number) => (
                  <option key={index} value={row.name}>
                    {row.name}
                  </option>
                ))}
            </select>
          </div>

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Seasonal Factors ({config.timeScale})
            </label>
            <div className="grid grid-cols-4 gap-3">
              {customFactors.map((factor, index) => (
                <div key={index} className="text-center">
                  <label className="block text-xs text-gray-600 mb-1">
                    {getPeriodLabel(index, config.timeScale)}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.1"
                    max="3.0"
                    value={factor}
                    onChange={(e) => handleCustomFactorChange(index, e.target.value)}
                    className="w-full p-2 text-center border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Values above 1.0 indicate higher than average periods, below 1.0 indicate lower periods
            </p>
          </div>

          <div className="flex justify-end space-x-3">
            <button
              onClick={() => setCustomFactors([1.0, 1.0, 1.0, 1.0])}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              Reset
            </button>
            <button
              onClick={applyCustomFactors}
              disabled={!selectedLineItem}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Apply Factors
            </button>
          </div>
        </div>
      )}

      {/* Usage Instructions */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <h4 className="font-medium mb-2">How Seasonal Adjustments Work</h4>
        <ul className="text-sm text-gray-700 space-y-1">
          <li>• Seasonal factors are automatically applied during forecasting</li>
          <li>• Factors above 1.0 increase projected values for that period</li>
          <li>• Factors below 1.0 decrease projected values for that period</li>
          <li>• Industry-specific patterns are based on historical market data</li>
          <li>• Custom factors override industry defaults for specific line items</li>
        </ul>
      </div>
    </div>
  )
}