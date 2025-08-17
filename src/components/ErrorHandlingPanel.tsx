import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { 
  AlertTriangle, 
  AlertCircle, 
  Info, 
  CheckCircle, 
  RefreshCw, 
  Download, 
  Trash2,
  Eye,
  EyeOff,
  Filter,
  Search,
  Clock,
  TrendingUp,
  Shield,
  Wrench
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { errorHandler, ErrorType, ErrorSeverity, FinancialError } from '@/lib/errorHandling'
import { errorRecovery, RecoveryResult } from '@/lib/errorRecovery'
import { logger, LogLevel } from '@/lib/logger'
import { useToast } from '@/hooks/use-toast'

interface ErrorHandlingPanelProps {
  modelId?: string
  onErrorResolved?: (errorId: string) => void
  onRecoveryApplied?: (result: RecoveryResult) => void
}

export function ErrorHandlingPanel({ 
  modelId, 
  onErrorResolved, 
  onRecoveryApplied 
}: ErrorHandlingPanelProps) {
  const { toast } = useToast()
  const [errors, setErrors] = useState<FinancialError[]>([])
  const [filteredErrors, setFilteredErrors] = useState<FinancialError[]>([])
  const [selectedError, setSelectedError] = useState<FinancialError | null>(null)
  const [isRecovering, setIsRecovering] = useState<string | null>(null)
  const [showResolved, setShowResolved] = useState(false)
  const [filterSeverity, setFilterSeverity] = useState<ErrorSeverity | 'all'>('all')
  const [filterType, setFilterType] = useState<ErrorType | 'all'>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [autoRefresh, setAutoRefresh] = useState(true)

  // Load errors on component mount and when modelId changes
  useEffect(() => {
    loadErrors()
  }, [modelId])

  // Auto-refresh errors
  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(loadErrors, 5000) // Refresh every 5 seconds
    return () => clearInterval(interval)
  }, [autoRefresh, modelId])

  // Filter errors when filters change
  useEffect(() => {
    applyFilters()
  }, [errors, filterSeverity, filterType, searchTerm, showResolved])

  const loadErrors = () => {
    const filters: any = {}
    
    if (modelId) {
      // In a real implementation, you'd filter by model ID
      // For now, we'll get all errors and filter client-side
    }

    const allErrors = errorHandler.getErrors(filters)
    setErrors(allErrors)
  }

  const applyFilters = () => {
    let filtered = [...errors]

    // Filter by severity
    if (filterSeverity !== 'all') {
      filtered = filtered.filter(error => error.severity === filterSeverity)
    }

    // Filter by type
    if (filterType !== 'all') {
      filtered = filtered.filter(error => error.type === filterType)
    }

    // Filter by search term
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      filtered = filtered.filter(error => 
        error.message.toLowerCase().includes(searchLower) ||
        error.userFriendlyMessage.toLowerCase().includes(searchLower) ||
        error.type.toLowerCase().includes(searchLower)
      )
    }

    // Filter by model ID if provided
    if (modelId) {
      filtered = filtered.filter(error => 
        error.context.modelId === modelId ||
        error.lineItemId || // Show line item errors
        error.periodId     // Show period errors
      )
    }

    setFilteredErrors(filtered)
  }

  const handleAutoRecover = async (error: FinancialError) => {
    setIsRecovering(error.id)
    
    try {
      const result = await errorRecovery.autoRecover(error, {
        modelId,
        ...error.context
      })

      if (result.success) {
        toast({
          title: "Auto-Recovery Successful",
          description: `Applied ${result.appliedFixes.length} fixes`,
        })
        
        onRecoveryApplied?.(result)
        onErrorResolved?.(error.id)
        loadErrors() // Refresh error list
      } else {
        toast({
          title: "Auto-Recovery Failed",
          description: result.warnings.join(', ') || "Could not automatically recover from this error",
          variant: "destructive"
        })
      }
    } catch (error) {
      toast({
        title: "Recovery Error",
        description: "An error occurred during recovery",
        variant: "destructive"
      })
    } finally {
      setIsRecovering(null)
    }
  }

  const handleApplySuggestion = async (error: FinancialError, suggestionIndex: number) => {
    const suggestion = error.suggestions[suggestionIndex]
    if (!suggestion) return

    setIsRecovering(error.id)

    try {
      const result = await errorRecovery.applySuggestion(suggestion, error, {
        modelId,
        ...error.context
      })

      if (result.success) {
        toast({
          title: "Recovery Applied",
          description: suggestion.title,
        })
        
        onRecoveryApplied?.(result)
        if (result.remainingErrors.length === 0) {
          onErrorResolved?.(error.id)
        }
        loadErrors()
      } else {
        toast({
          title: "Recovery Failed",
          description: result.warnings.join(', ') || "Could not apply recovery suggestion",
          variant: "destructive"
        })
      }
    } catch (error) {
      toast({
        title: "Recovery Error",
        description: "An error occurred while applying the suggestion",
        variant: "destructive"
      })
    } finally {
      setIsRecovering(null)
    }
  }

  const exportErrors = () => {
    const errorData = errorHandler.exportLogs('json', {
      severity: filterSeverity !== 'all' ? filterSeverity : undefined,
      type: filterType !== 'all' ? filterType : undefined
    })

    const blob = new Blob([errorData], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `financial-model-errors-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast({
      title: "Errors Exported",
      description: "Error log has been downloaded"
    })
  }

  const clearErrors = () => {
    errorHandler.clearErrors()
    setErrors([])
    setFilteredErrors([])
    setSelectedError(null)
    
    toast({
      title: "Errors Cleared",
      description: "All error logs have been cleared"
    })
  }

  const getSeverityIcon = (severity: ErrorSeverity) => {
    switch (severity) {
      case ErrorSeverity.INFO:
        return <Info className="h-4 w-4 text-blue-500" />
      case ErrorSeverity.WARNING:
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      case ErrorSeverity.ERROR:
        return <AlertCircle className="h-4 w-4 text-red-500" />
      case ErrorSeverity.CRITICAL:
        return <AlertCircle className="h-4 w-4 text-red-700" />
      default:
        return <Info className="h-4 w-4" />
    }
  }

  const getSeverityColor = (severity: ErrorSeverity) => {
    switch (severity) {
      case ErrorSeverity.INFO:
        return 'bg-blue-50 border-blue-200'
      case ErrorSeverity.WARNING:
        return 'bg-yellow-50 border-yellow-200'
      case ErrorSeverity.ERROR:
        return 'bg-red-50 border-red-200'
      case ErrorSeverity.CRITICAL:
        return 'bg-red-100 border-red-300'
      default:
        return 'bg-gray-50 border-gray-200'
    }
  }

  const errorStats = errorHandler.getErrorStats()

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Error Handling & Recovery
              </CardTitle>
              <CardDescription>
                Monitor and resolve errors in your financial model
              </CardDescription>
            </div>
            <div className="flex gap-2">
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
                Auto Refresh
              </Button>
              <Button variant="outline" size="sm" onClick={exportErrors}>
                <Download className="h-4 w-4 mr-1" />
                Export
              </Button>
              <Button variant="outline" size="sm" onClick={clearErrors}>
                <Trash2 className="h-4 w-4 mr-1" />
                Clear
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* Error Statistics */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {errorStats.total}
              </div>
              <div className="text-sm text-muted-foreground">Total Errors</div>
            </div>
            <div className="text-center p-3 bg-red-50 rounded-lg">
              <div className="text-2xl font-bold text-red-600">
                {errorStats.bySeverity[ErrorSeverity.CRITICAL] || 0}
              </div>
              <div className="text-sm text-muted-foreground">Critical</div>
            </div>
            <div className="text-center p-3 bg-red-50 rounded-lg">
              <div className="text-2xl font-bold text-red-500">
                {errorStats.bySeverity[ErrorSeverity.ERROR] || 0}
              </div>
              <div className="text-sm text-muted-foreground">Errors</div>
            </div>
            <div className="text-center p-3 bg-yellow-50 rounded-lg">
              <div className="text-2xl font-bold text-yellow-600">
                {errorStats.bySeverity[ErrorSeverity.WARNING] || 0}
              </div>
              <div className="text-sm text-muted-foreground">Warnings</div>
            </div>
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {errorStats.recent}
              </div>
              <div className="text-sm text-muted-foreground">Recent (1h)</div>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-4 mb-4">
            <div className="flex items-center gap-2">
              <Search className="h-4 w-4" />
              <Input
                placeholder="Search errors..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-48"
              />
            </div>
            
            <Select value={filterSeverity} onValueChange={(value: any) => setFilterSeverity(value)}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severities</SelectItem>
                <SelectItem value={ErrorSeverity.CRITICAL}>Critical</SelectItem>
                <SelectItem value={ErrorSeverity.ERROR}>Error</SelectItem>
                <SelectItem value={ErrorSeverity.WARNING}>Warning</SelectItem>
                <SelectItem value={ErrorSeverity.INFO}>Info</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterType} onValueChange={(value: any) => setFilterType(value)}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Error Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {Object.values(ErrorType).map(type => (
                  <SelectItem key={type} value={type}>
                    {type.replace(/_/g, ' ')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowResolved(!showResolved)}
            >
              {showResolved ? <EyeOff className="h-4 w-4 mr-1" /> : <Eye className="h-4 w-4 mr-1" />}
              {showResolved ? 'Hide' : 'Show'} Resolved
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Error List and Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Error List */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Error List ({filteredErrors.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[600px]">
              <div className="space-y-2 p-4">
                {filteredErrors.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No errors found</p>
                    <p className="text-sm">Your financial model is error-free!</p>
                  </div>
                ) : (
                  filteredErrors.map((error) => (
                    <Card
                      key={error.id}
                      className={`cursor-pointer transition-all ${
                        selectedError?.id === error.id ? 'ring-2 ring-primary' : 'hover:shadow-md'
                      } ${getSeverityColor(error.severity)}`}
                      onClick={() => setSelectedError(error)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-3 flex-1">
                            {getSeverityIcon(error.severity)}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <Badge variant="outline" className="text-xs">
                                  {error.type.replace(/_/g, ' ')}
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  {error.timestamp.toLocaleTimeString()}
                                </span>
                              </div>
                              <p className="font-medium text-sm mb-1">
                                {error.userFriendlyMessage}
                              </p>
                              {error.lineItemId && (
                                <p className="text-xs text-muted-foreground">
                                  Line Item: {error.context.lineItemName || error.lineItemId}
                                </p>
                              )}
                              {error.isRecoverable && (
                                <Badge variant="secondary" className="text-xs mt-2">
                                  <Wrench className="h-3 w-3 mr-1" />
                                  Recoverable
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Error Details */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {selectedError ? 'Error Details' : 'Select an Error'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedError ? (
              <Tabs defaultValue="details" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="details">Details</TabsTrigger>
                  <TabsTrigger value="recovery">Recovery</TabsTrigger>
                  <TabsTrigger value="context">Context</TabsTrigger>
                </TabsList>

                <TabsContent value="details" className="space-y-4">
                  <div>
                    <h4 className="font-semibold mb-2">Error Information</h4>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        {getSeverityIcon(selectedError.severity)}
                        <Badge variant="outline">
                          {selectedError.severity.toUpperCase()}
                        </Badge>
                        <Badge variant="secondary">
                          {selectedError.type.replace(/_/g, ' ')}
                        </Badge>
                      </div>
                      <p className="text-sm">
                        <strong>Message:</strong> {selectedError.userFriendlyMessage}
                      </p>
                      <p className="text-sm">
                        <strong>Technical:</strong> {selectedError.message}
                      </p>
                      <p className="text-sm">
                        <strong>Time:</strong> {selectedError.timestamp.toLocaleString()}
                      </p>
                      <p className="text-sm">
                        <strong>Recoverable:</strong> {selectedError.isRecoverable ? 'Yes' : 'No'}
                      </p>
                    </div>
                  </div>

                  {selectedError.stackTrace && (
                    <div>
                      <h4 className="font-semibold mb-2">Stack Trace</h4>
                      <pre className="text-xs bg-muted p-2 rounded overflow-x-auto">
                        {selectedError.stackTrace}
                      </pre>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="recovery" className="space-y-4">
                  {selectedError.isRecoverable ? (
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="font-semibold">Recovery Options</h4>
                        <Button
                          size="sm"
                          onClick={() => handleAutoRecover(selectedError)}
                          disabled={isRecovering === selectedError.id}
                        >
                          {isRecovering === selectedError.id ? (
                            <RefreshCw className="h-4 w-4 mr-1 animate-spin" />
                          ) : (
                            <Wrench className="h-4 w-4 mr-1" />
                          )}
                          Auto Recover
                        </Button>
                      </div>

                      <div className="space-y-3">
                        {selectedError.suggestions.map((suggestion, index) => (
                          <Card key={suggestion.id} className="p-4">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <h5 className="font-medium mb-1">{suggestion.title}</h5>
                                <p className="text-sm text-muted-foreground mb-2">
                                  {suggestion.description}
                                </p>
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline" className="text-xs">
                                    {suggestion.action.replace(/_/g, ' ')}
                                  </Badge>
                                  <Badge variant="secondary" className="text-xs">
                                    {Math.round(suggestion.confidence * 100)}% confidence
                                  </Badge>
                                </div>
                              </div>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleApplySuggestion(selectedError, index)}
                                disabled={isRecovering === selectedError.id}
                              >
                                Apply
                              </Button>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <AlertCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>This error cannot be automatically recovered</p>
                      <p className="text-sm">Manual intervention is required</p>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="context" className="space-y-4">
                  <div>
                    <h4 className="font-semibold mb-2">Error Context</h4>
                    <pre className="text-xs bg-muted p-4 rounded overflow-x-auto">
                      {JSON.stringify(selectedError.context, null, 2)}
                    </pre>
                  </div>
                </TabsContent>
              </Tabs>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <AlertTriangle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Select an error from the list to view details</p>
                <p className="text-sm">Error details and recovery options will appear here</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default ErrorHandlingPanel