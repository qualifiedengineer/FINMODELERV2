import React, { useState, useCallback, useMemo } from 'react'
import { Plus, Calculator, Hash, Percent, TrendingUp } from 'lucide-react'

interface FormulaCanvasProps {
  currentFormula: string
  onFormulaChange: (formula: string) => void
  availableLineItems: string[]
  lineItemName: string
}

interface FormulaNode {
  id: string
  type: 'input' | 'operation' | 'function' | 'constant'
  value: string
  label: string
  category: string
}

/**
 * Simplified visual formula builder that generates text formulas
 * without complex node-graph dependencies (for MVP implementation)
 */
export function FormulaCanvas({
  currentFormula,
  onFormulaChange,
  availableLineItems,
  lineItemName
}: FormulaCanvasProps) {
  const [selectedNodes, setSelectedNodes] = useState<FormulaNode[]>([])
  const [formulaTokens, setFormulaTokens] = useState<string[]>([])

  // Parse existing formula into tokens (simplified)
  React.useEffect(() => {
    if (currentFormula) {
      // Simple tokenization - can be enhanced later
      const tokens = currentFormula.split(/(\s+|\+|\-|\*|\/|\(|\))/).filter(t => t.trim())
      setFormulaTokens(tokens)
    }
  }, [currentFormula])

  // Available node types for the palette
  const nodeCategories = useMemo(() => [
    {
      name: 'Line Items',
      icon: TrendingUp,
      color: 'bg-green-100 text-green-700 border-green-200',
      nodes: availableLineItems.map(item => ({
        id: `input_${item}`,
        type: 'input' as const,
        value: item.replace(/\s+/g, '_'),
        label: item,
        category: 'input'
      }))
    },
    {
      name: 'Operations',
      icon: Calculator,
      color: 'bg-blue-100 text-blue-700 border-blue-200',
      nodes: [
        { id: 'op_add', type: 'operation' as const, value: '+', label: 'Add (+)', category: 'operation' },
        { id: 'op_sub', type: 'operation' as const, value: '-', label: 'Subtract (-)', category: 'operation' },
        { id: 'op_mul', type: 'operation' as const, value: '*', label: 'Multiply (×)', category: 'operation' },
        { id: 'op_div', type: 'operation' as const, value: '/', label: 'Divide (÷)', category: 'operation' }
      ]
    },
    {
      name: 'Functions',
      icon: Hash,
      color: 'bg-purple-100 text-purple-700 border-purple-200',
      nodes: [
        { id: 'fn_sum', type: 'function' as const, value: 'SUM', label: 'SUM(...)', category: 'function' },
        { id: 'fn_avg', type: 'function' as const, value: 'AVERAGE', label: 'AVERAGE(...)', category: 'function' },
        { id: 'fn_if', type: 'function' as const, value: 'IF', label: 'IF(condition, true, false)', category: 'function' },
        { id: 'fn_max', type: 'function' as const, value: 'MAX', label: 'MAX(...)', category: 'function' }
      ]
    },
    {
      name: 'Constants',
      icon: Percent,
      color: 'bg-orange-100 text-orange-700 border-orange-200',
      nodes: [
        { id: 'const_100', type: 'constant' as const, value: '100', label: '100', category: 'constant' },
        { id: 'const_1000', type: 'constant' as const, value: '1000', label: '1000', category: 'constant' },
        { id: 'const_custom', type: 'constant' as const, value: 'X', label: 'Custom Number', category: 'constant' }
      ]
    }
  ], [availableLineItems])

  // Add a node to the formula
  const addToFormula = useCallback((node: FormulaNode) => {
    const newTokens = [...formulaTokens]
    
    if (node.type === 'function') {
      newTokens.push(`${node.value}(`, ')')
    } else {
      newTokens.push(node.value)
    }
    
    setFormulaTokens(newTokens)
    const newFormula = newTokens.join(' ')
    onFormulaChange(newFormula)
  }, [formulaTokens, onFormulaChange])

  // Remove a token from the formula
  const removeToken = useCallback((index: number) => {
    const newTokens = formulaTokens.filter((_, i) => i !== index)
    setFormulaTokens(newTokens)
    const newFormula = newTokens.join(' ')
    onFormulaChange(newFormula)
  }, [formulaTokens, onFormulaChange])

  // Clear the entire formula
  const clearFormula = useCallback(() => {
    setFormulaTokens([])
    onFormulaChange('')
  }, [onFormulaChange])

  return (
    <div className="flex h-96">
      {/* Node Palette */}
      <div className="w-64 border-r bg-gray-50 overflow-y-auto">
        <div className="p-4">
          <h3 className="font-medium text-gray-900 mb-4">Formula Components</h3>
          
          {nodeCategories.map(category => (
            <div key={category.name} className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <category.icon className="w-4 h-4 text-gray-600" />
                <h4 className="text-sm font-medium text-gray-700">{category.name}</h4>
              </div>
              
              <div className="space-y-2">
                {category.nodes.map(node => (
                  <button
                    key={node.id}
                    onClick={() => addToFormula(node)}
                    className={`
                      w-full text-left px-3 py-2 rounded-md border text-sm
                      hover:shadow-sm transition-all
                      ${category.color}
                    `}
                  >
                    {node.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Formula Builder Area */}
      <div className="flex-1 p-4">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-medium text-gray-900">Formula Builder</h3>
          <button
            onClick={clearFormula}
            className="px-3 py-1 text-sm text-red-600 hover:text-red-800"
          >
            Clear All
          </button>
        </div>

        {/* Formula Display */}
        <div className="mb-6">
          <div className="bg-white border rounded-lg p-4 min-h-24">
            <div className="text-sm text-gray-600 mb-2">
              {lineItemName} =
            </div>
            
            {formulaTokens.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {formulaTokens.map((token, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 rounded-md text-sm"
                  >
                    {token}
                    <button
                      onClick={() => removeToken(index)}
                      className="text-blue-600 hover:text-blue-800 ml-1"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-gray-400 italic">
                Click components from the left panel to build your formula
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium text-gray-700">Quick Templates</h4>
          
          <div className="grid grid-cols-1 gap-2">
            <button
              onClick={() => onFormulaChange('Total_Revenue - Cost_of_Goods_Sold')}
              className="text-left p-3 border rounded-md hover:bg-gray-50"
            >
              <div className="font-medium text-sm">Gross Profit</div>
              <div className="text-xs text-gray-600">Revenue - COGS</div>
            </button>
            
            <button
              onClick={() => onFormulaChange('(Total_Revenue - Cost_of_Goods_Sold) / Total_Revenue * 100')}
              className="text-left p-3 border rounded-md hover:bg-gray-50"
            >
              <div className="font-medium text-sm">Gross Margin %</div>
              <div className="text-xs text-gray-600">(Revenue - COGS) / Revenue × 100</div>
            </button>
            
            <button
              onClick={() => onFormulaChange('IF(Total_Revenue > 0, Net_Income / Total_Revenue * 100, 0)')}
              className="text-left p-3 border rounded-md hover:bg-gray-50"
            >
              <div className="font-medium text-sm">Net Margin %</div>
              <div className="text-xs text-gray-600">Conditional margin calculation</div>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}