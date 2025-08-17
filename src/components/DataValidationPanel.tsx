// Data validation and quality checks panel component

import React, { useState, useEffect, useMemo } from 'react'
import { useSelector } from 'react-redux'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Info, 
  TrendingUp,
  Target,
  Shield,
  BarChart3
} from 'lucide-react'
import { dataValidationService, DataQualityReport, DataQualityIssue } from '@/lib/dataValidation'
import { FinancialModel } from '@/types/financial'
import { RootState } from '@/store/store'

interface DataValidationPanelProps {
  model: FinancialModel
  onFixIssue?: (issueId: string, fix: any) => void
  onRefresh?: () => void
}

export const DataValidationPanel: React.FC<DataValidationPanelProps> = ({
  model,
  onFixIssue,
  onRefresh
}) => {
  const [qualityReport, setQualityReport] = useState<DataQualityReport | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [selectedIssueType, setSelectedIssueType] = useState<string>('all')

  // Generate quality report when model changes
  useEffect(() => {
    if (model) {
      setIsLoading(true)
      try {
        const report = dataValidationService.generateDataQualityReport(model)
        setQualityReport(report)
      } catch (error) {
        console.error('Error generating data quality report:', error)
      } finally {
        setIsLoading(false)
      }
    }
  }, [model])

  // Filter issues based on selected type
  const filteredIssues = useMemo(() => {
    if (!qualityReport) return []
    
    if (selectedIssueType === 'all') {
      return qualityReport.issues
    }
    
    return qualityReport.issues.filter(issue => issue.type === selectedIssueType)
  }, [qualityReport, selectedIssueType])

  // Group issues by severity
  const issuesBySeverity = useMemo(() => {
    if (!qualityReport) return { critical: [], high: [], medium: [], low: [] }
    
    return qualityReport.issues.reduce((acc, issue) => {
      acc[issue.severity].push(issue)
      return acc
    }, { critical: [] as DataQualityIssue[], high: [] as DataQualityIssue[], medium: [] as DataQualityIssue[], low: [] as DataQualityIssue[] })
  }, [qualityReport])

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600'
    if (score >= 70) return 'text-yellow-600'
    if (score >= 50) return 'text-orange-600'
    return 'text-red-600'
  }

  const getScoreIcon = (score: number) => {
    if (score >= 90) return <CheckCircle className="h-5 w-5 text-green-600" />
    if (score >= 70) return <AlertTriangle className="h-5 w-5 text-yellow-600" />
    return <XCircle className="h-5 w-5 text-red-600" />
  }

  const getSeverityIcon = (severity: DataQualityIssue['severity']) => {
    switch (severity) {
      case 'critical':
        return <XCircle className="h-4 w-4 text-red-600" />
      case 'high':
        return <AlertTriangle className="h-4 w-4 text-orange-600" />
      case 'medium':
        return <AlertTriangle className="h-4 w-4 text-yellow-600" />
      case 'low':
        return <Info className="h-4 w-4 text-blue-600" />
    }
  }

  const getSeverityBadgeVariant = (severity: DataQualityIssue['severity']) => {
    switch (severity) {
      case 'critical':
        return 'destructive'
      case 'high':
        return 'destructive'
      case 'medium':
        return 'secondary'
      case 'low':
        return 'outline'
      default:
        return 'outline'
    }
  }

  const handleFixIssue = (issue: DataQualityIssue) => {
    if (onFixIssue && issue.suggestedFix) {
      onFixIssue(issue.id, issue.suggestedFix)
    }
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Data Quality Analysis</CardTitle>
          <CardDescription>Analyzing data quality...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!qualityReport) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Data Quality Analysis</CardTitle>
          <CardDescription>No data quality report available</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={onRefresh} variant="outline">
            Generate Report
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Overall Quality Score */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {getScoreIcon(qualityReport.overallScore)}
            Data Quality Score
          </CardTitle>
          <CardDescription>
            Overall assessment of your financial model's data quality
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold">
                <span className={getScoreColor(qualityReport.overallScore)}>
                  {qualityReport.overallScore.toFixed(1)}%
                </span>
              </span>
              <Button onClick={onRefresh} variant="outline" size="sm">
                Refresh
              </Button>
            </div>
            <Progress value={qualityReport.overallScore} className="w-full" />
          </div>
        </CardContent>
      </Card>

      {/* Quality Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-blue-600" />
              <div>
                <p className="text-sm font-medium">Completeness</p>
                <p className={`text-lg font-bold ${getScoreColor(qualityReport.completeness)}`}>
                  {qualityReport.completeness.toFixed(1)}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-green-600" />
              <div>
                <p className="text-sm font-medium">Accuracy</p>
                <p className={`text-lg font-bold ${getScoreColor(qualityReport.accuracy)}`}>
                  {qualityReport.accuracy.toFixed(1)}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-purple-600" />
              <div>
                <p className="text-sm font-medium">Consistency</p>
                <p className={`text-lg font-bold ${getScoreColor(qualityReport.consistency)}`}>
                  {qualityReport.consistency.toFixed(1)}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-orange-600" />
              <div>
                <p className="text-sm font-medium">Validity</p>
                <p className={`text-lg font-bold ${getScoreColor(qualityReport.validity)}`}>
                  {qualityReport.validity.toFixed(1)}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Issues Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Issues Summary</CardTitle>
          <CardDescription>
            {qualityReport.issues.length} total issues found
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex items-center gap-2">
              <XCircle className="h-4 w-4 text-red-600" />
              <span className="text-sm">Critical: {issuesBySeverity.critical.length}</span>
            </div>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-orange-600" />
              <span className="text-sm">High: {issuesBySeverity.high.length}</span>
            </div>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <span className="text-sm">Medium: {issuesBySeverity.medium.length}</span>
            </div>
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-blue-600" />
              <span className="text-sm">Low: {issuesBySeverity.low.length}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recommendations */}
      {qualityReport.recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recommendations</CardTitle>
            <CardDescription>
              Suggested actions to improve data quality
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {qualityReport.recommendations.map((recommendation, index) => (
                <Alert key={index}>
                  <Info className="h-4 w-4" />
                  <AlertDescription>{recommendation}</AlertDescription>
                </Alert>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Detailed Issues */}
      <Card>
        <CardHeader>
          <CardTitle>Detailed Issues</CardTitle>
          <CardDescription>
            Review and fix specific data quality issues
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={selectedIssueType} onValueChange={setSelectedIssueType}>
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="missing">Missing</TabsTrigger>
              <TabsTrigger value="outlier">Outliers</TabsTrigger>
              <TabsTrigger value="inconsistent">Inconsistent</TabsTrigger>
              <TabsTrigger value="invalid">Invalid</TabsTrigger>
            </TabsList>

            <TabsContent value={selectedIssueType} className="mt-4">
              <div className="space-y-3">
                {filteredIssues.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <CheckCircle className="h-12 w-12 mx-auto mb-2 text-green-600" />
                    <p>No {selectedIssueType === 'all' ? '' : selectedIssueType} issues found</p>
                  </div>
                ) : (
                  filteredIssues.map((issue) => (
                    <Card key={issue.id} className="border-l-4 border-l-orange-500">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-3 flex-1">
                            {getSeverityIcon(issue.severity)}
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <Badge variant={getSeverityBadgeVariant(issue.severity)}>
                                  {issue.severity}
                                </Badge>
                                <Badge variant="outline">
                                  {issue.type}
                                </Badge>
                              </div>
                              <p className="text-sm font-medium mb-1">
                                {issue.description}
                              </p>
                              <p className="text-xs text-gray-500">
                                Line Item: {model.lineItems.find(li => li.id === issue.lineItemId)?.name || 'Unknown'}
                                {issue.periodId && (
                                  <> • Period: {model.config.periods.find(p => p.id === issue.periodId)?.label || 'Unknown'}</>
                                )}
                              </p>
                              {issue.suggestedFix && (
                                <p className="text-xs text-blue-600 mt-1">
                                  Suggested fix: {issue.suggestedFix}
                                </p>
                              )}
                            </div>
                          </div>
                          {issue.suggestedFix && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleFixIssue(issue)}
                            >
                              Fix
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}

export default DataValidationPanel