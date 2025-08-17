import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  Calculator, 
  TrendingUp, 
  TrendingDown, 
  Target, 
  Search, 
  Filter,
  Info,
  CheckCircle,
  AlertTriangle,
  Eye
} from 'lucide-react'
import { FinancialRatio, TimePeriod } from '@/types/financial'

interface FinancialRatiosComponentProps {
  ratios: FinancialRatio[]
  periods: TimePeriod[]
}

export function FinancialRatiosComponent({ ratios, periods }: FinancialRatiosComponentProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [selectedPeriod, setSelectedPeriod] = useState<string>('all')
  const [showOnlyPoor, setShowOnlyPoor] = useState(false)

  // Get unique categories
  const categories = Array.from(new Set(ratios.map(ratio => ratio.category)))

  // Filter ratios
  const filteredRatios = ratios.filter(ratio => {
    const matchesSearch = ratio.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         ratio.interpretation.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === 'all' || ratio.category === selectedCategory
    const matchesPeriod = selectedPeriod === 'all' || ratio.name.includes(selectedPeriod)
    const matchesPoor = !showOnlyPoor || ratio.isGood === false
    
    return matchesSearch && matchesCategory && matchesPeriod && matchesPoor
  })

  // Group ratios by category
  const groupedRatios = filteredRatios.reduce((groups, ratio) => {
    const category = ratio.category || 'Other'
    if (!groups[category]) {
      groups[category] = []
    }
    groups[category].push(ratio)
    return groups
  }, {} as Record<string, FinancialRatio[]>)

  const formatRatioValue = (value: number, ratio: FinancialRatio): string => {
    if (ratio.name.toLowerCase().includes('ratio') || ratio.name.toLowerCase().includes('times')) {
      return `${value.toFixed(2)}x`
    }
    if (ratio.name.toLowerCase().includes('%') || ratio.name.toLowerCase().includes('margin') || ratio.name.toLowerCase().includes('rate')) {
      return `${value.toFixed(1)}%`
    }
    return value.toFixed(2)
  }

  const getRatioColor = (ratio: FinancialRatio): string => {
    if (ratio.isGood === null) return 'text-muted-foreground'
    return ratio.isGood ? 'text-green-600' : 'text-red-600'
  }

  const getRatioIcon = (ratio: FinancialRatio) => {
    if (ratio.isGood === null) return <Target className="h-4 w-4 text-muted-foreground" />
    return ratio.isGood 
      ? <CheckCircle className="h-4 w-4 text-green-500" />
      : <AlertTriangle className="h-4 w-4 text-red-500" />
  }

  const getBenchmarkComparison = (ratio: FinancialRatio): string => {
    if (!ratio.benchmark) return ''
    
    const diff = ratio.value - ratio.benchmark
    const diffPercent = (diff / ratio.benchmark) * 100
    
    if (Math.abs(diffPercent) < 5) return 'On target'
    return diff > 0 
      ? `${Math.abs(diffPercent).toFixed(1)}% above benchmark`
      : `${Math.abs(diffPercent).toFixed(1)}% below benchmark`
  }

  const goodRatios = ratios.filter(r => r.isGood === true).length
  const poorRatios = ratios.filter(r => r.isGood === false).length
  const neutralRatios = ratios.filter(r => r.isGood === null).length

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                Financial Ratios
              </CardTitle>
              <CardDescription>
                Key financial ratios with industry benchmarks and interpretations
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
                placeholder="Search ratios..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map(category => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant={showOnlyPoor ? "destructive" : "outline"}
              onClick={() => setShowOnlyPoor(!showOnlyPoor)}
            >
              <Filter className="h-4 w-4 mr-1" />
              Poor Performance
            </Button>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-primary">{ratios.length}</div>
              <div className="text-sm text-muted-foreground">Total Ratios</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-green-600">{goodRatios}</div>
              <div className="text-sm text-muted-foreground">Good</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-red-600">{poorRatios}</div>
              <div className="text-sm text-muted-foreground">Poor</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-gray-600">{neutralRatios}</div>
              <div className="text-sm text-muted-foreground">Neutral</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Ratios by Category */}
      <div className="space-y-6">
        {Object.entries(groupedRatios).length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Calculator className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="text-lg font-semibold mb-2">No Ratios Found</h3>
              <p className="text-muted-foreground">
                {ratios.length === 0 
                  ? "No financial ratios have been calculated yet"
                  : "No ratios match your current filters"
                }
              </p>
            </CardContent>
          </Card>
        ) : (
          Object.entries(groupedRatios).map(([category, categoryRatios]) => (
            <Card key={category}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg">{category}</CardTitle>
                    <CardDescription>
                      {categoryRatios.length} ratio{categoryRatios.length !== 1 ? 's' : ''}
                    </CardDescription>
                  </div>
                  <Badge variant="outline">
                    {categoryRatios.filter(r => r.isGood === true).length} good, {' '}
                    {categoryRatios.filter(r => r.isGood === false).length} poor
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {categoryRatios.map((ratio, index) => (
                    <Card key={index} className="transition-all hover:shadow-md">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              {getRatioIcon(ratio)}
                              <div>
                                <h4 className="font-semibold">{ratio.name}</h4>
                                <p className="text-sm text-muted-foreground">
                                  {ratio.interpretation}
                                </p>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-3">
                              <div>
                                <span className="text-sm text-muted-foreground">Value:</span>
                                <div className={`text-xl font-bold font-mono ${getRatioColor(ratio)}`}>
                                  {formatRatioValue(ratio.value, ratio)}
                                </div>
                              </div>
                              
                              {ratio.benchmark && (
                                <div>
                                  <span className="text-sm text-muted-foreground">Benchmark:</span>
                                  <div className="font-mono">
                                    {formatRatioValue(ratio.benchmark, ratio)}
                                  </div>
                                </div>
                              )}
                              
                              {ratio.industryAverage && (
                                <div>
                                  <span className="text-sm text-muted-foreground">Industry Avg:</span>
                                  <div className="font-mono">
                                    {formatRatioValue(ratio.industryAverage, ratio)}
                                  </div>
                                </div>
                              )}

                              <div>
                                <span className="text-sm text-muted-foreground">Performance:</span>
                                <div className={`font-medium ${getRatioColor(ratio)}`}>
                                  {ratio.isGood === null ? 'Neutral' : ratio.isGood ? 'Good' : 'Poor'}
                                </div>
                              </div>
                            </div>

                            {/* Formula */}
                            <div className="mb-3">
                              <span className="text-sm text-muted-foreground">Formula:</span>
                              <div className="p-2 bg-muted rounded font-mono text-sm mt-1">
                                {ratio.formula}
                              </div>
                            </div>

                            {/* Benchmark Comparison */}
                            {ratio.benchmark && (
                              <div className="p-3 bg-blue-50 border border-blue-200 rounded">
                                <div className="flex items-center gap-2 mb-1">
                                  <Info className="h-4 w-4 text-blue-500" />
                                  <span className="font-medium text-blue-900">Benchmark Analysis</span>
                                </div>
                                <p className="text-blue-800 text-sm">
                                  {getBenchmarkComparison(ratio)}
                                </p>
                              </div>
                            )}
                          </div>

                          <div className="ml-4">
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Ratio Trends (if multiple periods) */}
      {periods.length > 1 && ratios.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Ratio Trends</CardTitle>
            <CardDescription>
              How your key ratios are changing over time
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {categories.slice(0, 3).map(category => {
                const categoryRatios = ratios.filter(r => r.category === category)
                const ratiosByPeriod = periods.map(period => {
                  const periodRatio = categoryRatios.find(r => r.name.includes(period.label))
                  return {
                    period: period.label,
                    ratio: periodRatio
                  }
                }).filter(item => item.ratio)

                if (ratiosByPeriod.length < 2) return null

                const trend = ratiosByPeriod.length >= 2 
                  ? ratiosByPeriod[ratiosByPeriod.length - 1].ratio!.value > ratiosByPeriod[0].ratio!.value
                    ? 'improving'
                    : 'declining'
                  : 'stable'

                return (
                  <div key={category} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <h4 className="font-semibold">{category}</h4>
                      <p className="text-sm text-muted-foreground">
                        {ratiosByPeriod.length} periods tracked
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="font-mono text-sm">
                          {ratiosByPeriod.map(item => 
                            formatRatioValue(item.ratio!.value, item.ratio!)
                          ).join(' → ')}
                        </div>
                        <div className={`text-sm font-medium ${
                          trend === 'improving' ? 'text-green-600' : 
                          trend === 'declining' ? 'text-red-600' : 'text-muted-foreground'
                        }`}>
                          {trend === 'improving' ? 'Improving' : 
                           trend === 'declining' ? 'Declining' : 'Stable'}
                        </div>
                      </div>
                      {trend === 'improving' ? (
                        <TrendingUp className="h-5 w-5 text-green-500" />
                      ) : trend === 'declining' ? (
                        <TrendingDown className="h-5 w-5 text-red-500" />
                      ) : (
                        <Target className="h-5 w-5 text-muted-foreground" />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}