import React, { useMemo } from 'react'
import { Code, Eye, AlertCircle, CheckCircle, Info } from 'lucide-react'

interface FormulaPreviewProps {
  formula: string
  lineItemName: string
  availableLineItems: string[]
}

/**
 * Shows a preview of the formula with syntax highlighting,
 * dependencies, and basic validation
 */
export function FormulaPreview({
  formula,
  lineItemName,
  availableLineItems
}: FormulaPreviewProps) {
  // Parse formula to extract dependencies
  const dependencies = useMemo(() => {
    if (!formula) return []
    
    const deps: string[] = []
    availableLineItems.forEach(item => {
      const itemKey = item.replace(/\s+/g, '_')
      if (formula.includes(itemKey)) {
        deps.push(item)
      }
    })
    
    return deps
  }, [formula, availableLineItems])

  // Basic syntax validation
  const validation = useMemo(() => {
    if (!formula) {
      return { isValid: false, message: 'No formula defined', type: 'warning' }
    }

    // Check for balanced parentheses
    const openParens = (formula.match(/\(/g) || []).length
    const closeParens = (formula.match(/\)/g) || []).length
    
    if (openParens !== closeParens) {
      return { 
        isValid: false, 
        message: 'Unbalanced parentheses', 
        type: 'error' 
      }
    }

    // Check for empty formula
    if (formula.trim().length === 0) {
      return { 
        isValid: false, 
        message: 'Formula cannot be empty', 
        type: 'error' 
      }
    }

    // Check for consecutive operators
    if (/[\+\-\*\/]{2,}/.test(formula)) {
      return { 
        isValid: false, 
        message: 'Consecutive operators detected', 
        type: 'error' 
      }
    }

    return { 
      isValid: true, 
      message: 'Formula syntax looks good', 
      type: 'success' 
    }
  }, [formula])

  // Syntax highlighting (simple)
  const highlightedFormula = useMemo(() => {
    if (!formula) return ''

    let highlighted = formula
    
    // Highlight line items
    availableLineItems.forEach(item => {
      const itemKey = item.replace(/\s+/g, '_')
      const regex = new RegExp(`\\b${itemKey}\\b`, 'g')
      highlighted = highlighted.replace(regex, `<span class="text-green-600 font-medium">${itemKey}</span>`)
    })
    
    // Highlight operators
    highlighted = highlighted.replace(/(\+|\-|\*|\/)/g, '<span class="text-blue-600 font-bold">$1</span>')
    
    // Highlight functions
    highlighted = highlighted.replace(/\b(SUM|AVERAGE|IF|MAX|MIN)\b/g, '<span class="text-purple-600 font-medium">$1</span>')
    
    // Highlight numbers
    highlighted = highlighted.replace(/\b\d+(\.\d+)?\b/g, '<span class="text-orange-600">$&</span>')
    
    return highlighted
  }, [formula, availableLineItems])

  // Generate sample calculation
  const sampleCalculation = useMemo(() => {
    if (!formula || dependencies.length === 0) return null

    // Create sample values for demonstration
    const sampleValues: Record<string, number> = {
      'Total_Revenue': 1000000,
      'Cost_of_Goods_Sold': 600000,
      'Operating_Expenses': 200000,
      'Net_Income': 150000,
      'Total_Assets': 2000000,
      'Total_Liabilities': 800000
    }

    try {
      // Simple evaluation for basic formulas (for demo purposes)
      let evalFormula = formula
      
      Object.entries(sampleValues).forEach(([key, value]) => {
        const regex = new RegExp(`\\b${key}\\b`, 'g')
        evalFormula = evalFormula.replace(regex, value.toString())
      })

      // Only evaluate if it's a simple mathematical expression
      if (/^[\d\s\+\-\*\/\(\)\.]+$/.test(evalFormula)) {
        const result = eval(evalFormula)
        return {
          formula: evalFormula,
          result: typeof result === 'number' ? result : 'Error',
          sampleValues
        }
      }
    } catch (error) {
      // Ignore evaluation errors for complex formulas
    }

    return null
  }, [formula, dependencies])

  return (
    <div className="p-6 space-y-6 max-h-96 overflow-y-auto">
      {/* Formula Display */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Code className="w-5 h-5 text-gray-600" />
          <h3 className="font-medium text-gray-900">Formula Preview</h3>
        </div>
        
        <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm">
          <div className="text-gray-400 mb-2">{lineItemName} =</div>
          <div 
            dangerouslySetInnerHTML={{ __html: highlightedFormula || '<span class="text-gray-500 italic">No formula defined</span>' }}
          />
        </div>
      </div>

      {/* Validation Status */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <AlertCircle className="w-5 h-5 text-gray-600" />
          <h3 className="font-medium text-gray-900">Validation</h3>
        </div>
        
        <div className={`
          flex items-center gap-2 p-3 rounded-lg border
          ${validation.type === 'success' 
            ? 'bg-green-50 border-green-200 text-green-800' 
            : validation.type === 'error'
            ? 'bg-red-50 border-red-200 text-red-800'
            : 'bg-yellow-50 border-yellow-200 text-yellow-800'
          }
        `}>
          {validation.type === 'success' ? (
            <CheckCircle className="w-4 h-4" />
          ) : (
            <AlertCircle className="w-4 h-4" />
          )}
          <span className="text-sm">{validation.message}</span>
        </div>
      </div>

      {/* Dependencies */}
      {dependencies.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Info className="w-5 h-5 text-gray-600" />
            <h3 className="font-medium text-gray-900">Dependencies</h3>
          </div>
          
          <div className="space-y-2">
            {dependencies.map(dep => (
              <div key={dep} className="flex items-center gap-2 p-2 bg-blue-50 rounded-md">
                <div className="w-2 h-2 bg-blue-500 rounded-full" />
                <span className="text-sm text-blue-800">{dep}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sample Calculation */}
      {sampleCalculation && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Eye className="w-5 h-5 text-gray-600" />
            <h3 className="font-medium text-gray-900">Sample Calculation</h3>
          </div>
          
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="text-sm text-gray-600 mb-2">With sample values:</div>
            
            <div className="space-y-1 mb-3">
              {Object.entries(sampleCalculation.sampleValues).map(([key, value]) => (
                <div key={key} className="text-xs text-gray-500">
                  {key.replace(/_/g, ' ')}: {value.toLocaleString()}
                </div>
              ))}
            </div>
            
            <div className="font-mono text-sm">
              <div className="text-gray-600">{sampleCalculation.formula}</div>
              <div className="text-lg font-bold text-green-600 mt-2">
                = {typeof sampleCalculation.result === 'number' 
                    ? sampleCalculation.result.toLocaleString() 
                    : sampleCalculation.result}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Formula Tips */}
      <div>
        <h3 className="font-medium text-gray-900 mb-3">Formula Tips</h3>
        <div className="space-y-2 text-sm text-gray-600">
          <div>• Use underscores instead of spaces in line item names</div>
          <div>• Parentheses control calculation order: (A + B) * C</div>
          <div>• Functions like SUM() and IF() can make formulas more powerful</div>
          <div>• Test your formula with different scenarios</div>
        </div>
      </div>
    </div>
  )
}