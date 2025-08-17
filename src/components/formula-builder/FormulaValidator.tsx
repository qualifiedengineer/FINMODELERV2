import React, { useState, useEffect } from 'react'
import { TestTube, Play, CheckCircle, XCircle, AlertTriangle } from 'lucide-react'

interface FormulaValidatorProps {
  formula: string
  lineItemName: string
  availableLineItems: string[]
  onValidationResult: (result: any) => void
}

interface TestScenario {
  id: string
  name: string
  description: string
  inputs: Record<string, number>
  expectedOutput?: number
  actualOutput?: number
  status: 'pending' | 'pass' | 'fail' | 'warning'
}

/**
 * Formula testing and validation component
 */
export function FormulaValidator({
  formula,
  lineItemName,
  availableLineItems,
  onValidationResult
}: FormulaValidatorProps) {
  const [testScenarios, setTestScenarios] = useState<TestScenario[]>([])
  const [isRunning, setIsRunning] = useState(false)
  const [customInputs, setCustomInputs] = useState<Record<string, number>>({})

  // Initialize test scenarios
  useEffect(() => {
    const scenarios: TestScenario[] = [
      {
        id: 'normal',
        name: 'Normal Case',
        description: 'Typical business values',
        inputs: {
          'Total_Revenue': 1000000,
          'Cost_of_Goods_Sold': 600000,
          'Operating_Expenses': 200000,
          'Net_Income': 150000,
          'Total_Assets': 2000000,
          'Total_Liabilities': 800000
        },
        status: 'pending'
      },
      {
        id: 'zero',
        name: 'Zero Values',
        description: 'Test with zero inputs',
        inputs: {
          'Total_Revenue': 0,
          'Cost_of_Goods_Sold': 0,
          'Operating_Expenses': 0,
          'Net_Income': 0,
          'Total_Assets': 0,
          'Total_Liabilities': 0
        },
        status: 'pending'
      },
      {
        id: 'negative',
        name: 'Negative Values',
        description: 'Test with negative inputs',
        inputs: {
          'Total_Revenue': 500000,
          'Cost_of_Goods_Sold': 700000,
          'Operating_Expenses': 300000,
          'Net_Income': -200000,
          'Total_Assets': 1000000,
          'Total_Liabilities': 1200000
        },
        status: 'pending'
      },
      {
        id: 'large',
        name: 'Large Values',
        description: 'Test with very large numbers',
        inputs: {
          'Total_Revenue': 1000000000,
          'Cost_of_Goods_Sold': 600000000,
          'Operating_Expenses': 200000000,
          'Net_Income': 150000000,
          'Total_Assets': 5000000000,
          'Total_Liabilities': 2000000000
        },
        status: 'pending'
      }
    ]

    setTestScenarios(scenarios)
  }, [])

  // Run formula validation
  const runTests = async () => {
    if (!formula) return

    setIsRunning(true)
    
    const updatedScenarios = await Promise.all(
      testScenarios.map(async (scenario) => {
        try {
          const result = evaluateFormula(formula, scenario.inputs)
          
          return {
            ...scenario,
            actualOutput: result,
            status: validateResult(result, scenario) as any
          }
        } catch (error) {
          return {
            ...scenario,
            actualOutput: undefined,
            status: 'fail' as const
          }
        }
      })
    )

    setTestScenarios(updatedScenarios)
    
    // Report validation result
    const overallResult = {
      isValid: updatedScenarios.every(s => s.status === 'pass' || s.status === 'warning'),
      scenarios: updatedScenarios,
      passCount: updatedScenarios.filter(s => s.status === 'pass').length,
      failCount: updatedScenarios.filter(s => s.status === 'fail').length,
      warningCount: updatedScenarios.filter(s => s.status === 'warning').length
    }
    
    onValidationResult(overallResult)
    setIsRunning(false)
  }

  // Simple formula evaluation (for demo purposes)
  const evaluateFormula = (formula: string, inputs: Record<string, number>): number => {
    let evalFormula = formula

    // Replace line item references with values
    Object.entries(inputs).forEach(([key, value]) => {
      const regex = new RegExp(`\\b${key}\\b`, 'g')
      evalFormula = evalFormula.replace(regex, value.toString())
    })

    // Handle basic functions
    evalFormula = evalFormula.replace(/SUM\(([^)]+)\)/g, (match, args) => {
      const values = args.split(',').map((v: string) => parseFloat(v.trim()))
      return values.reduce((sum: number, val: number) => sum + (isNaN(val) ? 0 : val), 0).toString()
    })

    evalFormula = evalFormula.replace(/AVERAGE\(([^)]+)\)/g, (match, args) => {
      const values = args.split(',').map((v: string) => parseFloat(v.trim()))
      const sum = values.reduce((sum: number, val: number) => sum + (isNaN(val) ? 0 : val), 0)
      return (sum / values.length).toString()
    })

    // Basic IF function: IF(condition, trueValue, falseValue)
    evalFormula = evalFormula.replace(/IF\(([^,]+),([^,]+),([^)]+)\)/g, (match, condition, trueVal, falseVal) => {
      try {
        const conditionResult = eval(condition.trim())
        return conditionResult ? trueVal.trim() : falseVal.trim()
      } catch {
        return '0'
      }
    })

    // Evaluate the final expression
    if (/^[\d\s\+\-\*\/\(\)\.]+$/.test(evalFormula)) {
      return eval(evalFormula)
    }

    throw new Error('Invalid formula')
  }

  // Validate the result
  const validateResult = (result: number, scenario: TestScenario): string => {
    if (isNaN(result) || !isFinite(result)) {
      return 'fail'
    }

    // Check for potential issues
    if (Math.abs(result) > 1e12) {
      return 'warning' // Very large number
    }

    if (scenario.id === 'zero' && result !== 0 && formula.includes('/')) {
      return 'warning' // Division by zero might be an issue
    }

    return 'pass'
  }

  // Add custom test scenario
  const addCustomTest = () => {
    const newScenario: TestScenario = {
      id: `custom_${Date.now()}`,
      name: 'Custom Test',
      description: 'User-defined test case',
      inputs: { ...customInputs },
      status: 'pending'
    }

    setTestScenarios([...testScenarios, newScenario])
  }

  return (
    <div className="p-6 space-y-6 max-h-96 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <TestTube className="w-5 h-5 text-gray-600" />
          <h3 className="font-medium text-gray-900">Formula Testing</h3>
        </div>
        
        <button
          onClick={runTests}
          disabled={!formula || isRunning}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Play className="w-4 h-4" />
          {isRunning ? 'Running...' : 'Run Tests'}
        </button>
      </div>

      {/* Test Results Summary */}
      {testScenarios.some(s => s.status !== 'pending') && (
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-3 bg-green-50 rounded-lg">
            <div className="text-2xl font-bold text-green-600">
              {testScenarios.filter(s => s.status === 'pass').length}
            </div>
            <div className="text-sm text-green-700">Passed</div>
          </div>
          
          <div className="text-center p-3 bg-yellow-50 rounded-lg">
            <div className="text-2xl font-bold text-yellow-600">
              {testScenarios.filter(s => s.status === 'warning').length}
            </div>
            <div className="text-sm text-yellow-700">Warnings</div>
          </div>
          
          <div className="text-center p-3 bg-red-50 rounded-lg">
            <div className="text-2xl font-bold text-red-600">
              {testScenarios.filter(s => s.status === 'fail').length}
            </div>
            <div className="text-sm text-red-700">Failed</div>
          </div>
        </div>
      )}

      {/* Test Scenarios */}
      <div className="space-y-4">
        <h4 className="font-medium text-gray-900">Test Scenarios</h4>
        
        {testScenarios.map(scenario => (
          <div key={scenario.id} className="border rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h5 className="font-medium text-gray-900">{scenario.name}</h5>
                <p className="text-sm text-gray-600">{scenario.description}</p>
              </div>
              
              <div className="flex items-center gap-2">
                {scenario.status === 'pass' && <CheckCircle className="w-5 h-5 text-green-600" />}
                {scenario.status === 'fail' && <XCircle className="w-5 h-5 text-red-600" />}
                {scenario.status === 'warning' && <AlertTriangle className="w-5 h-5 text-yellow-600" />}
                {scenario.status === 'pending' && <div className="w-5 h-5 border-2 border-gray-300 rounded-full" />}
              </div>
            </div>
            
            {/* Input Values */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <h6 className="font-medium text-gray-700 mb-1">Inputs:</h6>
                <div className="space-y-1">
                  {Object.entries(scenario.inputs).map(([key, value]) => (
                    <div key={key} className="flex justify-between">
                      <span className="text-gray-600">{key.replace(/_/g, ' ')}:</span>
                      <span className="font-mono">{value.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
              
              {scenario.actualOutput !== undefined && (
                <div>
                  <h6 className="font-medium text-gray-700 mb-1">Result:</h6>
                  <div className={`
                    font-mono text-lg p-2 rounded
                    ${scenario.status === 'pass' ? 'bg-green-50 text-green-800' :
                      scenario.status === 'warning' ? 'bg-yellow-50 text-yellow-800' :
                      'bg-red-50 text-red-800'}
                  `}>
                    {typeof scenario.actualOutput === 'number' 
                      ? scenario.actualOutput.toLocaleString() 
                      : 'Error'}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Custom Test Builder */}
      <div className="border-t pt-6">
        <h4 className="font-medium text-gray-900 mb-4">Create Custom Test</h4>
        
        <div className="grid grid-cols-2 gap-4 mb-4">
          {availableLineItems.slice(0, 6).map(item => {
            const key = item.replace(/\s+/g, '_')
            return (
              <div key={key}>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {item}
                </label>
                <input
                  type="number"
                  value={customInputs[key] || ''}
                  onChange={(e) => setCustomInputs({
                    ...customInputs,
                    [key]: parseFloat(e.target.value) || 0
                  })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="0"
                />
              </div>
            )
          })}
        </div>
        
        <button
          onClick={addCustomTest}
          className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
        >
          Add Custom Test
        </button>
      </div>
    </div>
  )
}