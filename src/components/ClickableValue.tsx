import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from '@/components/ui/popover'
import { 
  Calculator, 
  Eye, 
  Info, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  Copy
} from 'lucide-react'
import { FormulaResult } from '@/types/financial'
import { FormulaExplainer } from './FormulaExplainer'
import { useToast } from '@/hooks/use-toast'

interface ClickableValueProps {
  value: number | null
  formula?: string
  lineItemName: string
  lineItemDisplayName: string
  periodId: string
  periodLabel: string
  isCalculated: boolean
  calculationResult?: FormulaResult
  context?: Record<string, number>
  confidence?: number
  notes?: string
  hasError?: boolean
  errorMessage?: string
  className?: string
  showFullExplanation?: boolean
}

export function ClickableValue({
  value,
  formula,
  lineItemName,
  lineItemDisplayName,
  periodId,
  periodLabel,
  isCalculated,
  calculationResult,
  context = {},
  confidence,
  notes,
  hasError,
  errorMessage,
  className = '',
  showFullExplanation = false
}: ClickableValueProps) {
  const { toast } = useToast()
  const [showExplainer, setShowExplainer] = useState(false)
  const [isPopoverOpen, setIsPopoverOpen] = useState(false)

  const copyValue = () => {
    if (value !== null) {
      navigator.clipboard.writeText(value.toString())
      toast({
        title: "Value Copied",
        description: "The value has been copied to your clipboard"
      })
    }
  }

  const formatValue = (val: number | null): string => {
    if (val === null) return ''
    
    if (Math.abs(val) >= 1000000) {
      return `${(val / 1000000).toFixed(1)}M`
    } else if (Math.abs(val) >= 1000) {
      return `${(val / 1000).toFixed(1)}K`
    } else {
      return val.toLocaleString(undefined, { 
        minimumFractionDigits: 0, 
        maximumFractionDigits: 2 
      })
    }
  }

  const getValueColor = (): string => {
    if (hasError) return 'text-red-600'
    if (isCalculated) return 'text-blue-600'
    if (value && value < 0) return 'text-red-600'
    return 'text-foreground'
  }

  if (showFullExplanation && formula) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">
            {lineItemDisplayName} - {periodLabel}
          </h3>
          <Button variant="outline" size="sm" onClick={() => setShowExplainer(false)}>
            Close
          </Button>
        </div>
        <FormulaExplainer
          formula={formula}
          lineItemName={lineItemName}
          periodId={periodId}
          context={context}
          onClose={() => setShowExplainer(false)}
        />
      </div>
    )
  }

  // For calculated values, show popover with quick info
  if (isCalculated && formula) {
    return (
      <Popover open={isPopoverOpen} onOpenChange={setIsPopoverOpen}>
        <PopoverTrigger asChild>
          <button
            className={`
              font-mono text-right hover:bg-muted/50 rounded px-2 py-1 transition-colors
              cursor-pointer border-b border-dashed border-primary/50
              ${getValueColor()} ${className}
            `}
          >
            <div className="flex items-center justify-between gap-2">
              <span>{formatValue(value)}</span>
              <div className="flex items-center gap-1">
                {hasError && <AlertTriangle className="h-3 w-3 text-red-500" />}
                {isCalculated && !hasError && <Calculator className="h-3 w-3 text-blue-500" />}
                {confidence && confidence < 0.8 && (
                  <Badge variant="outline" className="text-xs px-1">
                    {Math.round(confidence * 100)}%
                  </Badge>
                )}
              </div>
            </div>
          </button>
        </PopoverTrigger>
        
        <PopoverContent className="w-96" align="start">
          <div className="space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold">{lineItemDisplayName}</h4>
                <p className="text-sm text-muted-foreground">{periodLabel}</p>
              </div>
              <div className="flex items-center gap-1">
                {calculationResult?.isValid ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                )}
                <Badge variant={isCalculated ? 'default' : 'secondary'}>
                  {isCalculated ? 'Calculated' : 'Manual'}
                </Badge>
              </div>
            </div>

            {/* Value */}
            <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
              <div>
                <div className="text-sm text-muted-foreground">Current Value</div>
                <div className={`text-xl font-bold font-mono ${getValueColor()}`}>
                  {value !== null ? formatValue(value) : 'N/A'}
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={copyValue}>
                <Copy className="h-4 w-4" />
              </Button>
            </div>

            {/* Formula */}
            {formula && (
              <div>
                <div className="text-sm font-medium mb-2">Formula</div>
                <div className="p-2 bg-muted rounded font-mono text-sm">
                  {formula}
                </div>
              </div>
            )}

            {/* Quick Stats */}
            {calculationResult && (
              <div className="grid grid-cols-2 gap-3">
                <div className="text-center p-2 bg-muted rounded">
                  <div className="text-sm text-muted-foreground">Dependencies</div>
                  <div className="font-semibold">
                    {calculationResult.dependencies.length}
                  </div>
                </div>
                <div className="text-center p-2 bg-muted rounded">
                  <div className="text-sm text-muted-foreground">Steps</div>
                  <div className="font-semibold">
                    {calculationResult.steps.length}
                  </div>
                </div>
              </div>
            )}

            {/* Errors */}
            {hasError && errorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 rounded">
                <div className="flex items-center gap-2 mb-1">
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                  <span className="font-medium text-red-700">Error</span>
                </div>
                <p className="text-sm text-red-600">{errorMessage}</p>
              </div>
            )}

            {/* Warnings */}
            {calculationResult?.warnings && calculationResult.warnings.length > 0 && (
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded">
                <div className="flex items-center gap-2 mb-1">
                  <AlertTriangle className="h-4 w-4 text-yellow-500" />
                  <span className="font-medium text-yellow-700">Warnings</span>
                </div>
                <ul className="text-sm text-yellow-600 space-y-1">
                  {calculationResult.warnings.map((warning, index) => (
                    <li key={index}>• {warning}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Notes */}
            {notes && (
              <div>
                <div className="text-sm font-medium mb-1">Notes</div>
                <p className="text-sm text-muted-foreground">{notes}</p>
              </div>
            )}

            {/* Confidence */}
            {confidence && (
              <div>
                <div className="text-sm font-medium mb-2">Confidence Score</div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-gray-200 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full transition-all ${
                        confidence >= 0.8 ? 'bg-green-500' : 
                        confidence >= 0.6 ? 'bg-yellow-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${confidence * 100}%` }}
                    />
                  </div>
                  <span className="text-sm font-mono">
                    {Math.round(confidence * 100)}%
                  </span>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-2 pt-2 border-t">
              <Button 
                size="sm" 
                className="flex-1"
                onClick={() => {
                  setIsPopoverOpen(false)
                  setShowExplainer(true)
                }}
              >
                <Eye className="h-4 w-4 mr-1" />
                Full Explanation
              </Button>
              {calculationResult && (
                <Button variant="outline" size="sm">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  History
                </Button>
              )}
            </div>
          </div>
        </PopoverContent>
      </Popover>
    )
  }

  // For non-calculated values, show simple display with optional popover
  return (
    <div className={`font-mono text-right ${getValueColor()} ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span>{formatValue(value)}</span>
        <div className="flex items-center gap-1">
          {hasError && <AlertTriangle className="h-3 w-3 text-red-500" />}
          {notes && (
            <Popover>
              <PopoverTrigger asChild>
                <button className="hover:bg-muted rounded p-1">
                  <Info className="h-3 w-3 text-muted-foreground" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-64">
                <div>
                  <h4 className="font-semibold mb-2">Notes</h4>
                  <p className="text-sm">{notes}</p>
                </div>
              </PopoverContent>
            </Popover>
          )}
          {confidence && confidence < 0.8 && (
            <Badge variant="outline" className="text-xs px-1">
              {Math.round(confidence * 100)}%
            </Badge>
          )}
        </div>
      </div>
    </div>
  )
}