import React, { useState } from 'react'
import { useDispatch } from 'react-redux'
import { setModelConfig, addLineItem, resetCurrentModel } from '@/store/slices/financialModelSlice'
import { ModelConfig, LineItem, TimePeriod } from '@/types/financial'
import { STATEMENT_TEMPLATES } from '@/data/statementTemplates'

interface TemplateModalProps {
  onClose: () => void
}

export function TemplateModal({ onClose }: TemplateModalProps) {
  const dispatch = useDispatch()
  const [selectedTemplate, setSelectedTemplate] = useState<string>('')

  const templates = [
    {
      id: 'IncomeStatement',
      name: 'Income Statement',
      description: 'Revenue, expenses, and profit analysis',
      icon: '📊'
    },
    {
      id: 'BalanceSheet',
      name: 'Balance Sheet',
      description: 'Assets, liabilities, and equity snapshot',
      icon: '⚖️'
    },
    {
      id: 'CashFlow',
      name: 'Cash Flow Statement',
      description: 'Operating, investing, and financing cash flows',
      icon: '💰'
    },
    {
      id: 'BreakEven',
      name: 'Break-even Analysis',
      description: 'Fixed costs, variable costs, and break-even calculations',
      icon: '📈'
    }
  ]

  const handleLoadTemplate = () => {
    if (!selectedTemplate) return

    const template = STATEMENT_TEMPLATES[selectedTemplate]
    if (!template) return

    // Create periods
    const periods: TimePeriod[] = Array.from({ length: template.defaultPeriods }, (_, i) => ({
      id: `period-${i + 1}`,
      label: `Period ${i + 1}`,
      startDate: new Date(2024, i * 3, 1).toISOString(),
      endDate: new Date(2024, (i + 1) * 3, 0).toISOString(),
      type: 'actual' as const,
      sortOrder: i + 1
    }))

    // Create model config
    const config: ModelConfig = {
      id: `template-${selectedTemplate}-${Date.now()}`,
      name: template.name,
      description: template.description,
      timePeriod: 'QoQ',
      outputType: template.outputType,
      periods,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: 1
    }

    // Create line items from template
    const lineItems: LineItem[] = template.categories.flatMap((category, categoryIndex) =>
      category.lineItems.map((item, itemIndex) => ({
        id: `${category.name}-${item.name}`,
        name: item.name,
        displayName: item.displayName,
        category: category.displayName,
        subcategory: item.subcategory,
        isCustom: false,
        formula: item.formula,
        description: item.description,
        dataType: item.dataType,
        dependencies: item.formula ? extractDependencies(item.formula) : [],
        isCalculated: !!item.formula,
        isRequired: item.isRequired,
        sortOrder: categoryIndex * 100 + itemIndex,
        formatting: {
          decimals: item.dataType === 'currency' ? 0 : 2,
          showCurrency: item.dataType === 'currency',
          showPercentage: item.dataType === 'percentage',
          negativeInParentheses: false
        }
      }))
    )

    // Debug logging
    console.log('🔧 Loading template:', selectedTemplate)
    console.log('📊 Template data:', template)
    console.log('⚙️ Generated config:', config)
    console.log('📋 Generated line items:', lineItems)

    // Clear existing model first
    dispatch(resetCurrentModel())

    // Dispatch to store
    dispatch(setModelConfig(config))
    lineItems.forEach(lineItem => {
      console.log('➕ Adding line item:', lineItem)
      dispatch(addLineItem(lineItem))
    })

    console.log('✅ Template loaded successfully')
    onClose()
  }

  const extractDependencies = (formula: string): string[] => {
    // Simple dependency extraction - in a real app, this would be more sophisticated
    const dependencies: string[] = []
    const tokens = formula.split(/[\s+\-*/()]+/)
    
    tokens.forEach(token => {
      if (token && isNaN(Number(token)) && !['SUM', 'AVERAGE', 'MIN', 'MAX'].includes(token.toUpperCase())) {
        dependencies.push(token)
      }
    })
    
    return [...new Set(dependencies)]
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[80vh] overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-800">Choose a Template</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {templates.map((template) => (
              <div
                key={template.id}
                className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                  selectedTemplate === template.id
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}
                onClick={() => setSelectedTemplate(template.id)}
              >
                <div className="flex items-start space-x-3">
                  <div className="text-2xl">{template.icon}</div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800 mb-1">
                      {template.name}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {template.description}
                    </p>
                  </div>
                  {selectedTemplate === template.id && (
                    <div className="text-blue-500">
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {selectedTemplate && (
            <div className="bg-gray-50 rounded-lg p-4 mb-6">
              <h4 className="font-medium text-gray-800 mb-2">Template Preview</h4>
              <div className="text-sm text-gray-600">
                {STATEMENT_TEMPLATES[selectedTemplate] && (
                  <div>
                    <p className="mb-2">
                      <strong>Categories:</strong> {STATEMENT_TEMPLATES[selectedTemplate].categories.length}
                    </p>
                    <p className="mb-2">
                      <strong>Line Items:</strong> {STATEMENT_TEMPLATES[selectedTemplate].categories.reduce((total, cat) => total + cat.lineItems.length, 0)}
                    </p>
                    <p>
                      <strong>Default Periods:</strong> {STATEMENT_TEMPLATES[selectedTemplate].defaultPeriods}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-200 flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleLoadTemplate}
            disabled={!selectedTemplate}
            className={`px-6 py-2 rounded-lg font-medium transition-colors ${
              selectedTemplate
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            Load Template
          </button>
        </div>
      </div>
    </div>
  )
}