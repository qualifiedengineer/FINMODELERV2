import React, { useState, useCallback } from 'react'
import { X, Save, Code, Eye, TestTube } from 'lucide-react'
import { FormulaCanvas } from './FormulaCanvas'
import { FormulaPreview } from './FormulaPreview'
import { FormulaValidator } from './FormulaValidator'

interface FormulaBuilderModalProps {
  isOpen: boolean
  onClose: () => void
  currentFormula: string
  onFormulaChange: (formula: string) => void
  lineItemName: string
  availableLineItems: string[]
}

/**
 * Modal that provides visual formula building without interfering
 * with existing application state or functionality
 */
export function FormulaBuilderModal({
  isOpen,
  onClose,
  currentFormula,
  onFormulaChange,
  lineItemName,
  availableLineItems
}: FormulaBuilderModalProps) {
  const [workingFormula, setWorkingFormula] = useState(currentFormula)
  const [activeTab, setActiveTab] = useState<'builder' | 'preview' | 'test'>('builder')
  const [validationResult, setValidationResult] = useState<any>(null)

  // Handle formula changes from the visual builder
  const handleFormulaUpdate = useCallback((newFormula: string) => {
    setWorkingFormula(newFormula)
  }, [])

  // Save and apply the formula
  const handleSave = useCallback(() => {
    onFormulaChange(workingFormula)
    onClose()
  }, [workingFormula, onFormulaChange, onClose])

  // Reset to original formula
  const handleReset = useCallback(() => {
    setWorkingFormula(currentFormula)
  }, [currentFormula])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-50"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-purple-50 to-blue-50">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Visual Formula Builder
            </h2>
            <p className="text-sm text-gray-600">
              Building formula for: <span className="font-medium">{lineItemName}</span>
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={handleReset}
              className="px-3 py-1 text-sm text-gray-600 hover:text-gray-800"
            >
              Reset
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700"
            >
              <Save className="w-4 h-4" />
              Apply Formula
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b">
          {[
            { id: 'builder', label: 'Visual Builder', icon: Code },
            { id: 'preview', label: 'Formula Preview', icon: Eye },
            { id: 'test', label: 'Test & Validate', icon: TestTube }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`
                flex items-center gap-2 px-4 py-3 font-medium transition-colors
                ${activeTab === tab.id
                  ? 'border-b-2 border-purple-500 text-purple-600 bg-purple-50'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }
              `}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          {activeTab === 'builder' && (
            <FormulaCanvas
              currentFormula={workingFormula}
              onFormulaChange={handleFormulaUpdate}
              availableLineItems={availableLineItems}
              lineItemName={lineItemName}
            />
          )}
          
          {activeTab === 'preview' && (
            <FormulaPreview
              formula={workingFormula}
              lineItemName={lineItemName}
              availableLineItems={availableLineItems}
            />
          )}
          
          {activeTab === 'test' && (
            <FormulaValidator
              formula={workingFormula}
              lineItemName={lineItemName}
              availableLineItems={availableLineItems}
              onValidationResult={setValidationResult}
            />
          )}
        </div>

        {/* Footer with current formula */}
        <div className="p-4 border-t bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <p className="text-sm text-gray-600 mb-1">Current Formula:</p>
              <code className="text-sm bg-white px-2 py-1 rounded border">
                {workingFormula || 'No formula defined'}
              </code>
            </div>
            
            {validationResult && (
              <div className="ml-4">
                <span className={`
                  inline-flex items-center px-2 py-1 rounded-full text-xs font-medium
                  ${validationResult.isValid 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                  }
                `}>
                  {validationResult.isValid ? '✅ Valid' : '❌ Invalid'}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}