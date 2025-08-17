import { useMemo } from 'react'
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts'
import { TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Info } from 'lucide-react'
import { AppConfig } from './FinanceApp'

interface TrendInsightsProps {
  data: any
  config: AppConfig
}

interface TrendInsight {
  metric: string
  trend: 'positive' | 'negative' | 'stable' | 'volatile'
  growthRate: number
  description: string
  recommendation: string
  severity: 'low' | 'medium' | 'high'
  chartData: Array<{ period: string; value: number }>
}

// Helper functions defined outside component to avoid hoisting issues
const calculateVolatility = (values: number[]): number => {
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length
  const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length
  return Math.sqrt(variance)
}

const analyzeTrend = (values: number[], periods: string[], metricName: string): TrendInsight | null => {
  if (values.length < 3) return null

  // Calculate growth rates
  const growthRates = []
  for (let i = 1; i < values.length; i++) {
    if (values[i - 1] !== 0) {
      growthRates.push(((values[i] - values[i - 1]) / Math.abs(values[i - 1])) * 100)
    }
  }

  if (growthRates.length === 0) return null

  const avgGrowthRate = growthRates.reduce((sum, rate) => sum + rate, 0) / growthRates.length
  const volatility = calculateVolatility(growthRates)
  
  // Determine trend type
  let trend: TrendInsight['trend']
  let severity: TrendInsight['severity']
  let description: string
  let recommendation: string

  if (volatility > 50) {
    trend = 'volatile'
    severity = 'high'
    description = `${metricName} shows high volatility with ${volatility.toFixed(1)}% variance`
    recommendation = 'Consider stabilizing factors and review underlying business drivers'
  } else if (avgGrowthRate > 10) {
    trend = 'positive'
    severity = 'low'
    description = `${metricName} shows strong growth at ${avgGrowthRate.toFixed(1)}% average`
    recommendation = 'Maintain current strategies and consider scaling opportunities'
  } else if (avgGrowthRate < -10) {
    trend = 'negative'
    severity = 'high'
    description = `${metricName} declining at ${Math.abs(avgGrowthRate).toFixed(1)}% average`
    recommendation = 'Immediate attention required - review cost structure and revenue drivers'
  } else {
    trend = 'stable'
    severity = 'medium'
    description = `${metricName} remains relatively stable with ${Math.abs(avgGrowthRate).toFixed(1)}% variance`
    recommendation = 'Monitor for opportunities to accelerate growth'
  }

  const chartData = values.map((value, index) => ({
    period: periods[index] || `Period ${index + 1}`,
    value
  }))

  return {
    metric: metricName,
    trend,
    growthRate: avgGrowthRate,
    description,
    recommendation,
    severity,
    chartData
  }
}

const getAnalysisMetrics = (statementType: string): string[] => {
  switch (statementType) {
    case 'income-statement':
      return ['Revenue', 'Gross Profit', 'Operating Income', 'Net Income', 'Operating Expenses']
    case 'balance-sheet':
      return ['Total Assets', 'Total Liabilities', 'Cash', 'Accounts Receivable']
    case 'cash-flow-statement':
      return ['Operating Cash Flow', 'Investing Cash Flow', 'Financing Cash Flow', 'Net Change in Cash', 'Ending Cash Balance']
    default:
      return ['Revenue', 'Profit', 'Expenses', 'Cash']
  }
}

export function TrendInsights({ data, config }: TrendInsightsProps) {
  const insights = useMemo(() => {
    if (!data?.rows || !data?.columns) return []

    const trendInsights: TrendInsight[] = []
    const periods = data.columns

    // Analyze key metrics for trends
    const keyMetrics = getAnalysisMetrics(config.statementType)
    
    keyMetrics.forEach(metricName => {
      const row = data.rows.find((r: any) => 
        r.name.toLowerCase().includes(metricName.toLowerCase())
      )
      
      if (row && row.values && row.values.length >= 3) {
        const values = row.values.filter((v: number) => v !== 0)
        if (values.length >= 3) {
          const analysis = analyzeTrend(values, periods, row.name)
          if (analysis) {
            trendInsights.push(analysis)
          }
        }
      }
    })
    
    return trendInsights.slice(0, 3) // Show top 3 insights
  }, [data, config.statementType])

  if (insights.length === 0) return null

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Trend Analysis</h3>
        <div className="flex items-center text-sm text-gray-500">
          <Info className="w-4 h-4 mr-1" />
          AI-Powered Insights
        </div>
      </div>
      
      <div className="space-y-4">
        {insights.map((insight, index) => (
          <div key={index} className={`rounded-lg border p-4 ${
            insight.severity === 'high' ? 'border-red-200 bg-red-50' :
            insight.severity === 'medium' ? 'border-yellow-200 bg-yellow-50' :
            'border-green-200 bg-green-50'
          }`}>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center mb-2">
                  {insight.trend === 'positive' ? (
                    <TrendingUp className="w-5 h-5 text-green-600 mr-2" />
                  ) : insight.trend === 'negative' ? (
                    <TrendingDown className="w-5 h-5 text-red-600 mr-2" />
                  ) : insight.trend === 'volatile' ? (
                    <AlertTriangle className="w-5 h-5 text-yellow-600 mr-2" />
                  ) : (
                    <CheckCircle className="w-5 h-5 text-blue-600 mr-2" />
                  )}
                  <h4 className="font-semibold text-gray-900">{insight.metric}</h4>
                  <span className={`ml-2 px-2 py-1 text-xs font-medium rounded-full ${
                    insight.trend === 'positive' ? 'bg-green-100 text-green-800' :
                    insight.trend === 'negative' ? 'bg-red-100 text-red-800' :
                    insight.trend === 'volatile' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-blue-100 text-blue-800'
                  }`}>
                    {insight.trend}
                  </span>
                </div>
                
                <p className="text-sm text-gray-700 mb-2">{insight.description}</p>
                <p className="text-sm text-gray-600 italic">{insight.recommendation}</p>
              </div>
              
              <div className="w-32 h-16 ml-4">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={insight.chartData}>
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke={
                        insight.trend === 'positive' ? '#10B981' :
                        insight.trend === 'negative' ? '#EF4444' :
                        insight.trend === 'volatile' ? '#F59E0B' :
                        '#3B82F6'
                      }
                      strokeWidth={2}
                      dot={false}
                    />
                    <Tooltip
                      formatter={(value: number) => [`$${Math.abs(value).toLocaleString()}`, insight.metric]}
                      labelFormatter={(label) => `Period: ${label}`}
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid #E5E7EB',
                        borderRadius: '6px',
                        fontSize: '12px'
                      }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}