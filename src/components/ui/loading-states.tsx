import { useState, useEffect } from 'react'
import { Loader2, Brain, Calculator, TrendingUp, AlertCircle, CheckCircle } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'

export interface LoadingStateProps {
  isLoading: boolean
  type?: 'calculation' | 'analysis' | 'ai' | 'validation' | 'general'
  progress?: number
  message?: string
  subMessage?: string
  estimatedTime?: number
  showProgress?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export function LoadingState({
  isLoading,
  type = 'general',
  progress,
  message,
  subMessage,
  estimatedTime,
  showProgress = false,
  size = 'md'
}: LoadingStateProps) {
  const [elapsedTime, setElapsedTime] = useState(0)

  useEffect(() => {
    if (!isLoading) {
      setElapsedTime(0)
      return
    }

    const interval = setInterval(() => {
      setElapsedTime(prev => prev + 100)
    }, 100)

    return () => clearInterval(interval)
  }, [isLoading])

  if (!isLoading) return null

  const getIcon = () => {
    switch (type) {
      case 'calculation':
        return <Calculator className="h-4 w-4 animate-spin" />
      case 'analysis':
        return <TrendingUp className="h-4 w-4 animate-pulse" />
      case 'ai':
        return <Brain className="h-4 w-4 animate-pulse" />
      case 'validation':
        return <AlertCircle className="h-4 w-4 animate-spin" />
      default:
        return <Loader2 className="h-4 w-4 animate-spin" />
    }
  }

  const getDefaultMessage = () => {
    switch (type) {
      case 'calculation':
        return 'Calculating formulas...'
      case 'analysis':
        return 'Analyzing financial data...'
      case 'ai':
        return 'Processing with AI...'
      case 'validation':
        return 'Validating data...'
      default:
        return 'Loading...'
    }
  }

  const sizeClasses = {
    sm: 'text-sm p-2',
    md: 'text-base p-4',
    lg: 'text-lg p-6'
  }

  const formatTime = (ms: number) => {
    const seconds = Math.floor(ms / 1000)
    return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`
  }

  return (
    <div className={`flex items-center gap-2 ${sizeClasses[size]}`}>
      {getIcon()}
      <div className="flex-1">
        <div className="font-medium">
          {message || getDefaultMessage()}
        </div>
        {subMessage && (
          <div className="text-sm text-muted-foreground mt-1">
            {subMessage}
          </div>
        )}
        {showProgress && progress !== undefined && (
          <div className="mt-2">
            <Progress value={progress} className="h-2" />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>{Math.round(progress)}% complete</span>
              <span>{formatTime(elapsedTime)}</span>
            </div>
          </div>
        )}
        {estimatedTime && !showProgress && (
          <div className="text-xs text-muted-foreground mt-1">
            Estimated time: {formatTime(estimatedTime)}
          </div>
        )}
      </div>
    </div>
  )
}

export interface ProgressIndicatorProps {
  steps: Array<{
    id: string
    label: string
    status: 'pending' | 'active' | 'completed' | 'error'
    progress?: number
    message?: string
  }>
  currentStep?: string
}

export function ProgressIndicator({ steps, currentStep }: ProgressIndicatorProps) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="space-y-3">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-center gap-3">
              <div className="flex-shrink-0">
                {step.status === 'completed' ? (
                  <CheckCircle className="h-5 w-5 text-green-500" />
                ) : step.status === 'error' ? (
                  <AlertCircle className="h-5 w-5 text-red-500" />
                ) : step.status === 'active' ? (
                  <Loader2 className="h-5 w-5 text-blue-500 animate-spin" />
                ) : (
                  <div className="h-5 w-5 rounded-full border-2 border-muted-foreground/30" />
                )}
              </div>
              
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className={`font-medium ${
                    step.status === 'active' ? 'text-blue-600' :
                    step.status === 'completed' ? 'text-green-600' :
                    step.status === 'error' ? 'text-red-600' :
                    'text-muted-foreground'
                  }`}>
                    {step.label}
                  </span>
                  
                  <Badge variant={
                    step.status === 'completed' ? 'default' :
                    step.status === 'error' ? 'destructive' :
                    step.status === 'active' ? 'secondary' :
                    'outline'
                  }>
                    {step.status}
                  </Badge>
                </div>
                
                {step.message && (
                  <div className="text-sm text-muted-foreground mt-1">
                    {step.message}
                  </div>
                )}
                
                {step.status === 'active' && step.progress !== undefined && (
                  <div className="mt-2">
                    <Progress value={step.progress} className="h-1" />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export interface AIOperationStatusProps {
  operation: 'explaining' | 'analyzing' | 'suggesting' | 'validating'
  isActive: boolean
  progress?: number
  result?: any
  error?: string
}

export function AIOperationStatus({
  operation,
  isActive,
  progress,
  result,
  error
}: AIOperationStatusProps) {
  const getOperationLabel = () => {
    switch (operation) {
      case 'explaining':
        return 'Explaining Formula'
      case 'analyzing':
        return 'Analyzing Data'
      case 'suggesting':
        return 'Generating Suggestions'
      case 'validating':
        return 'Validating Results'
      default:
        return 'Processing'
    }
  }

  const getOperationIcon = () => {
    switch (operation) {
      case 'explaining':
        return <Brain className="h-4 w-4" />
      case 'analyzing':
        return <TrendingUp className="h-4 w-4" />
      case 'suggesting':
        return <Loader2 className="h-4 w-4" />
      case 'validating':
        return <AlertCircle className="h-4 w-4" />
      default:
        return <Brain className="h-4 w-4" />
    }
  }

  if (!isActive && !result && !error) return null

  return (
    <Card className="border-blue-200 bg-blue-50/50">
      <CardContent className="p-3">
        <div className="flex items-center gap-2">
          <div className={isActive ? 'animate-pulse' : ''}>
            {getOperationIcon()}
          </div>
          
          <div className="flex-1">
            <div className="font-medium text-sm">
              {getOperationLabel()}
            </div>
            
            {isActive && (
              <div className="text-xs text-muted-foreground">
                AI is processing your request...
              </div>
            )}
            
            {error && (
              <div className="text-xs text-red-600 mt-1">
                Error: {error}
              </div>
            )}
            
            {result && !isActive && (
              <div className="text-xs text-green-600 mt-1">
                ✓ Completed successfully
              </div>
            )}
          </div>
          
          {isActive && progress !== undefined && (
            <div className="text-xs text-muted-foreground">
              {Math.round(progress)}%
            </div>
          )}
        </div>
        
        {isActive && progress !== undefined && (
          <Progress value={progress} className="h-1 mt-2" />
        )}
      </CardContent>
    </Card>
  )
}

export interface BatchOperationStatusProps {
  operations: Array<{
    id: string
    name: string
    status: 'pending' | 'processing' | 'completed' | 'error'
    progress?: number
    error?: string
  }>
  totalProgress?: number
}

export function BatchOperationStatus({ operations, totalProgress }: BatchOperationStatusProps) {
  const completedCount = operations.filter(op => op.status === 'completed').length
  const errorCount = operations.filter(op => op.status === 'error').length
  const processingCount = operations.filter(op => op.status === 'processing').length

  return (
    <Card>
      <CardContent className="p-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-medium">Batch Processing</h4>
            <div className="text-sm text-muted-foreground">
              {completedCount}/{operations.length} completed
            </div>
          </div>
          
          {totalProgress !== undefined && (
            <div>
              <Progress value={totalProgress} className="h-2" />
              <div className="flex justify-between text-xs text-muted-foreground mt-1">
                <span>{Math.round(totalProgress)}% complete</span>
                <span>
                  {processingCount > 0 && `${processingCount} processing`}
                  {errorCount > 0 && `, ${errorCount} errors`}
                </span>
              </div>
            </div>
          )}
          
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {operations.map(operation => (
              <div key={operation.id} className="flex items-center gap-2 text-sm">
                <div className="flex-shrink-0">
                  {operation.status === 'completed' ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : operation.status === 'error' ? (
                    <AlertCircle className="h-4 w-4 text-red-500" />
                  ) : operation.status === 'processing' ? (
                    <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />
                  ) : (
                    <div className="h-4 w-4 rounded-full border border-muted-foreground/30" />
                  )}
                </div>
                
                <span className="flex-1 truncate">{operation.name}</span>
                
                {operation.status === 'processing' && operation.progress !== undefined && (
                  <span className="text-xs text-muted-foreground">
                    {Math.round(operation.progress)}%
                  </span>
                )}
                
                {operation.error && (
                  <span className="text-xs text-red-600 truncate max-w-32">
                    {operation.error}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}