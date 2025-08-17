import { useState, useEffect } from 'react'
import { CheckCircle, AlertTriangle, Calculator, Eye, EyeOff } from 'lucide-react'

interface FormulaValidationPanelProps {
  data: any
}

interface ValidationResult {
  rowName: string
  formula: string
  isValid: boolean
  expectedValue: number
  actualValue: number
  error?: string
}

export function FormulaValidationPanel({ data }: FormulaValidationPanelProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [validationResults, setValidationResults] = useState<ValidationResult[]>([])

  useEffect(() => {
    validateFormulas()
  }, [data])

  const validateFormulas = () => {
    const results: ValidationResult[] = []
    
    if (!data?.rows) return

    data.rows.forEach((row: any) => {
      if (row.isCalculated && row.formula) {
        // Validate each column
        row.values.forEach((actualValue: number, colIndex: number) => {
          const expectedValue = calculateExpectedValue(row.formula, colIndex, data.rows)
          const isValid = Math.abs(actualValue - expectedValue) < 0.01 // Allow for rounding differences
          
          results.push({
            rowName: row.name,
            formula: row.formula,
            isValid,
            expectedValue,
            actualValue,
            error: isValid ? undefined : `Expected ${expectedValue}, got ${actualValue}`
          })
        })
      }
    })

    setValidationResults(results)
  }

  const calculateExpectedValue = (formula: string, colIndex: number, rows: any[]): number => {
    let expression = formula

    // Replace row names with their actual values
    rows.forEach(row => {
      if (expression.includes(row.name)) {
        const value = row.values[colIndex] || 0
        expression = expression.replace(new RegExp(row.name, 'g'), value.toString())
      }
    })

    try {
      // Simple evaluation for basic arithmetic
      const sanitized = expression.replace(/[^0-9+\-*/().\s]/g, '')
      return new Function('return ' + sanitized)()
    } catch {
      return 0
    }
  }

  const validCount = validationResults.filter(r => r.isValid).length
  const totalCount = validationResults.length
  const hasErrors = validCount < totalCount

  if (totalCount === 0) return null

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className={`p-2 rounded-lg ${hasErrors ? 'bg-red-100' : 'bg-green-100'}`}>
            {hasErrors ? (
              <AlertTriangle className="w-4 h-4 text-red-600" />
            ) : (
              <CheckCircle className="w-4 h-4 text-green-600" />
            )}
          </div>
          <div>
            <h4 className="font-semibold text-gray-900">Formula Validation</h4>
            <p className="text-sm text-gray-600">
              {validCount}/{totalCount} formulas validated successfully
            </p>
          </div>
        </div>
        
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center px-3 py-1 text-sm text-gray-600 hover:bg-gray-100 rounded"
        >
          {isOpen ? <EyeOff className="w-4 h-4 mr-1" /> : <Eye className="w-4 h-4 mr-1" />}
          {isOpen ? 'Hide' : 'Show'} Details
        </button>
      </div>

      {isOpen && (
        <div className="mt-4 space-y-2 max-h-64 overflow-y-auto">
          {validationResults.map((result, index) => (
            <div
              key={index}
              className={`p-3 rounded-lg border ${
                result.isValid 
                  ? 'border-green-200 bg-green-50' 
                  : 'border-red-200 bg-red-50'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  {result.isValid ? (
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                  )}
                  <span className="font-medium text-gray-900">{result.rowName}</span>
                </div>
                <div className="text-right">
                  <p className="text-sm font-mono text-gray-700">
                    ${result.actualValue.toLocaleString()}
                  </p>
                  {!result.isValid && (
                    <p className="text-xs text-red-600">
                      Expected: ${result.expectedValue.toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
              <div className="mt-2">
                <p className="text-xs font-mono text-gray-600 bg-white px-2 py-1 rounded border">
                  {result.formula}
                </p>
                {result.error && (
                  <p className="text-xs text-red-600 mt-1">{result.error}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}