import { useState, useMemo } from 'react'
import { 
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ComposedChart, ReferenceLine
} from 'recharts'
import { 
  TrendingUp, BarChart3, PieChart as PieChartIcon, Activity, 
  X, Maximize2, Download, Share2, Eye, EyeOff 
} from 'lucide-react'
import { AppConfig } from './FinanceApp'

interface VisualizationProps {
  data: any
  config: AppConfig
  isOpen: boolean
  onClose: () => void
}

type ChartType = 'line' | 'area' | 'bar' | 'pie' | 'composed'

interface ChartData {
  period: string
  [key: string]: string | number
}

const COLORS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
  '#06B6D4', '#84CC16', '#F97316', '#EC4899', '#6366F1'
]

export function FinancialVisualization({ data, config, isOpen, onClose }: VisualizationProps) {
  const [selectedChart, setSelectedChart] = useState<ChartType>('line')
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>([])
  const [showGrowthRates, setShowGrowthRates] = useState(false)

  // Transform financial data for charts
  const chartData = useMemo(() => {
    if (!data?.rows || !data?.columns) return []

    const periods = data.columns
    const transformedData: ChartData[] = []

    periods.forEach((period: string, periodIndex: number) => {
      const dataPoint: ChartData = { period }
      
      data.rows.forEach((row: any) => {
        if (row.values && row.values[periodIndex] !== undefined) {
          dataPoint[row.name] = row.values[periodIndex]
        }
      })
      
      transformedData.push(dataPoint)
    })

    return transformedData
  }, [data])

  // Get available metrics for selection
  const availableMetrics = useMemo(() => {
    if (!data?.rows) return []
    return data.rows
      .filter((row: any) => !row.isTotal && row.values?.some((v: number) => v !== 0))
      .map((row: any) => row.name)
  }, [data])

  // Initialize selected metrics if empty
  useMemo(() => {
    if (selectedMetrics.length === 0 && availableMetrics.length > 0) {
      setSelectedMetrics(availableMetrics.slice(0, 5)) // Select first 5 metrics
    }
  }, [availableMetrics, selectedMetrics.length])

  // Calculate growth rates
  const growthData = useMemo(() => {
    if (!showGrowthRates || chartData.length < 2) return []

    return chartData.slice(1).map((current, index) => {
      const previous = chartData[index]
      const growthPoint: ChartData = { period: current.period }

      selectedMetrics.forEach(metric => {
        const currentValue = Number(current[metric]) || 0
        const previousValue = Number(previous[metric]) || 0
        
        if (previousValue !== 0) {
          growthPoint[`${metric} Growth %`] = ((currentValue - previousValue) / Math.abs(previousValue)) * 100
        }
      })

      return growthPoint
    })
  }, [chartData, selectedMetrics, showGrowthRates])

  const displayData = showGrowthRates ? growthData : chartData
  const displayMetrics = showGrowthRates 
    ? selectedMetrics.map(m => `${m} Growth %`)
    : selectedMetrics

  const toggleMetric = (metric: string) => {
    setSelectedMetrics(prev => 
      prev.includes(metric) 
        ? prev.filter(m => m !== metric)
        : [...prev, metric]
    )
  }

  const formatValue = (value: number) => {
    if (showGrowthRates) {
      return `${value.toFixed(1)}%`
    }
    return `$${Math.abs(value).toLocaleString()}`
  }

  const formatTooltipValue = (value: number, name: string) => {
    if (showGrowthRates) {
      return [`${value.toFixed(1)}%`, name]
    }
    return [`$${Math.abs(value).toLocaleString()}`, name]
  }

  const renderChart = () => {
    const commonProps = {
      data: displayData,
      margin: { top: 20, right: 30, left: 20, bottom: 5 }
    }

    switch (selectedChart) {
      case 'line':
        return (
          <LineChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis dataKey="period" stroke="#6B7280" />
            <YAxis stroke="#6B7280" tickFormatter={formatValue} />
            <Tooltip 
              formatter={formatTooltipValue}
              labelStyle={{ color: '#374151' }}
              contentStyle={{ 
                backgroundColor: 'white', 
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
              }}
            />
            <Legend />
            {displayMetrics.map((metric, index) => (
              <Line
                key={metric}
                type="monotone"
                dataKey={metric}
                stroke={COLORS[index % COLORS.length]}
                strokeWidth={2}
                dot={{ fill: COLORS[index % COLORS.length], strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: COLORS[index % COLORS.length], strokeWidth: 2 }}
              />
            ))}
          </LineChart>
        )

      case 'area':
        return (
          <AreaChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis dataKey="period" stroke="#6B7280" />
            <YAxis stroke="#6B7280" tickFormatter={formatValue} />
            <Tooltip formatter={formatTooltipValue} />
            <Legend />
            {displayMetrics.map((metric, index) => (
              <Area
                key={metric}
                type="monotone"
                dataKey={metric}
                stackId="1"
                stroke={COLORS[index % COLORS.length]}
                fill={COLORS[index % COLORS.length]}
                fillOpacity={0.6}
              />
            ))}
          </AreaChart>
        )

      case 'bar':
        return (
          <BarChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis dataKey="period" stroke="#6B7280" />
            <YAxis stroke="#6B7280" tickFormatter={formatValue} />
            <Tooltip formatter={formatTooltipValue} />
            <Legend />
            {displayMetrics.map((metric, index) => (
              <Bar
                key={metric}
                dataKey={metric}
                fill={COLORS[index % COLORS.length]}
                radius={[2, 2, 0, 0]}
              />
            ))}
          </BarChart>
        )

      case 'composed':
        return (
          <ComposedChart {...commonProps}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis dataKey="period" stroke="#6B7280" />
            <YAxis stroke="#6B7280" tickFormatter={formatValue} />
            <Tooltip formatter={formatTooltipValue} />
            <Legend />
            {displayMetrics.slice(0, 2).map((metric, index) => (
              <Bar
                key={metric}
                dataKey={metric}
                fill={COLORS[index % COLORS.length]}
                fillOpacity={0.8}
                radius={[2, 2, 0, 0]}
              />
            ))}
            {displayMetrics.slice(2, 4).map((metric, index) => (
              <Line
                key={metric}
                type="monotone"
                dataKey={metric}
                stroke={COLORS[(index + 2) % COLORS.length]}
                strokeWidth={2}
                dot={{ fill: COLORS[(index + 2) % COLORS.length], strokeWidth: 2, r: 4 }}
              />
            ))}
          </ComposedChart>
        )

      case 'pie':
        const pieData = displayMetrics.map((metric, index) => ({
          name: metric,
          value: displayData.reduce((sum, item) => sum + Math.abs(Number(item[metric]) || 0), 0),
          fill: COLORS[index % COLORS.length]
        })).filter(item => item.value > 0)

        return (
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
              outerRadius={120}
              fill="#8884d8"
              dataKey="value"
            >
              {pieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Pie>
            <Tooltip formatter={(value: number) => formatValue(value)} />
          </PieChart>
        )

      default:
        return null
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-7xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-lg">
                <Activity className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Financial Visualizations
                </h3>
                <p className="text-sm text-gray-600">
                  {config.industry} • {config.statementType.replace('-', ' ')} • {config.companySize}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <Download className="w-4 h-4 text-gray-500" />
              </button>
              <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <Share2 className="w-4 h-4 text-gray-500" />
              </button>
              <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <Maximize2 className="w-4 h-4 text-gray-500" />
              </button>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex h-[calc(90vh-80px)]">
          {/* Sidebar Controls */}
          <div className="w-80 bg-gray-50 border-r border-gray-200 p-6 overflow-y-auto">
            {/* Chart Type Selection */}
            <div className="mb-6">
              <h4 className="text-sm font-semibold text-gray-900 mb-3">Chart Type</h4>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { type: 'line' as ChartType, icon: TrendingUp, label: 'Line' },
                  { type: 'area' as ChartType, icon: Activity, label: 'Area' },
                  { type: 'bar' as ChartType, icon: BarChart3, label: 'Bar' },
                  { type: 'pie' as ChartType, icon: PieChartIcon, label: 'Pie' },
                ].map(({ type, icon: Icon, label }) => (
                  <button
                    key={type}
                    onClick={() => setSelectedChart(type)}
                    className={`flex items-center space-x-2 p-3 rounded-lg border transition-colors ${
                      selectedChart === type
                        ? 'bg-blue-50 border-blue-200 text-blue-700'
                        : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-sm font-medium">{label}</span>
                  </button>
                ))}
                <button
                  onClick={() => setSelectedChart('composed')}
                  className={`flex items-center space-x-2 p-3 rounded-lg border transition-colors col-span-2 ${
                    selectedChart === 'composed'
                      ? 'bg-blue-50 border-blue-200 text-blue-700'
                      : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <Activity className="w-4 h-4" />
                  <span className="text-sm font-medium">Combined</span>
                </button>
              </div>
            </div>

            {/* Growth Rate Toggle */}
            <div className="mb-6">
              <button
                onClick={() => setShowGrowthRates(!showGrowthRates)}
                className={`flex items-center space-x-2 p-3 rounded-lg border transition-colors w-full ${
                  showGrowthRates
                    ? 'bg-green-50 border-green-200 text-green-700'
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {showGrowthRates ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                <span className="text-sm font-medium">
                  {showGrowthRates ? 'Show Growth Rates' : 'Show Absolute Values'}
                </span>
              </button>
            </div>

            {/* Metric Selection */}
            <div>
              <h4 className="text-sm font-semibold text-gray-900 mb-3">
                Select Metrics ({selectedMetrics.length})
              </h4>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {availableMetrics.map((metric, index) => (
                  <label
                    key={metric}
                    className="flex items-center space-x-3 p-2 rounded-lg hover:bg-white transition-colors cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedMetrics.includes(metric)}
                      onChange={() => toggleMetric(metric)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <div className="flex items-center space-x-2 flex-1">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      />
                      <span className="text-sm text-gray-700 truncate">{metric}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Chart Area */}
          <div className="flex-1 p-6">
            <div className="h-full bg-white rounded-xl border border-gray-200 p-6">
              {displayData.length > 0 && selectedMetrics.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  {renderChart()}
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-500">
                  <div className="text-center">
                    <Activity className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                    <p className="text-lg font-medium">No Data to Display</p>
                    <p className="text-sm">Select metrics from the sidebar to create visualizations</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}