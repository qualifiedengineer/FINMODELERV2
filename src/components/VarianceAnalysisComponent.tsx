import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  Search, 
  Filter,
  Target,
  BarChart3,
  Eye
} from 'lucide-react'
import { VarianceAnalysis, LineItem, TimePeriod } from '@/types/financial'

interface VarianceAnalysisComponentProps {
  variances: VarianceAnalysis[]
  lineItems: LineItem[]
  periods: TimePeriod[]
}

export function VarianceAnalysisComponent({ 
  variances, 
  lineItems, 
  periods 
}: VarianceAnalysisComponentProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedPeriod, setSelectedPeriod] = useState<string>('all')
  const [showOnlySignificant, setShowOnlySignificant] = useState(false)
  const [sortBy, setSortBy] = useState<'variance' | 'percentage' | 'absolute'>('percentage')

  // Filter and sort variances
  const filteredVariances = variances
    .filter(variance => {
      const lineItem = lineItems.find(item => item.id === variance.lineItemId)
      const period = periods.find(p => p.id === variance.periodId)
      
      const matchesSearch = lineItem?.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           period?.label.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesPeriod = selectedPeriod === 'all' || variance.periodId === selectedPeriod
      const matchesSignificant = !showOnlySignificant || variance.isSignificant
      
      return matchesSearch && matchesPeriod && matchesSignificant
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'variance':
          return Math.abs(b.variance) - Math.abs(a.variance)
        case 'percentage':
          return Math.abs(b.variancePercentage) - Math.abs(a.variancePercentage)
        case 'absolute':
          return Math.abs(b.variance) - Math.abs(a.variance)
        default:
          return 0
      }
    })

  const significantVariances = variances.filter(v => v.isSignificant)
  const positiveVariances = variances.filter(v => v.variance > 0)
  const negativeVariances = variances.filter(v => v.variance < 0)

  const formatCurrency = (value: number): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value)
  }

  const formatPercentage = (value: number): string => {
    return `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`
  }

  const getVarianceColor = (variance: number, isPercentage: boolean = false): string => {
    const threshold = isPercentage ? 10 : 1000
    if (Math.abs(variance) < threshold) return 'text-muted-foreground'
    return variance > 0 ? 'text-green-600' : 'text-red-600'
  }

  const getVarianceIcon = (variance: number) => {
    if (variance > 0) return <TrendingUp className="h-4 w-4 text-green-500" />
    if (variance < 0) return <TrendingDown className="h-4 w-4 text-red-500" />
    return <Target className="h-4 w-4 text-muted-foreground" />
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
                Variance Analysis
              </CardTitle>
              <CardDescription>
                Compare forecast vs actual performance across all line items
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
            
            <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Periods</SelectItem>
                {periods.map(period => (
                  <SelectItem key={period.id} value={period.id}>
                    {period.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="percentage">Sort by %</SelectItem>
                <SelectItem value="variance">Sort by Amount</SelectItem>
                <SelectItem value="absolute">Sort by Absolute</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant={showOnlySignificant ? "default" : "outline"}
              onClick={() => setShowOnlySignificant(!showOnlySignificant)}
            >
              <Filter className="h-4 w-4 mr-1" />
              Significant Only
            </Button>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-primary">{variances.length}</div>
              <div className="text-sm text-muted-foreground">Total Variances</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-red-600">{significantVariances.length}</div>
              <div className="text-sm text-muted-foreground">Significant</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-green-600">{positiveVariances.length}</div>
              <div className="text-sm text-muted-foreground">Positive</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-red-600">{negativeVariances.length}</div>
              <div className="text-sm text-muted-foreground">Negative</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Variance Table */}
      <Card>
        <CardHeader>
          <CardTitle>Variance Details</CardTitle>
          <CardDescription>
            Detailed breakdown of forecast vs actual variances
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredVariances.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No variances found</p>
              <p className="text-sm">
                {variances.length === 0 
                  ? "No forecast vs actual data available"
                  : "No variances match your current filters"
                }
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredVariances.map((variance, index) => {
                const lineItem = lineItems.find(item => item.id === variance.lineItemId)
                const period = periods.find(p => p.id === variance.periodId)
                
                return (
                  <Card key={index} className={`transition-all hover:shadow-md ${
                    variance.isSignificant ? 'border-orange-200 bg-orange-50/30' : ''
                  }`}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            {getVarianceIcon(variance.variance)}
                            <div>
                              <h4 className="font-semibold">{lineItem?.displayName}</h4>
                              <p className="text-sm text-muted-foreground">{period?.label}</p>
                            </div>
                            {variance.isSignificant && (
                              <Badge variant="destructive" className="text-xs">
                                <AlertTriangle className="h-3 w-3 mr-1" />
                                Significant
                              </Badge>
                            )}
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                            <div>
                              <span className="text-muted-foreground">Forecast:</span>
                              <div className="font-mono font-medium">
                                {formatCurrency(variance.forecast)}
                              </div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Actual:</span>
                              <div className="font-mono font-medium">
                                {formatCurrency(variance.actual)}
                              </div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Variance:</span>
                              <div className={`font-mono font-bold ${getVarianceColor(variance.variance)}`}>
                                {variance.variance >= 0 ? '+' : ''}{formatCurrency(variance.variance)}
                              </div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Variance %:</span>
                              <div className={`font-mono font-bold ${getVarianceColor(variance.variancePercentage, true)}`}>
                                {formatPercentage(variance.variancePercentage)}
                              </div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Impact:</span>
                              <div className="font-medium">
                                {Math.abs(variance.variancePercentage) > 20 ? 'High' :
                                 Math.abs(variance.variancePercentage) > 10 ? 'Medium' : 'Low'}
                              </div>
                            </div>
                          </div>

                          {variance.explanation && (
                            <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded">
                              <p className="text-blue-800 text-sm">{variance.explanation}</p>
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
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Variance Summary by Period */}
      {periods.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Variance Summary by Period</CardTitle>
            <CardDescription>
              Aggregate variance performance across time periods
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {periods.map(period => {
                const periodVariances = variances.filter(v => v.periodId === period.id)
                const totalVariance = periodVariances.reduce((sum, v) => sum + v.variance, 0)
                const avgVariancePercentage = periodVariances.length > 0 
                  ? periodVariances.reduce((sum, v) => sum + Math.abs(v.variancePercentage), 0) / periodVariances.length
                  : 0
                const significantCount = periodVariances.filter(v => v.isSignificant).length

                return (
                  <div key={period.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <h4 className="font-semibold">{period.label}</h4>
                      <p className="text-sm text-muted-foreground">
                        {periodVariances.length} variances, {significantCount} significant
                      </p>
                    </div>
                    <div className="text-right">
                      <div className={`font-mono font-bold ${getVarianceColor(totalVariance)}`}>
                        {totalVariance >= 0 ? '+' : ''}{formatCurrency(totalVariance)}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Avg: {avgVariancePercentage.toFixed(1)}%
                      </div>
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