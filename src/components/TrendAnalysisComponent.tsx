import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  Zap, 
  Search, 
  Filter,
  BarChart3,
  Eye,
  Target
} from 'lucide-react'
import { TrendAnalysis, LineItem, TimePeriod } from '@/types/financial'

interface TrendAnalysisComponentProps {
  trends: TrendAnalysis[]
  lineItems: LineItem[]
  periods: TimePeriod[]
}

export function TrendAnalysisComponent({ 
  trends, 
  lineItems, 
  periods 
}: TrendAnalysisComponentProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedTrend, setSelectedTrend] = useState<string>('all')
  const [sortBy, setSortBy] = useState<'growth' | 'volatility' | 'confidence'>('growth')

  // Filter and sort trends
  const filteredTrends = trends
    .filter(trend => {
      const lineItem = lineItems.find(item => item.id === trend.lineItem)
      const matchesSearch = lineItem?.displayName.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesTrend = selectedTrend === 'all' || trend.trend === selectedTrend
      
      return matchesSearch && matchesTrend
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'growth':
          return Math.abs(b.growthRate) - Math.abs(a.growthRate)
        case 'volatility':
          const aVolatility = Math.max(...a.growthRates.map(Math.abs))
          const bVolatility = Math.max(...b.growthRates.map(Math.abs))
          return bVolatility - aVolatility
        case 'confidence':
          return b.confidence - a.confidence
        default:
          return 0
      }
    })

  const trendCounts = {
    increasing: trends.filter(t => t.trend === 'increasing').length,
    decreasing: trends.filter(t => t.trend === 'decreasing').length,
    stable: trends.filter(t => t.trend === 'stable').length,
    volatile: trends.filter(t => t.trend === 'volatile').length
  }

  const formatPercentage = (value: number): string => {
    return `${value >= 0 ? '+' : ''}${(value * 100).toFixed(1)}%`
  }

  const formatCurrency = (value: number): string => {
    if (Math.abs(value) >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`
    } else if (Math.abs(value) >= 1000) {
      return `$${(value / 1000).toFixed(1)}K`
    } else {
      return `$${value.toLocaleString()}`
    }
  }

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'increasing':
        return <TrendingUp className="h-4 w-4 text-green-500" />
      case 'decreasing':
        return <TrendingDown className="h-4 w-4 text-red-500" />
      case 'volatile':
        return <Zap className="h-4 w-4 text-orange-500" />
      default:
        return <Minus className="h-4 w-4 text-muted-foreground" />
    }
  }

  const getTrendColor = (trend: string): string => {
    switch (trend) {
      case 'increasing':
        return 'text-green-600'
      case 'decreasing':
        return 'text-red-600'
      case 'volatile':
        return 'text-orange-600'
      default:
        return 'text-muted-foreground'
    }
  }

  const getTrendBadgeVariant = (trend: string) => {
    switch (trend) {
      case 'increasing':
        return 'default'
      case 'decreasing':
        return 'destructive'
      case 'volatile':
        return 'secondary'
      default:
        return 'outline'
    }
  }

  const calculateVolatility = (growthRates: number[]): number => {
    if (growthRates.length === 0) return 0
    const mean = growthRates.reduce((sum, rate) => sum + rate, 0) / growthRates.length
    const variance = growthRates.reduce((sum, rate) => sum + Math.pow(rate - mean, 2), 0) / growthRates.length
    return Math.sqrt(variance)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Trend Analysis
              </CardTitle>
              <CardDescription>
                Analyze growth patterns and trends across your financial data
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search line items..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={selectedTrend} onValueChange={setSelectedTrend}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Trends</SelectItem>
                <SelectItem value="increasing">Increasing</SelectItem>
                <SelectItem value="decreasing">Decreasing</SelectItem>
                <SelectItem value="stable">Stable</SelectItem>
                <SelectItem value="volatile">Volatile</SelectItem>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="growth">Sort by Growth</SelectItem>
                <SelectItem value="volatility">Sort by Volatility</SelectItem>
                <SelectItem value="confidence">Sort by Confidence</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-green-600">{trendCounts.increasing}</div>
              <div className="text-sm text-muted-foreground">Increasing</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-red-600">{trendCounts.decreasing}</div>
              <div className="text-sm text-muted-foreground">Decreasing</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-gray-600">{trendCounts.stable}</div>
              <div className="text-sm text-muted-foreground">Stable</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-orange-600">{trendCounts.volatile}</div>
              <div className="text-sm text-muted-foreground">Volatile</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Trend Details */}
      <Card>
        <CardHeader>
          <CardTitle>Trend Details</CardTitle>
          <CardDescription>
            Detailed analysis of growth patterns for each line item
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredTrends.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No trends found</p>
              <p className="text-sm">
                {trends.length === 0 
                  ? "Insufficient data for trend analysis"
                  : "No trends match your current filters"
                }
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredTrends.map((trend, index) => {
                const lineItem = lineItems.find(item => item.id === trend.lineItem)
                const volatility = calculateVolatility(trend.growthRates)
                
                return (
                  <Card key={index} className="transition-all hover:shadow-md">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-3">
                            {getTrendIcon(trend.trend)}
                            <div>
                              <h4 className="font-semibold">{lineItem?.displayName}</h4>
                              <div className="flex items-center gap-2">
                                <Badge variant={getTrendBadgeVariant(trend.trend)} className="text-xs">
                                  {trend.trend.charAt(0).toUpperCase() + trend.trend.slice(1)}
                                </Badge>
                                <span className="text-sm text-muted-foreground">
                                  {trend.periods.length} periods
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                            <div>
                              <span className="text-sm text-muted-foreground">Avg Growth Rate:</span>
                              <div className={`font-mono font-bold ${getTrendColor(trend.trend)}`}>
                                {formatPercentage(trend.growthRate)}
                              </div>
                            </div>
                            <div>
                              <span className="text-sm text-muted-foreground">Volatility:</span>
                              <div className="font-mono">
                                {formatPercentage(volatility)}
                              </div>
                            </div>
                            <div>
                              <span className="text-sm text-muted-foreground">Confidence:</span>
                              <div className="font-mono">
                                {Math.round(trend.confidence * 100)}%
                              </div>
                            </div>
                            <div>
                              <span className="text-sm text-muted-foreground">Current Value:</span>
                              <div className="font-mono">
                                {formatCurrency(trend.values[trend.values.length - 1])}
                              </div>
                            </div>
                          </div>

                          {/* Value Progression */}
                          <div className="mb-4">
                            <span className="text-sm text-muted-foreground mb-2 block">Value Progression:</span>
                            <div className="flex items-center gap-2 text-sm font-mono">
                              {trend.values.slice(0, 5).map((value, idx) => (
                                <span key={idx} className="flex items-center">
                                  {formatCurrency(value)}
                                  {idx < Math.min(trend.values.length - 1, 4) && (
                                    <span className="mx-2 text-muted-foreground">→</span>
                                  )}
                                </span>
                              ))}
                              {trend.values.length > 5 && (
                                <span className="text-muted-foreground">...</span>
                              )}
                            </div>
                          </div>

                          {/* Growth Rate Breakdown */}
                          <div className="mb-4">
                            <span className="text-sm text-muted-foreground mb-2 block">Period-over-Period Growth:</span>
                            <div className="flex flex-wrap gap-2">
                              {trend.growthRates.slice(0, 6).map((rate, idx) => (
                                <Badge 
                                  key={idx} 
                                  variant="outline" 
                                  className={`text-xs ${
                                    rate > 0.1 ? 'border-green-500 text-green-700' :
                                    rate < -0.1 ? 'border-red-500 text-red-700' :
                                    'border-gray-500 text-gray-700'
                                  }`}
                                >
                                  {formatPercentage(rate)}
                                </Badge>
                              ))}
                              {trend.growthRates.length > 6 && (
                                <Badge variant="outline" className="text-xs">
                                  +{trend.growthRates.length - 6} more
                                </Badge>
                              )}
                            </div>
                          </div>

                          {/* Seasonality */}
                          {trend.seasonality && (
                            <div className="p-3 bg-blue-50 border border-blue-200 rounded">
                              <div className="flex items-center gap-2 mb-1">
                                <Target className="h-4 w-4 text-blue-500" />
                                <span className="font-medium text-blue-900">Seasonality Detected</span>
                              </div>
                              <p className="text-blue-800 text-sm">
                                {trend.seasonality.pattern || 'Seasonal patterns identified in the data'}
                              </p>
                            </div>
                          )}

                          {/* Trend Insights */}
                          <div className="mt-4 p-3 bg-muted rounded">
                            <h5 className="font-medium mb-2">Trend Insights</h5>
                            <div className="text-sm text-muted-foreground space-y-1">
                              {trend.trend === 'increasing' && (
                                <p>• Consistent upward trajectory with {formatPercentage(trend.growthRate)} average growth</p>
                              )}
                              {trend.trend === 'decreasing' && (
                                <p>• Declining trend with {formatPercentage(Math.abs(trend.growthRate))} average decrease</p>
                              )}
                              {trend.trend === 'volatile' && (
                                <p>• High volatility detected with {formatPercentage(volatility)} standard deviation</p>
                              )}
                              {trend.trend === 'stable' && (
                                <p>• Stable performance with minimal fluctuation</p>
                              )}
                              <p>• Analysis confidence: {Math.round(trend.confidence * 100)}%</p>
                              {volatility > 0.2 && (
                                <p>• High volatility may indicate external factors or data quality issues</p>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="ml-4">
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Trend Summary */}
      {trends.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Trend Summary</CardTitle>
            <CardDescription>
              Overall trend patterns across your financial model
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold mb-3">Growth Leaders</h4>
                <div className="space-y-2">
                  {trends
                    .filter(t => t.trend === 'increasing')
                    .sort((a, b) => b.growthRate - a.growthRate)
                    .slice(0, 3)
                    .map((trend, index) => {
                      const lineItem = lineItems.find(item => item.id === trend.lineItem)
                      return (
                        <div key={index} className="flex items-center justify-between p-2 bg-green-50 rounded">
                          <span className="text-sm font-medium">{lineItem?.displayName}</span>
                          <span className="text-sm font-mono text-green-600">
                            {formatPercentage(trend.growthRate)}
                          </span>
                        </div>
                      )
                    })}
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-3">Areas of Concern</h4>
                <div className="space-y-2">
                  {trends
                    .filter(t => t.trend === 'decreasing')
                    .sort((a, b) => a.growthRate - b.growthRate)
                    .slice(0, 3)
                    .map((trend, index) => {
                      const lineItem = lineItems.find(item => item.id === trend.lineItem)
                      return (
                        <div key={index} className="flex items-center justify-between p-2 bg-red-50 rounded">
                          <span className="text-sm font-medium">{lineItem?.displayName}</span>
                          <span className="text-sm font-mono text-red-600">
                            {formatPercentage(trend.growthRate)}
                          </span>
                        </div>
                      )
                    })}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}