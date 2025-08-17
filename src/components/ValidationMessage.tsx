// Component for displaying validation messages and errors

import React from 'react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  AlertTriangle, 
  XCircle, 
  Info, 
  CheckCircle,
  Lightbulb
} from 'lucide-react'
import { FinancialError, ErrorSeverity, ErrorType } from '@/lib/errorHandling'
import { ValidationResult } from '@/lib/errorHandling'

interface ValidationMessageProps {
  validation: ValidationResult
  showScore?: boolean
  showSuggestions?: boolean
  onFixError?: (error: FinancialError) => void
  className?: string
}

export const ValidationMessage: React.FC<ValidationMessageProps> = ({
  validation,
  showScore = true,
  showSuggestions = true,
  onFixError,
  className = ''
}) => {
  const getSeverityIcon = (severity: ErrorSeverity) => {
    switch (severity) {
      case ErrorSeverity.CRITICAL:
        return <XCircle className="h-4 w-4" />
      case ErrorSeverity.ERROR:
        return <XCircle className="h-4 w-4" />
      case ErrorSeverity.WARNING:
        return <AlertTriangle className="h-4 w-4" />
      case ErrorSeverity.INFO:
        return <Info className="h-4 w-4" />
      default:
        return <Info className="h-4 w-4" />
    }
  }

  const getSeverityVariant = (severity: ErrorSeverity) => {
    switch (severity) {
      case ErrorSeverity.CRITICAL:
      case ErrorSeverity.ERROR:
        return 'destructive'
      case ErrorSeverity.WARNING:
        return 'default'
      case ErrorSeverity.INFO:
        return 'default'
      default:
        return 'default'
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600'
    if (score >= 70) return 'text-yellow-600'
    if (score >= 50) return 'text-orange-600'
    return 'text-red-600'
  }

  const getErrorTypeLabel = (type: ErrorType) => {
    switch (type) {
      case ErrorType.DIVISION_BY_ZERO:
        return 'Division by Zero'
      case ErrorType.INVALID_FORMULA:
        return 'Invalid Formula'
      case ErrorType.CIRCULAR_DEPENDENCY:
        return 'Circular Dependency'
      case ErrorType.MISSING_DEPENDENCY:
        return 'Missing Dependency'
      case ErrorType.INVALID_DATA_TYPE:
        return 'Invalid Data Type'
      case ErrorType.OUT_OF_RANGE:
        return 'Out of Range'
      case ErrorType.REQUIRED_FIELD_MISSING:
        return 'Required Field Missing'
      case ErrorType.INVALID_FORMAT:
        return 'Invalid Format'
      case ErrorType.SUSPICIOUS_VALUE:
        return 'Suspicious Value'
      case ErrorType.INCONSISTENT_DATA:
        return 'Inconsistent Data'
      case ErrorType.MISSING_DATA:
        return 'Missing Data'
      case ErrorType.DUPLICATE_ENTRY:
        return 'Duplicate Entry'
      default:
        return 'Validation Error'
    }
  }

  if (validation.isValid && validation.warnings.length === 0) {
    return showScore ? (
      <div className={`flex items-center gap-2 text-sm text-green-600 ${className}`}>
        <CheckCircle className="h-4 w-4" />
        <span>Valid</span>
        {showScore && (
          <Badge variant="outline" className="text-green-600">
            Score: {validation.dataQualityScore.toFixed(0)}%
          </Badge>
        )}
      </div>
    ) : null
  }

  return (
    <div className={`space-y-2 ${className}`}>
      {/* Data Quality Score */}
      {showScore && (
        <div className="flex items-center gap-2 text-sm">
          <span>Quality Score:</span>
          <span className={`font-medium ${getScoreColor(validation.dataQualityScore)}`}>
            {validation.dataQualityScore.toFixed(0)}%
          </span>
        </div>
      )}

      {/* Errors */}
      {validation.errors.map((error) => (
        <Alert key={error.id} variant={getSeverityVariant(error.severity)}>
          {getSeverityIcon(error.severity)}
          <AlertTitle className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {getErrorTypeLabel(error.type)}
            </Badge>
            {error.severity === ErrorSeverity.CRITICAL && (
              <Badge variant="destructive" className="text-xs">
                Critical
              </Badge>
            )}
          </AlertTitle>
          <AlertDescription>
            <div className="space-y-2">
              <p>{error.userFriendlyMessage}</p>
              
              {/* Context information */}
              {error.context && Object.keys(error.context).length > 0 && (
                <div className="text-xs text-gray-600 space-y-1">
                  {error.lineItemId && (
                    <div>Line Item: {error.context.lineItemName || error.lineItemId}</div>
                  )}
                  {error.periodId && (
                    <div>Period: {error.periodId}</div>
                  )}
                  {error.value !== undefined && (
                    <div>Value: {error.value}</div>
                  )}
                </div>
              )}

              {/* Recovery suggestions */}
              {showSuggestions && error.suggestions.length > 0 && (
                <div className="space-y-1">
                  <div className="text-xs font-medium text-gray-700">Suggestions:</div>
                  {error.suggestions.map((suggestion) => (
                    <div key={suggestion.id} className="flex items-center gap-2 text-xs">
                      <Lightbulb className="h-3 w-3 text-yellow-500" />
                      <span>{suggestion.description}</span>
                      {suggestion.action === 'auto_fix' && onFixError && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 px-2 text-xs"
                          onClick={() => onFixError(error)}
                        >
                          Fix
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </AlertDescription>
        </Alert>
      ))}

      {/* Warnings */}
      {validation.warnings.map((warning) => (
        <Alert key={warning.id} variant="default">
          {getSeverityIcon(warning.severity)}
          <AlertTitle className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              {getErrorTypeLabel(warning.type)}
            </Badge>
            <Badge variant="outline" className="text-xs">
              Warning
            </Badge>
          </AlertTitle>
          <AlertDescription>
            <div className="space-y-2">
              <p>{warning.userFriendlyMessage}</p>
              
              {/* Context information */}
              {warning.context && Object.keys(warning.context).length > 0 && (
                <div className="text-xs text-gray-600 space-y-1">
                  {warning.lineItemId && (
                    <div>Line Item: {warning.context.lineItemName || warning.lineItemId}</div>
                  )}
                  {warning.periodId && (
                    <div>Period: {warning.periodId}</div>
                  )}
                  {warning.value !== undefined && (
                    <div>Value: {warning.value}</div>
                  )}
                </div>
              )}

              {/* Recovery suggestions */}
              {showSuggestions && warning.suggestions.length > 0 && (
                <div className="space-y-1">
                  <div className="text-xs font-medium text-gray-700">Suggestions:</div>
                  {warning.suggestions.map((suggestion) => (
                    <div key={suggestion.id} className="flex items-center gap-2 text-xs">
                      <Lightbulb className="h-3 w-3 text-yellow-500" />
                      <span>{suggestion.description}</span>
                      {suggestion.action === 'auto_fix' && onFixError && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 px-2 text-xs"
                          onClick={() => onFixError(warning)}
                        >
                          Fix
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </AlertDescription>
        </Alert>
      ))}
    </div>
  )
}

// Simplified validation indicator for inline use
interface ValidationIndicatorProps {
  validation: ValidationResult
  size?: 'sm' | 'md' | 'lg'
  showScore?: boolean
}

export const ValidationIndicator: React.FC<ValidationIndicatorProps> = ({
  validation,
  size = 'sm',
  showScore = false
}) => {
  const iconSize = size === 'sm' ? 'h-3 w-3' : size === 'md' ? 'h-4 w-4' : 'h-5 w-5'
  
  if (validation.isValid && validation.warnings.length === 0) {
    return (
      <div className="flex items-center gap-1">
        <CheckCircle className={`${iconSize} text-green-600`} />
        {showScore && (
          <span className="text-xs text-green-600">
            {validation.dataQualityScore.toFixed(0)}%
          </span>
        )}
      </div>
    )
  }

  const hasErrors = validation.errors.length > 0
  const hasWarnings = validation.warnings.length > 0

  return (
    <div className="flex items-center gap-1">
      {hasErrors ? (
        <XCircle className={`${iconSize} text-red-600`} />
      ) : hasWarnings ? (
        <AlertTriangle className={`${iconSize} text-yellow-600`} />
      ) : (
        <CheckCircle className={`${iconSize} text-green-600`} />
      )}
      
      {showScore && (
        <span className={`text-xs ${
          hasErrors ? 'text-red-600' : 
          hasWarnings ? 'text-yellow-600' : 
          'text-green-600'
        }`}>
          {validation.dataQualityScore.toFixed(0)}%
        </span>
      )}
      
      {(hasErrors || hasWarnings) && (
        <span className="text-xs text-gray-500">
          {validation.errors.length + validation.warnings.length}
        </span>
      )}
    </div>
  )
}

export default ValidationMessage