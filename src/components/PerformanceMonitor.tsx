import { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { 
  Activity, 
  Zap, 
  Clock, 
  Database, 
  Cpu, 
  MemoryStick,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  RefreshCw
} from 'lucide-react'
import { calculationCache } from '@/lib/calculationCache'
import { backgroundProcessor } from '@/lib/backgroundProcessor'

interface PerformanceMetrics {
  renderTime: number
  calculationTime: number
  cacheHitRate: number
  memoryUsage: number
  totalOperations: number
  averageOperationTime: number
  lastUpdated: Date
}

interface SystemHealth {
  status: 'excellent' | 'good' | 'warning' | 'critical'
  score: number
  issues: string[]
  recommendations: string[]
}

export function PerformanceMonitor() {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    renderTime: 0,
    calculationTime: 0,
    cacheHitRate: 0,
    memoryUsage: 0,
    totalOperations: 0,
    averageOperationTime: 0,
    lastUpdated: new Date()
  })
  
  const [systemHealth, setSystemHealth] = useState<SystemHealth>({
    status: 'good',
    score: 85,
    issues: [],
    recommendations: []
  })
  
  const [isMonitoring, setIsMonitoring] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const intervalRef = useRef<NodeJS.Timeout>()

  // Update metrics
  const updateMetrics = () => {
    const cacheStats = calculationCache.getStats()
    const processorStats = backgroundProcessor.getStats()
    
    const newMetrics: PerformanceMetrics = {
      renderTime: performance.now() % 100, // Simulated render time
      calculationTime: processorStats.averageProcessingTime,
      cacheHitRate: cacheStats.hitRate,
      memoryUsage: cacheStats.memoryUsage,
      totalOperations: cacheStats.totalHits + cacheStats.totalMisses,
      averageOperationTime: processorStats.averageProcessingTime,
      lastUpdated: new Date()
    }
    
    setMetrics(newMetrics)
    
    // Calculate system health
    const health = calculateSystemHealth(newMetrics, cacheStats, processorStats)
    setSystemHealth(health)
  }

  // Calculate system health score
  const calculateSystemHealth = (
    metrics: PerformanceMetrics,
    cacheStats: any,
    processorStats: any
  ): SystemHealth => {
    let score = 100
    const issues: string[] = []
    const recommendations: string[] = []

    // Check cache performance
    if (metrics.cacheHitRate < 0.5) {
      score -= 20
      issues.push('Low cache hit rate')
      recommendations.push('Consider increasing cache size or optimizing formulas')
    }

    // Check memory usage
    if (metrics.memoryUsage > 50 * 1024 * 1024) { // 50MB
      score -= 15
      issues.push('High memory usage')
      recommendations.push('Clear cache or reduce model complexity')
    }

    // Check calculation performance
    if (metrics.averageOperationTime > 1000) { // 1 second
      score -= 25
      issues.push('Slow calculations')
      recommendations.push('Enable performance mode or simplify formulas')
    }

    // Check processor queue
    if (processorStats.queueLength > 10) {
      score -= 10
      issues.push('High processing queue')
      recommendations.push('Reduce concurrent operations')
    }

    let status: SystemHealth['status'] = 'excellent'
    if (score < 60) status = 'critical'
    else if (score < 75) status = 'warning'
    else if (score < 90) status = 'good'

    return { status, score, issues, recommendations }
  }

  // Start/stop monitoring
  useEffect(() => {
    if (autoRefresh) {
      intervalRef.current = setInterval(updateMetrics, 2000) // Update every 2 seconds
      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current)
        }
      }
    }
  }, [autoRefresh])

  // Initial load
  useEffect(() => {
    updateMetrics()
  }, [])

  const getStatusColor = (status: SystemHealth['status']) => {
    switch (status) {
      case 'excellent': return 'text-green-600'
      case 'good': return 'text-blue-600'
      case 'warning': return 'text-yellow-600'
      case 'critical': return 'text-red-600'
      default: return 'text-gray-600'
    }
  }

  const getStatusIcon = (status: SystemHealth['status']) => {
    switch (status) {
      case 'excellent': return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'good': return <CheckCircle className="h-4 w-4 text-blue-600" />
      case 'warning': return <AlertTriangle className="h-4 w-4 text-yellow-600" />
      case 'critical': return <AlertTriangle className="h-4 w-4 text-red-600" />
      default: return <Activity className="h-4 w-4" />
    }
  }

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const formatTime = (ms: number) => {
    if (ms < 1000) return `${Math.round(ms)}ms`
    return `${(ms / 1000).toFixed(2)}s`
  }

  return (
    <div className="space-y-6">
      {/* System Health Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              <CardTitle>Performance Monitor</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAutoRefresh(!autoRefresh)}
              >
                {autoRefresh ? (
                  <RefreshCw className="h-4 w-4 mr-1 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-1" />
                )}
                {autoRefresh ? 'Auto' : 'Manual'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={updateMetrics}
              >
                Refresh
              </Button>
            </div>
          </div>
          <CardDescription>
            Real-time performance metrics and system health
          </CardDescription>
        </CardHeader>

        <CardContent>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              {getStatusIcon(systemHealth.status)}
              <span className={`font-medium ${getStatusColor(systemHealth.status)}`}>
                System Health: {systemHealth.status.charAt(0).toUpperCase() + systemHealth.status.slice(1)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Score:</span>
              <Badge variant={systemHealth.score >= 90 ? 'default' : systemHealth.score >= 75 ? 'secondary' : 'destructive'}>
                {systemHealth.score}/100
              </Badge>
            </div>
          </div>

          <Progress value={systemHealth.score} className="mb-4" />

          {systemHealth.issues.length > 0 && (
            <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <h4 className="font-medium text-yellow-800 mb-2">Issues Detected:</h4>
              <ul className="text-sm text-yellow-700 space-y-1">
                {systemHealth.issues.map((issue, index) => (
                  <li key={index}>• {issue}</li>
                ))}
              </ul>
            </div>
          )}

          {systemHealth.recommendations.length > 0 && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <h4 className="font-medium text-blue-800 mb-2">Recommendations:</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                {systemHealth.recommendations.map((rec, index) => (
                  <li key={index}>• {rec}</li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detailed Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Render Performance */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Render Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Render Time</span>
                <span className="font-mono text-sm">{formatTime(metrics.renderTime)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Last Updated</span>
                <span className="font-mono text-xs">
                  {metrics.lastUpdated.toLocaleTimeString()}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Calculation Performance */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Cpu className="h-4 w-4" />
              Calculation Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Avg Time</span>
                <span className="font-mono text-sm">{formatTime(metrics.averageOperationTime)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Total Ops</span>
                <span className="font-mono text-sm">{metrics.totalOperations.toLocaleString()}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Cache Performance */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Database className="h-4 w-4" />
              Cache Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Hit Rate</span>
                <span className="font-mono text-sm">
                  {(metrics.cacheHitRate * 100).toFixed(1)}%
                </span>
              </div>
              <Progress value={metrics.cacheHitRate * 100} className="h-2" />
            </div>
          </CardContent>
        </Card>

        {/* Memory Usage */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <MemoryStick className="h-4 w-4" />
              Memory Usage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Cache Memory</span>
                <span className="font-mono text-sm">{formatBytes(metrics.memoryUsage)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Status</span>
                <Badge variant={metrics.memoryUsage > 50 * 1024 * 1024 ? 'destructive' : 'default'}>
                  {metrics.memoryUsage > 50 * 1024 * 1024 ? 'High' : 'Normal'}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Background Processing */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Background Processing
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Queue Length</span>
                <span className="font-mono text-sm">
                  {backgroundProcessor.getStats().queueLength}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Completed</span>
                <span className="font-mono text-sm">
                  {backgroundProcessor.getStats().completedTasks}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Performance Tips */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                onClick={() => calculationCache.clear()}
              >
                Clear Cache
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                onClick={() => calculationCache.cleanup()}
              >
                Cleanup Cache
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                onClick={() => {
                  // Force garbage collection if available
                  if (global.gc) {
                    global.gc()
                  }
                }}
              >
                Force GC
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}