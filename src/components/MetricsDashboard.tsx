import { useMemo } from 'react'
import { LineChart, Line, ResponsiveContainer, AreaChart, Area } from 'recharts'
import { TrendingUp, TrendingDown, DollarSign, Percent, BarChart3 } from 'lucide-react'
import { AppConfig } from './FinanceApp'

interface MetricsDashboardProps {
  data: any
  config: AppConfig
}

interface MetricCard {
  title: string
  value: string
  change: number
  changeLabel: string
  trend: 'up' | 'down' | 'neutral'
  sparklineData: Array<{ value: number }>
  color: string
}

// Helper functions defined outside component to avoid hoisting issues
const formatValue = (value: number) => {
  const absValue = Math.abs(value)
  if (absValue >= 1000000) {
    return `$${(absValue / 1000000).toFixed(1)}M`
  } else if (absValue >= 1000) {
    return `$${(absValue / 1000).toFixed(0)}K`
  }
  return `$${absValue.toLocaleString()}`
}

const getKeyMetrics = (statementType: string): string[] => {
  switch (statementType) {
    case 'income-statement':
      return ['Revenue', 'Gross Profit', 'Operating Income', 'Net Income']
    case 'balance-sheet':
      return ['Total Assets', 'Total Liabilities', 'Shareholders Equity', 'Cash']
    case 'cash-flow-statement':
      return ['Operating Cash Flow', 'Investing Cash Flow', 'Financing Cash Flow', 'Net Change in Cash']
    default:
      return ['Revenue', 'Profit', 'Assets', 'Cash']
  }
}

const getMetricColor = (metricName: string): string => {
  const colorMap: Record<string, string> = {
    'revenue': 'from-blue-500 to-blue-600',
    'profit': 'from-green-500 to-green-600',
    'income': 'from-green-500 to-green-600',
    'assets': 'from-purple-500 to-purple-600',
    'cash': 'from-emerald-500 to-emerald-600',
    'expenses': 'from-red-500 to-red-600',
    'liabilities': 'from-orange-500 to-orange-600',
    'equity': 'from-indigo-500 to-indigo-600'
  }
  
  const key = Object.keys(colorMap).find(k => 
    metricName.toLowerCase().includes(k)
  )
  
  return colorMap[key || 'revenue']
}

export function MetricsDashboard({ data, config }: MetricsDashboardProps) {
  const metrics = useMemo(() => {
    if (!data?.rows || !data?.columns) return []

    const cards: MetricCard[] = []
    const periods = data.columns
    
    // Find key metrics based on statement type
    const keyMetrics = getKeyMetrics(config.statementType)
    
    keyMetrics.forEach(metricName => {
      const row = data.rows.find((r: any) => 
        r.name.toLowerCase().includes(metricName.toLowerCase()) ||
        metricName.toLowerCase().includes(r.name.toLowerCase())
      )
      
      if (row && row.values) {
        const values = row.values.filter((v: number) => v !== 0)
        if (values.length >= 2) {
          const currentValue = values[values.length - 1]
          const previousValue = values[values.length - 2]
          const change = previousValue !== 0 ? ((currentValue - previousValue) / Math.abs(previousValue)) * 100 : 0
          
          const sparklineData = values.map((value: number) => ({ value }))
          
          cards.push({
            title: row.name,
            value: formatValue(currentValue),
            change: Math.abs(change),
            changeLabel: `${change >= 0 ? '+' : ''}${change.toFixed(1)}%`,
            trend: change > 0 ? 'up' : change < 0 ? 'down' : 'neutral',
            sparklineData,
            color: getMetricColor(metricName)
          })
        }
      }
    })
    
    return cards.slice(0, 4) // Show top 4 metrics
  }, [data, config.statementType])

  if (metrics.length === 0) return null

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">Key Metrics</h3>
        <div className="flex items-center text-sm text-gray-500">
          <BarChart3 className="w-4 h-4 mr-1" />
          Live Dashboard
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((metric, index) => (
          <div key={index} className="bg-gradient-to-br from-gray-50 to-white rounded-lg border border-gray-100 p-4 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-2">
              <div className={`p-2 rounded-lg bg-gradient-to-r ${metric.color}`}>
                <DollarSign className="w-4 h-4 text-white" />
              </div>
              <div className={`flex items-center text-sm font-medium ${
                metric.trend === 'up' ? 'text-green-600' : 
                metric.trend === 'down' ? 'text-red-600' : 'text-gray-600'
              }`}>
                {metric.trend === 'up' ? (
                  <TrendingUp className="w-3 h-3 mr-1" />
                ) : metric.trend === 'down' ? (
                  <TrendingDown className="w-3 h-3 mr-1" />
                ) : (
                  <Percent className="w-3 h-3 mr-1" />
                )}
                {metric.changeLabel}
              </div>
            </div>
            
            <div className="mb-2">
              <p className="text-2xl font-bold text-gray-900">{metric.value}</p>
              <p className="text-sm text-gray-600 truncate">{metric.title}</p>
            </div>
            
            <div className="h-12">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={metric.sparklineData}>
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke={metric.trend === 'up' ? '#10B981' : metric.trend === 'down' ? '#EF4444' : '#6B7280'}
                    fill={metric.trend === 'up' ? '#10B981' : metric.trend === 'down' ? '#EF4444' : '#6B7280'}
                    fillOpacity={0.2}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

