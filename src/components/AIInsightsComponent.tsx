import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  Lightbulb, 
  AlertTriangle, 
  Target, 
  Zap, 
  Search, 
  Filter,
  Brain,
  TrendingUp,
  Eye,
  CheckCircle,
  Info
} from 'lucide-react'
import { AIInsight, AnomalyDetection } from '@/types/financial'

interface AIInsightsComponentProps {
  insights: AIInsight[]
  anomalies: AnomalyDetection[]
  confidence: number
}

export function AIInsightsComponent({ 
  insights, 
  anomalies, 
  confidence 
}: AIInsightsComponentProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedType, setSelectedType] = useState<string>('all')
  const [selectedPriority, setSelectedPriority] = useState<string>('all')
  const [showOnlyActionable, setShowOnlyActionable] = useState(false)

  // Filter insights
  const filteredInsights = insights.filter(insight => {
    const matchesSearch = insight.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         insight.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesType = selectedType === 'all' || insight.type === selectedType
    const matchesPriority = selectedPriority === 'all' || insight.priority === selectedPriority
    const matchesActionable = !showOnlyActionable || insight.actionable
    
    return matchesSearch && matchesType && matchesPriority && matchesActionable
  })

  // Group insights by type
  const groupedInsights = filteredInsights.reduce((groups, insight) => {
    const type = insight.type
    if (!groups[type]) {
      groups[type] = []
    }
    groups[type].push(insight)
    return groups
  }, {} as Record<string, AIInsight[]>)

  const insightCounts = {
    insight: insights.filter(i => i.type === 'insight').length,
    warning: insights.filter(i => i.type === 'warning').length,
    recommendation: insights.filter(i => i.type === 'recommendation').length,
    anomaly: insights.filter(i => i.type === 'anomaly').length
  }

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'insight':
        return <Lightbulb className="h-4 w-4 text-blue-500" />
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      case 'recommendation':
        return <Target className="h-4 w-4 text-green-500" />
      case 'anomaly':
        return <Zap className="h-4 w-4 text-red-500" />
      default:
        return <Info className="h-4 w-4 text-muted-foreground" />
    }
  }

  const getInsightColor = (type: string): string => {
    switch (type) {
      case 'insight':
        return 'border-blue-200 bg-blue-50'
      case 'warning':
        return 'border-yellow-200 bg-yellow-50'
      case 'recommendation':
        return 'border-green-200 bg-green-50'
      case 'anomaly':
        return 'border-red-200 bg-red-50'
      default:
        return 'border-gray-200 bg-gray-50'
    }
  }

  const getPriorityColor = (priority: string): string => {
    switch (priority) {
      case 'high':
        return 'text-red-600 bg-red-100'
      case 'medium':
        return 'text-yellow-600 bg-yellow-100'
      case 'low':
        return 'text-green-600 bg-green-100'
      default:
        return 'text-gray-600 bg-gray-100'
    }
  }

  const getConfidenceColor = (confidence: number): string => {
    if (confidence >= 0.8) return 'text-green-600'
    if (confidence >= 0.6) return 'text-yellow-600'
    return 'text-red-600'
  }

  const actionableInsights = insights.filter(i => i.actionable).length
  const highPriorityInsights = insights.filter(i => i.priority === 'high').length

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5" />
                AI-Powered Insights
              </CardTitle>
              <CardDescription>
                Intelligent analysis and recommendations from your financial data
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Overall Confidence:</span>
              <Badge variant="outline" className={getConfidenceColor(confidence)}>
                {Math.round(confidence * 100)}%
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search insights..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={selectedType} onValueChange={setSelectedType}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="insight">Insights</SelectItem>
                <SelectItem value="warning">Warnings</SelectItem>
                <SelectItem value="recommendation">Recommendations</SelectItem>
                <SelectItem value="anomaly">Anomalies</SelectItem>
              </SelectContent>
            </Select>

            <Select value={selectedPriority} onValueChange={setSelectedPriority}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priorities</SelectItem>
                <SelectItem value="high">High Priority</SelectItem>
                <SelectItem value="medium">Medium Priority</SelectItem>
                <SelectItem value="low">Low Priority</SelectItem>
              </SelectContent>
            </Select>

            <Button
              variant={showOnlyActionable ? "default" : "outline"}
              onClick={() => setShowOnlyActionable(!showOnlyActionable)}
            >
              <Filter className="h-4 w-4 mr-1" />
              Actionable Only
            </Button>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-primary">{insights.length}</div>
              <div className="text-sm text-muted-foreground">Total Insights</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-red-600">{highPriorityInsights}</div>
              <div className="text-sm text-muted-foreground">High Priority</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-green-600">{actionableInsights}</div>
              <div className="text-sm text-muted-foreground">Actionable</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-orange-600">{anomalies.length}</div>
              <div className="text-sm text-muted-foreground">Anomalies</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{Math.round(confidence * 100)}%</div>
              <div className="text-sm text-muted-foreground">Confidence</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Insights by Type */}
      <div className="space-y-6">
        {Object.entries(groupedInsights).length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Brain className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="text-lg font-semibold mb-2">No Insights Found</h3>
              <p className="text-muted-foreground">
                {insights.length === 0 
                  ? "No AI insights have been generated yet"
                  : "No insights match your current filters"
                }
              </p>
            </CardContent>
          </Card>
        ) : (
          Object.entries(groupedInsights).map(([type, typeInsights]) => (
            <Card key={type}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {getInsightIcon(type)}
                    <CardTitle className="text-lg capitalize">{type}s</CardTitle>
                    <Badge variant="outline">{typeInsights.length}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {typeInsights.map((insight, index) => (
                    <Card key={index} className={`transition-all hover:shadow-md ${getInsightColor(insight.type)}`}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              {getInsightIcon(insight.type)}
                              <div>
                                <h4 className="font-semibold">{insight.title}</h4>
                                <div className="flex items-center gap-2 mt-1">
                                  <Badge 
                                    variant="outline" 
                                    className={`text-xs ${getPriorityColor(insight.priority)}`}
                                  >
                                    {insight.priority.toUpperCase()} PRIORITY
                                  </Badge>
                                  {insight.actionable && (
                                    <Badge variant="secondary" className="text-xs">
                                      <CheckCircle className="h-3 w-3 mr-1" />
                                      ACTIONABLE
                                    </Badge>
                                  )}
                                  <Badge variant="outline" className="text-xs">
                                    {Math.round(insight.confidence * 100)}% confidence
                                  </Badge>
                                </div>
                              </div>
                            </div>

                            <p className="text-sm mb-3 leading-relaxed">
                              {insight.description}
                            </p>

                            {/* Related Items */}
                            {insight.relatedItems.length > 0 && (
                              <div className="mb-3">
                                <span className="text-xs text-muted-foreground">Related items:</span>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {insight.relatedItems.slice(0, 5).map((item, idx) => (
                                    <Badge key={idx} variant="outline" className="text-xs">
                                      {item}
                                    </Badge>
                                  ))}
                                  {insight.relatedItems.length > 5 && (
                                    <Badge variant="outline" className="text-xs">
                                      +{insight.relatedItems.length - 5} more
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            )}

                            {/* Impact Assessment */}
                            <div className="flex items-center gap-4 text-sm">
                              <div className="flex items-center gap-1">
                                <span className="text-muted-foreground">Impact:</span>
                                <Badge 
                                  variant="outline" 
                                  className={`text-xs ${
                                    insight.impact === 'high' ? 'border-red-500 text-red-700' :
                                    insight.impact === 'medium' ? 'border-yellow-500 text-yellow-700' :
                                    'border-green-500 text-green-700'
                                  }`}
                                >
                                  {insight.impact.toUpperCase()}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="text-muted-foreground">Confidence:</span>
                                <div className="flex items-center gap-1">
                                  <div className="w-16 bg-gray-200 rounded-full h-1.5">
                                    <div 
                                      className={`h-1.5 rounded-full transition-all ${
                                        insight.confidence >= 0.8 ? 'bg-green-500' :
                                        insight.confidence >= 0.6 ? 'bg-yellow-500' : 'bg-red-500'
                                      }`}
                                      style={{ width: `${insight.confidence * 100}%` }}
                                    />
                                  </div>
                                  <span className="text-xs font-mono">
                                    {Math.round(insight.confidence * 100)}%
                                  </span>
                                </div>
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
                  ))}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Anomalies Section */}
      {anomalies.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-red-500" />
              Detected Anomalies
            </CardTitle>
            <CardDescription>
              Unusual patterns and outliers in your financial data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {anomalies.map((anomaly, index) => (
                <Card key={index} className="border-red-200 bg-red-50/30">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <Zap className="h-4 w-4 text-red-500" />
                          <div>
                            <h4 className="font-semibold">{anomaly.lineItem}</h4>
                            <p className="text-sm text-muted-foreground">{anomaly.period}</p>
                          </div>
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${
                              anomaly.severity === 'high' ? 'border-red-500 text-red-700' :
                              anomaly.severity === 'medium' ? 'border-yellow-500 text-yellow-700' :
                              'border-blue-500 text-blue-700'
                            }`}
                          >
                            {anomaly.severity.toUpperCase()} SEVERITY
                          </Badge>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                          <div>
                            <span className="text-sm text-muted-foreground">Expected:</span>
                            <div className="font-mono font-medium">
                              ${anomaly.expectedValue.toLocaleString()}
                            </div>
                          </div>
                          <div>
                            <span className="text-sm text-muted-foreground">Actual:</span>
                            <div className="font-mono font-medium">
                              ${anomaly.actualValue.toLocaleString()}
                            </div>
                          </div>
                          <div>
                            <span className="text-sm text-muted-foreground">Deviation:</span>
                            <div className="font-mono font-bold text-red-600">
                              {(anomaly.deviation * 100).toFixed(1)}%
                            </div>
                          </div>
                        </div>

                        <p className="text-sm text-red-800 bg-red-100 p-2 rounded">
                          {anomaly.explanation}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* AI Analysis Summary */}
      <Card>
        <CardHeader>
          <CardTitle>AI Analysis Summary</CardTitle>
          <CardDescription>
            Overall assessment of your financial model's health and performance
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold mb-3">Key Strengths</h4>
              <div className="space-y-2">
                {insights
                  .filter(i => i.type === 'insight' && i.impact === 'high')
                  .slice(0, 3)
                  .map((insight, index) => (
                    <div key={index} className="flex items-start gap-2 p-2 bg-green-50 rounded">
                      <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{insight.title}</span>
                    </div>
                  ))}
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-3">Areas for Improvement</h4>
              <div className="space-y-2">
                {insights
                  .filter(i => (i.type === 'warning' || i.type === 'recommendation') && i.priority === 'high')
                  .slice(0, 3)
                  .map((insight, index) => (
                    <div key={index} className="flex items-start gap-2 p-2 bg-yellow-50 rounded">
                      <AlertTriangle className="h-4 w-4 text-yellow-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm">{insight.title}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Brain className="h-5 w-5 text-blue-600" />
              <span className="font-semibold text-blue-900">AI Confidence Assessment</span>
            </div>
            <p className="text-blue-800 text-sm">
              The AI analysis has {Math.round(confidence * 100)}% confidence in these insights based on data quality, 
              pattern recognition, and historical benchmarks. 
              {confidence >= 0.8 ? ' High confidence indicates reliable insights.' :
               confidence >= 0.6 ? ' Medium confidence suggests insights should be validated.' :
               ' Low confidence indicates limited data or unclear patterns.'}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}