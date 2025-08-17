import React, { useState, useEffect } from 'react'
import { 
  BarChart3, 
  TrendingUp, 
  Clock, 
  Users, 
  FileText,
  Calculator,
  Target,
  Zap,
  X,
  Download,
  Share2
} from 'lucide-react'
import { Button } from './ui/button'
import { Card } from './ui/card'

interface DocumentAnalyticsProps {
  document: any
  onClose: () => void
}

interface AnalyticsData {
  usage: {
    totalViews: number
    totalEdits: number
    totalShares: number
    averageSessionTime: number
    lastAccessed: Date
  }
  performance: {
    generationTime: number
    validationScore: number
    completionRate: number
    errorRate: number
  }
  structure: {
    totalCategories: number
    totalLineItems: number
    calculatedFields: number
    customizations: number
  }
  collaboration: {
    totalCollaborators: number
    commentsCount: number
    versionsCount: number
    lastModifiedBy: string
  }
}

/**
 * Document Analytics Panel
 * Displays comprehensive analytics and usage statistics for generated documents
 */
export function DocumentAnalytics({ document, onClose }: DocumentAnalyticsProps) {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [selectedMetric, setSelectedMetric] = useState<string>('usage')

  useEffect(() => {
    // Simulate loading analytics data
    const loadAnalytics = async () => {
      setIsLoading(true)
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      const mockAnalytics: AnalyticsData = {
        usage: {
          totalViews: Math.floor(Math.random() * 100) + 20,
          totalEdits: Math.floor(Math.random() * 50) + 5,
          totalShares: Math.floor(Math.random() * 10) + 1,
          averageSessionTime: Math.floor(Math.random() * 30) + 10, // minutes
          lastAccessed: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000)
        },
        performance: {
          generationTime: document.processingTime || Math.random() * 5000 + 1000,
          validationScore: document.confidence || Math.random() * 0.3 + 0.7,
          completionRate: Math.random() * 0.2 + 0.8,
          errorRate: Math.random() * 0.1
        },
        structure: {
          totalCategories: document.structure?.categories?.length || Math.floor(Math.random() * 8) + 3,
          totalLineItems: document.metadata?.lineItemCount || Math.floor(Math.random() * 30) + 10,
          calculatedFields: document.metadata?.formulaCount || Math.floor(Math.random() * 15) + 5,
          customizations: document.metadata?.customizations?.length || Math.floor(Math.random() * 5)
        },
        collaboration: {
          totalCollaborators: Math.floor(Math.random() * 5) + 1,
          commentsCount: Math.floor(Math.random() * 20),
          versionsCount: Math.floor(Math.random() * 10) + 1,
          lastModifiedBy: 'Current User'
        }
      }
      
      setAnalytics(mockAnalytics)
      setIsLoading(false)
    }

    loadAnalytics()
  }, [document])

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${Math.round(ms)}ms`
    if (ms < 60000) return `${Math.round(ms / 1000)}s`
    return `${Math.round(ms / 60000)}m`
  }

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(date))
  }

  const getScoreColor = (score: number) => {
    if (score >= 0.8) return 'text-green-600'
    if (score >= 0.6) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getScoreBg = (score: number) => {
    if (score >= 0.8) return 'bg-green-100'
    if (score >= 0.6) return 'bg-yellow-100'
    return 'bg-red-100'
  }

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <Card className="w-full max-w-4xl mx-4 p-8">
          <div className="flex items-center justify-center space-x-3">
            <BarChart3 className="w-6 h-6 text-blue-600 animate-pulse" />
            <span className="text-lg font-medium text-gray-900">Loading Analytics...</span>
          </div>
        </Card>
      </div>
    )
  }

  if (!analytics) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-6xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center space-x-3">
            <BarChart3 className="w-6 h-6 text-blue-600" />
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Document Analytics</h2>
              <p className="text-gray-600">{document.title}</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <Button variant="outline" size="sm">
              <Download className="w-4 h-4 mr-2" />
              Export Report
            </Button>
            <Button variant="outline" size="sm">
              <Share2 className="w-4 h-4 mr-2" />
              Share Analytics
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="flex h-[calc(90vh-120px)]">
          {/* Sidebar */}
          <div className="w-64 border-r bg-gray-50 p-4">
            <nav className="space-y-2">
              {[
                { id: 'usage', label: 'Usage Statistics', icon: TrendingUp },
                { id: 'performance', label: 'Performance', icon: Zap },
                { id: 'structure', label: 'Structure Analysis', icon: FileText },
                { id: 'collaboration', label: 'Collaboration', icon: Users }
              ].map(item => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    onClick={() => setSelectedMetric(item.id)}
                    className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-colors ${
                      selectedMetric === item.id
                        ? 'bg-blue-100 text-blue-700'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-sm font-medium">{item.label}</span>
                  </button>
                )
              })}
            </nav>
          </div>

          {/* Main Content */}
          <div className="flex-1 p-6 overflow-y-auto">
            {selectedMetric === 'usage' && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900">Usage Statistics</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card className="p-4">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <FileText className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Total Views</p>
                        <p className="text-2xl font-semibold text-gray-900">{analytics.usage.totalViews}</p>
                      </div>
                    </div>
                  </Card>

                  <Card className="p-4">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-green-100 rounded-lg">
                        <Calculator className="w-5 h-5 text-green-600" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Total Edits</p>
                        <p className="text-2xl font-semibold text-gray-900">{analytics.usage.totalEdits}</p>
                      </div>
                    </div>
                  </Card>

                  <Card className="p-4">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-purple-100 rounded-lg">
                        <Share2 className="w-5 h-5 text-purple-600" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Total Shares</p>
                        <p className="text-2xl font-semibold text-gray-900">{analytics.usage.totalShares}</p>
                      </div>
                    </div>
                  </Card>

                  <Card className="p-4">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-orange-100 rounded-lg">
                        <Clock className="w-5 h-5 text-orange-600" />
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Avg. Session</p>
                        <p className="text-2xl font-semibold text-gray-900">{analytics.usage.averageSessionTime}m</p>
                      </div>
                    </div>
                  </Card>
                </div>

                <Card className="p-6">
                  <h4 className="font-semibold text-gray-900 mb-4">Recent Activity</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="text-sm text-gray-700">Last accessed</span>
                      <span className="text-sm font-medium text-gray-900">
                        {formatDate(analytics.usage.lastAccessed)}
                      </span>
                    </div>
                  </div>
                </Card>
              </div>
            )}

            {selectedMetric === 'performance' && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900">Performance Metrics</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card className="p-6">
                    <h4 className="font-semibold text-gray-900 mb-4">Generation Performance</h4>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Generation Time</span>
                        <span className="text-sm font-medium text-gray-900">
                          {formatDuration(analytics.performance.generationTime)}
                        </span>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Validation Score</span>
                        <div className="flex items-center space-x-2">
                          <div className={`w-3 h-3 rounded-full ${getScoreBg(analytics.performance.validationScore)}`}></div>
                          <span className={`text-sm font-medium ${getScoreColor(analytics.performance.validationScore)}`}>
                            {Math.round(analytics.performance.validationScore * 100)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </Card>

                  <Card className="p-6">
                    <h4 className="font-semibold text-gray-900 mb-4">Quality Metrics</h4>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Completion Rate</span>
                        <span className={`text-sm font-medium ${getScoreColor(analytics.performance.completionRate)}`}>
                          {Math.round(analytics.performance.completionRate * 100)}%
                        </span>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Error Rate</span>
                        <span className={`text-sm font-medium ${analytics.performance.errorRate < 0.05 ? 'text-green-600' : 'text-red-600'}`}>
                          {Math.round(analytics.performance.errorRate * 100)}%
                        </span>
                      </div>
                    </div>
                  </Card>
                </div>
              </div>
            )}

            {selectedMetric === 'structure' && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900">Structure Analysis</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card className="p-4 text-center">
                    <div className="p-3 bg-blue-100 rounded-full w-fit mx-auto mb-3">
                      <FileText className="w-6 h-6 text-blue-600" />
                    </div>
                    <p className="text-2xl font-semibold text-gray-900">{analytics.structure.totalCategories}</p>
                    <p className="text-sm text-gray-600">Categories</p>
                  </Card>

                  <Card className="p-4 text-center">
                    <div className="p-3 bg-green-100 rounded-full w-fit mx-auto mb-3">
                      <Target className="w-6 h-6 text-green-600" />
                    </div>
                    <p className="text-2xl font-semibold text-gray-900">{analytics.structure.totalLineItems}</p>
                    <p className="text-sm text-gray-600">Line Items</p>
                  </Card>

                  <Card className="p-4 text-center">
                    <div className="p-3 bg-purple-100 rounded-full w-fit mx-auto mb-3">
                      <Calculator className="w-6 h-6 text-purple-600" />
                    </div>
                    <p className="text-2xl font-semibold text-gray-900">{analytics.structure.calculatedFields}</p>
                    <p className="text-sm text-gray-600">Calculated Fields</p>
                  </Card>

                  <Card className="p-4 text-center">
                    <div className="p-3 bg-orange-100 rounded-full w-fit mx-auto mb-3">
                      <Zap className="w-6 h-6 text-orange-600" />
                    </div>
                    <p className="text-2xl font-semibold text-gray-900">{analytics.structure.customizations}</p>
                    <p className="text-sm text-gray-600">Customizations</p>
                  </Card>
                </div>

                <Card className="p-6">
                  <h4 className="font-semibold text-gray-900 mb-4">Structure Breakdown</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Calculated vs Input Fields</span>
                      <span className="text-sm font-medium text-gray-900">
                        {Math.round((analytics.structure.calculatedFields / analytics.structure.totalLineItems) * 100)}% calculated
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">Customization Rate</span>
                      <span className="text-sm font-medium text-gray-900">
                        {Math.round((analytics.structure.customizations / analytics.structure.totalLineItems) * 100)}% customized
                      </span>
                    </div>
                  </div>
                </Card>
              </div>
            )}

            {selectedMetric === 'collaboration' && (
              <div className="space-y-6">
                <h3 className="text-lg font-semibold text-gray-900">Collaboration Metrics</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card className="p-4 text-center">
                    <div className="p-3 bg-blue-100 rounded-full w-fit mx-auto mb-3">
                      <Users className="w-6 h-6 text-blue-600" />
                    </div>
                    <p className="text-2xl font-semibold text-gray-900">{analytics.collaboration.totalCollaborators}</p>
                    <p className="text-sm text-gray-600">Collaborators</p>
                  </Card>

                  <Card className="p-4 text-center">
                    <div className="p-3 bg-green-100 rounded-full w-fit mx-auto mb-3">
                      <FileText className="w-6 h-6 text-green-600" />
                    </div>
                    <p className="text-2xl font-semibold text-gray-900">{analytics.collaboration.versionsCount}</p>
                    <p className="text-sm text-gray-600">Versions</p>
                  </Card>

                  <Card className="p-4 text-center">
                    <div className="p-3 bg-purple-100 rounded-full w-fit mx-auto mb-3">
                      <TrendingUp className="w-6 h-6 text-purple-600" />
                    </div>
                    <p className="text-2xl font-semibold text-gray-900">{analytics.collaboration.commentsCount}</p>
                    <p className="text-sm text-gray-600">Comments</p>
                  </Card>

                  <Card className="p-4 text-center">
                    <div className="p-3 bg-orange-100 rounded-full w-fit mx-auto mb-3">
                      <Clock className="w-6 h-6 text-orange-600" />
                    </div>
                    <p className="text-sm font-medium text-gray-900 mb-1">Last Modified</p>
                    <p className="text-xs text-gray-600">{analytics.collaboration.lastModifiedBy}</p>
                  </Card>
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  )
}