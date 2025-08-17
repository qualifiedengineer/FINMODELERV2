import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle, 
  Target, 
  Zap,
  Download,
  RefreshCw,
  Eye,
  Calculator,
  Lightbulb,
  PieChart,
  LineChart
} from 'lucide-react'
import { RootState } from '@/store/store'
import { 
  AnalysisResult, 
  FinancialRatio, 
  TrendAnalysis, 
  VarianceAnalysis, 
  AIInsight,
  DataEntry,
  LineItem,
  TimePeriod
} from '@/types/financial'
import { VarianceAnalysisComponent } from './VarianceAnalysisComponent'
import { FinancialRatiosComponent } from './FinancialRatiosComponent'
import { TrendAnalysisComponent } from './TrendAnalysisComponent'
import { AIInsightsComponent } from './AIInsightsComponent'
import { useToast } from '@/hooks/use-toast'

interface AnalysisDashboardProps {
  onExportAnalysis?: () => void
}

export function AnalysisDashboard({ onExportAnalysis }: AnalysisDashboardProps) {
  const { toast } = useToast()
  const { currentModel } = useSelector((state: RootState) => state.financialModel)
  
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [selectedPeriod, setSelectedPeriod] = useState<string>('all')
  const [analysisType, setAnalysisType] = useState<string>('comprehensive')
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const lineItems = currentModel.lineItems || []
  const periods = currentModel.config?.periods || []
  const dataEntries = currentModel.data || []

  // Calculate key metrics
  const totalDataPoints = dataEntries.length
  const forecastDataPoints = dataEntries.filter(entry => entry.type === 'forecast').length
  const actualDataPoints = dataEntries.filter(entry => entry.type === 'actual').length
  const calculatedItems = lineItems.filter(item => item.isCalculated).length

  // Run comprehensive analysis
  const runAnalysis = async () => {
    if (lineItems.length === 0 || dataEntries.length === 0) {
      toast({
        title: "Insufficient Data",
        description: "Add line items and data entries to perform analysis",
        variant: "destructive"
      })
      return
    }

    setIsLoading(true)
    try {
      // Prepare data for analysis
      const analysisData = {
        lineItems,
        periods,
        dataEntries,
        modelConfig: currentModel.config,
        analysisType,
        selectedPeriod
      }

      const response = await fetch('/api/analysis/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: analysisData })
      })

      if (response.ok) {
        const result = await response.json()
        setAnalysisResult(result)
        setLastUpdated(new Date())
        
        toast({
          title: "Analysis Complete",
          description: `Generated ${result.insights?.length || 0} insights and ${result.ratios?.length || 0} ratios`
        })
      } else {
        throw new Error('Analysis failed')
      }
    } catch (error) {
      console.error('Analysis error:', error)
      
      // Generate fallback analysis
      const fallbackAnalysis = generateFallbackAnalysis()
      setAnalysisResult(fallbackAnalysis)
      setLastUpdated(new Date())
      
      toast({
        title: "Analysis Complete (Offline)",
        description: "Generated basic analysis without AI insights",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Generate fallback analysis when AI is unavailable
  const generateFallbackAnalysis = (): AnalysisResult => {
    const variances = calculateVariances()
    const ratios = calculateBasicRatios()
    const trends = calculateTrends()
    
    return {
      insights: [
        {
          type: 'insight',
          title: 'Data Overview',
          description: `Model contains ${lineItems.length} line items across ${periods.length} periods with ${totalDataPoints} data points`,
          confidence: 1.0,
          impact: 'medium',
          actionable: false,
          relatedItems: []
        }
      ],
      warnings: [],
      recommendations: [
        'Review variance analysis for significant deviations',
        'Ensure all required data points are entered',
        'Validate calculated formulas for accuracy'
      ],
      ratios,
      trends,
      variances,
      anomalies: [],
      summary: `Analysis of ${lineItems.length} line items shows ${variances.filter(v => v.isSignificant).length} significant variances`,
      confidence: 0.7,
      generatedAt: new Date()
    }
  }

  // Calculate variance analysis
  const calculateVariances = (): VarianceAnalysis[] => {
    const variances: VarianceAnalysis[] = []
    
    lineItems.forEach(lineItem => {
      periods.forEach(period => {
        const forecastEntry = dataEntries.find(
          entry => entry.lineItemId === lineItem.id && 
                  entry.periodId === period.id && 
                  entry.type === 'forecast'
        )
        const actualEntry = dataEntries.find(
          entry => entry.lineItemId === lineItem.id && 
                  entry.periodId === period.id && 
                  entry.type === 'actual'
        )

        if (forecastEntry && actualEntry) {
          const variance = actualEntry.value - forecastEntry.value
          const variancePercentage = forecastEntry.value !== 0 
            ? (variance / forecastEntry.value) * 100 
            : 0

          variances.push({
            lineItemId: lineItem.id,
            periodId: period.id,
            forecast: forecastEntry.value,
            actual: actualEntry.value,
            variance,
            variancePercentage,
            isSignificant: Math.abs(variancePercentage) > 10,
            explanation: Math.abs(variancePercentage) > 10 
              ? `Significant ${variance > 0 ? 'positive' : 'negative'} variance of ${Math.abs(variancePercentage).toFixed(1)}%`
              : undefined
          })
        }
      })
    })

    return variances
  }

  // Calculate basic financial ratios
  const calculateBasicRatios = (): FinancialRatio[] => {
    const ratios: FinancialRatio[] = []
    
    // Find common line items
    const revenueItem = lineItems.find(item => 
      item.name.toLowerCase().includes('revenue') || 
      item.name.toLowerCase().includes('sales')
    )
    const expenseItem = lineItems.find(item => 
      item.name.toLowerCase().includes('expense') || 
      item.name.toLowerCase().includes('cost')
    )

    if (revenueItem && expenseItem) {
      periods.forEach(period => {
        const revenueEntry = dataEntries.find(
          entry => entry.lineItemId === revenueItem.id && entry.periodId === period.id
        )
        const expenseEntry = dataEntries.find(
          entry => entry.lineItemId === expenseItem.id && entry.periodId === period.id
        )

        if (revenueEntry && expenseEntry && revenueEntry.value > 0) {
          const margin = ((revenueEntry.value - expenseEntry.value) / revenueEntry.value) * 100
          
          ratios.push({
            id: `margin_${period.id}`,
            name: `Profit Margin (${period.label})`,
            value: margin,
            formula: `(${revenueItem.displayName} - ${expenseItem.displayName}) / ${revenueItem.displayName} * 100`,
            interpretation: margin > 20 ? 'Excellent margin' : margin > 10 ? 'Good margin' : 'Low margin',
            category: 'Profitability',
            isGood: margin > 10
          })
        }
      })
    }

    return ratios
  }

  // Calculate trend analysis
  const calculateTrends = (): TrendAnalysis[] => {
    const trends: TrendAnalysis[] = []
    
    lineItems.forEach(lineItem => {
      const values: number[] = []
      const periodIds: string[] = []
      
      periods.forEach(period => {
        const entry = dataEntries.find(
          entry => entry.lineItemId === lineItem.id && entry.periodId === period.id
        )
        if (entry) {
          values.push(entry.value)
          periodIds.push(period.id)
        }
      })

      if (values.length >= 2) {
        const growthRates = values.slice(1).map((value, index) => {
          const previousValue = values[index]
          return previousValue !== 0 ? (value - previousValue) / previousValue : 0
        })

        const avgGrowthRate = growthRates.reduce((sum, rate) => sum + rate, 0) / growthRates.length
        
        let trend: 'increasing' | 'decreasing' | 'stable' | 'volatile' = 'stable'
        if (Math.abs(avgGrowthRate) > 0.1) {
          trend = avgGrowthRate > 0 ? 'increasing' : 'decreasing'
        }
        if (growthRates.some(rate => Math.abs(rate) > 0.5)) {
          trend = 'volatile'
        }

        trends.push({
          lineItem: lineItem.id,
          periods: periodIds,
          values,
          growthRates,
          trend,
          growthRate: avgGrowthRate,
          confidence: 0.8
        })
      }
    })

    return trends
  }

  // Auto-refresh analysis when data changes
  useEffect(() => {
    if (lineItems.length > 0 && dataEntries.length > 0) {
      const timeoutId = setTimeout(() => {
        runAnalysis()
      }, 1000) // Debounce
      
      return () => clearTimeout(timeoutId)
    }
  }, [lineItems.length, dataEntries.length, analysisType, selectedPeriod])

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Financial Analysis Dashboard
              </CardTitle>
              <CardDescription>
                Comprehensive analysis of your financial model with AI-powered insights
              </CardDescription>
            </div>
            <div className="flex gap-2">
              {onExportAnalysis && (
                <Button variant="outline" size="sm" onClick={onExportAnalysis}>
                  <Download className="h-4 w-4 mr-1" />
                  Export
                </Button>
              )}
              <Button size="sm" onClick={runAnalysis} disabled={isLoading}>
                {isLoading ? (
                  <RefreshCw className="h-4 w-4 mr-1 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-1" />
                )}
                {isLoading ? 'Analyzing...' : 'Refresh Analysis'}
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* Controls */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <Select value={analysisType} onValueChange={setAnalysisType}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="comprehensive">Comprehensive Analysis</SelectItem>
                <SelectItem value="variance">Variance Analysis</SelectItem>
                <SelectItem value="trend">Trend Analysis</SelectItem>
                <SelectItem value="ratio">Ratio Analysis</SelectItem>
              </SelectContent>
            </Select>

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

            {lastUpdated && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <CheckCircle className="h-4 w-4" />
                Last updated: {lastUpdated.toLocaleTimeString()}
              </div>
            )}
          </div>

          {/* Key Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-primary">{lineItems.length}</div>
              <div className="text-sm text-muted-foreground">Line Items</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{totalDataPoints}</div>
              <div className="text-sm text-muted-foreground">Data Points</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-green-600">{actualDataPoints}</div>
              <div className="text-sm text-muted-foreground">Actual Values</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-purple-600">{calculatedItems}</div>
              <div className="text-sm text-muted-foreground">Calculated</div>
            </div>
          </div>

          {/* Analysis Status */}
          {!analysisResult && !isLoading && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-blue-600" />
                <span className="font-medium text-blue-900">Ready for Analysis</span>
              </div>
              <p className="text-blue-800 text-sm mt-1">
                Click "Refresh Analysis" to generate insights from your financial data
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Analysis Results */}
      {analysisResult && (
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="variance">Variance</TabsTrigger>
            <TabsTrigger value="ratios">Ratios</TabsTrigger>
            <TabsTrigger value="trends">Trends</TabsTrigger>
            <TabsTrigger value="insights">AI Insights</TabsTrigger>
          </TabsList>

          {/* Overview */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Analysis Summary
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-3 bg-blue-50 border border-blue-200 rounded">
                      <p className="text-blue-800">{analysisResult.summary}</p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center p-3 bg-muted rounded">
                        <div className="text-xl font-bold text-green-600">
                          {analysisResult.insights?.length || 0}
                        </div>
                        <div className="text-sm text-muted-foreground">Insights</div>
                      </div>
                      <div className="text-center p-3 bg-muted rounded">
                        <div className="text-xl font-bold text-blue-600">
                          {Math.round((analysisResult.confidence || 0) * 100)}%
                        </div>
                        <div className="text-sm text-muted-foreground">Confidence</div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle>Recommendations</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {analysisResult.recommendations.slice(0, 5).map((rec, index) => (
                      <div key={index} className="flex items-start gap-2">
                        <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0" />
                        <p className="text-sm">{rec}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Warnings */}
            {analysisResult.warnings && analysisResult.warnings.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-yellow-500" />
                    Warnings & Issues
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {analysisResult.warnings.map((warning, index) => (
                      <div key={index} className="p-3 bg-yellow-50 border border-yellow-200 rounded">
                        <div className="flex items-center gap-2 mb-1">
                          <AlertTriangle className="h-4 w-4 text-yellow-500" />
                          <span className="font-medium text-yellow-800">
                            {warning.type.replace('_', ' ').toUpperCase()}
                          </span>
                          <Badge variant="outline" className="text-xs">
                            {warning.severity}
                          </Badge>
                        </div>
                        <p className="text-yellow-700 text-sm">{warning.message}</p>
                        {warning.suggestedFix && (
                          <p className="text-yellow-600 text-xs mt-1">
                            Suggestion: {warning.suggestedFix}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Variance Analysis */}
          <TabsContent value="variance">
            <VarianceAnalysisComponent 
              variances={analysisResult.variances || []}
              lineItems={lineItems}
              periods={periods}
            />
          </TabsContent>

          {/* Financial Ratios */}
          <TabsContent value="ratios">
            <FinancialRatiosComponent 
              ratios={analysisResult.ratios || []}
              periods={periods}
            />
          </TabsContent>

          {/* Trend Analysis */}
          <TabsContent value="trends">
            <TrendAnalysisComponent 
              trends={analysisResult.trends || []}
              lineItems={lineItems}
              periods={periods}
            />
          </TabsContent>

          {/* AI Insights */}
          <TabsContent value="insights">
            <AIInsightsComponent 
              insights={analysisResult.insights || []}
              anomalies={analysisResult.anomalies || []}
              confidence={analysisResult.confidence || 0}
            />
          </TabsContent>
        </Tabs>
      )}

      {/* Loading State */}
      {isLoading && (
        <Card>
          <CardContent className="p-8">
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mr-3"></div>
              <div>
                <p className="font-medium">Analyzing your financial data...</p>
                <p className="text-sm text-muted-foreground">
                  This may take a few moments for complex models
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}