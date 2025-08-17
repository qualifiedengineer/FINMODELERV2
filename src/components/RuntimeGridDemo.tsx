import React, { useState, useCallback } from 'react'
import { Sparkles, Play, Loader2, CheckCircle, AlertCircle } from 'lucide-react'
import { RuntimeGrid } from './RuntimeGrid'
import { runtimeGridService } from '../services/RuntimeGridService'
import { FinancialGrid, TimeConfiguration } from '../types/grid'

interface RuntimeGridDemoProps {
  onClose?: () => void
}

/**
 * Demo component showcasing the Runtime Grid Creation Engine
 */
export function RuntimeGridDemo({ onClose }: RuntimeGridDemoProps) {
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedGrid, setGeneratedGrid] = useState<FinancialGrid | null>(null)
  const [generationStatus, setGenerationStatus] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [selectedDemo, setSelectedDemo] = useState<string>('profitability-analysis')

  const demoOptions = [
    {
      id: 'profitability-analysis',
      name: 'Profitability Analysis',
      description: 'Revenue, costs, and profit margin analysis',
      industry: 'technology',
      complexity: 'intermediate'
    },
    {
      id: 'break-even-analysis',
      name: 'Break-Even Analysis',
      description: 'Fixed costs, variable costs, and break-even calculations',
      industry: 'manufacturing',
      complexity: 'basic'
    },
    {
      id: 'cash-flow-forecast',
      name: 'Cash Flow Forecast',
      description: 'Operating, investing, and financing cash flows',
      industry: 'general',
      complexity: 'intermediate'
    },
    {
      id: 'saas-metrics',
      name: 'SaaS Metrics Dashboard',
      description: 'MRR, ARR, churn, and customer metrics',
      industry: 'saas',
      complexity: 'advanced'
    }
  ]

  const generateDemoGrid = useCallback(async () => {
    const selectedOption = demoOptions.find(opt => opt.id === selectedDemo)
    if (!selectedOption) return

    setIsGenerating(true)
    setError(null)
    setGeneratedGrid(null)

    try {
      setGenerationStatus('Creating time configuration...')
      
      // Create time configuration
      const timeConfig = runtimeGridService.createDefaultTimeConfiguration('annual', 5)
      
      setGenerationStatus('Generating complete financial document...')
      
      // Generate complete document
      const result = await runtimeGridService.generateCompleteDocument({
        documentType: selectedOption.id,
        industry: selectedOption.industry,
        complexity: selectedOption.complexity,
        timeConfiguration: timeConfig,
        context: {
          businessType: 'General',
          analysisGoals: ['Financial Planning', 'Performance Analysis'],
          stakeholders: ['Management', 'Investors'],
          keyMetrics: ['Revenue Growth', 'Profitability', 'Cash Flow']
        },
        preferences: {
          includeIndustryStandards: true,
          includeExampleData: true,
          enableRealTimeCalculation: true,
          enableValidation: true,
          optimizeForPerformance: false
        }
      })

      setGenerationStatus('Grid generated successfully!')
      setGeneratedGrid(result.grid)

      console.log('Demo grid generated:', {
        gridId: result.grid.id,
        rows: result.grid.rows.length,
        columns: result.grid.columns.length,
        processingTime: result.metadata.processingTime
      })

    } catch (error) {
      console.error('Demo grid generation failed:', error)
      setError(error.message || 'Grid generation failed')
      setGenerationStatus('Generation failed')
    } finally {
      setIsGenerating(false)
    }
  }, [selectedDemo])

  const handleGridUpdate = useCallback((updatedGrid: FinancialGrid) => {
    setGeneratedGrid(updatedGrid)
  }, [])

  const handleCellUpdate = useCallback(async (cellId: string, value: any) => {
    if (!generatedGrid) return
    
    try {
      // In a real implementation, this would call the backend API
      console.log('Cell update:', { cellId, value })
    } catch (error) {
      console.error('Cell update failed:', error)
    }
  }, [generatedGrid])

  const handleExport = useCallback(async (format: string, options: any) => {
    if (!generatedGrid) return
    
    try {
      console.log('Export requested:', { format, options })
      // In a real implementation, this would call the export API
    } catch (error) {
      console.error('Export failed:', error)
    }
  }, [generatedGrid])

  const handleSave = useCallback(async (grid: FinancialGrid) => {
    try {
      console.log('Save requested:', grid.id)
      // In a real implementation, this would call the save API
    } catch (error) {
      console.error('Save failed:', error)
    }
  }, [])

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-r from-purple-500 to-blue-500 rounded-lg">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Runtime Grid Creation Engine
              </h1>
              <p className="text-gray-600">
                Dynamically generate financial grids from WBS structures and formulas
              </p>
            </div>
          </div>
          
          {onClose && (
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Close Demo
            </button>
          )}
        </div>
      </div>

      <div className="p-6">
        {!generatedGrid ? (
          /* Generation Interface */
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              {/* Demo Selection */}
              <div className="p-6 border-b border-gray-200">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">
                  Choose a Demo Scenario
                </h2>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {demoOptions.map((option) => (
                    <div
                      key={option.id}
                      className={`
                        p-4 border-2 rounded-lg cursor-pointer transition-colors
                        ${selectedDemo === option.id 
                          ? 'border-blue-500 bg-blue-50' 
                          : 'border-gray-200 hover:border-gray-300'
                        }
                      `}
                      onClick={() => setSelectedDemo(option.id)}
                    >
                      <h3 className="font-medium text-gray-900">{option.name}</h3>
                      <p className="text-sm text-gray-600 mt-1">{option.description}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded">
                          {option.industry}
                        </span>
                        <span className="px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded">
                          {option.complexity}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Generation Controls */}
              <div className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">
                      Generate Financial Grid
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      This will create a complete financial model with WBS structure, formulas, and grid
                    </p>
                  </div>
                  
                  <button
                    onClick={generateDemoGrid}
                    disabled={isGenerating}
                    className={`
                      flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors
                      ${isGenerating 
                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                        : 'bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:from-purple-700 hover:to-blue-700'
                      }
                    `}
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Play className="w-5 h-5" />
                        Generate Grid
                      </>
                    )}
                  </button>
                </div>

                {/* Generation Status */}
                {(isGenerating || generationStatus) && (
                  <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      {isGenerating ? (
                        <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
                      ) : error ? (
                        <AlertCircle className="w-5 h-5 text-red-600" />
                      ) : (
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      )}
                      
                      <div>
                        <p className={`font-medium ${
                          error ? 'text-red-800' : 
                          isGenerating ? 'text-blue-800' : 'text-green-800'
                        }`}>
                          {generationStatus}
                        </p>
                        {error && (
                          <p className="text-sm text-red-600 mt-1">{error}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Features List */}
                <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-purple-50 rounded-lg">
                    <h4 className="font-medium text-purple-900">Dynamic Generation</h4>
                    <p className="text-sm text-purple-700 mt-1">
                      Creates grids from WBS structures and formulas in real-time
                    </p>
                  </div>
                  
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <h4 className="font-medium text-blue-900">Smart Calculations</h4>
                    <p className="text-sm text-blue-700 mt-1">
                      Automatic formula application with dependency management
                    </p>
                  </div>
                  
                  <div className="p-4 bg-green-50 rounded-lg">
                    <h4 className="font-medium text-green-900">Industry Standards</h4>
                    <p className="text-sm text-green-700 mt-1">
                      Applies industry-specific formatting and validation rules
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Generated Grid Display */
          <div className="space-y-6">
            {/* Grid Info */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    Generated Financial Grid
                  </h2>
                  <p className="text-gray-600 mt-1">
                    {generatedGrid.description} • {generatedGrid.industry} • {generatedGrid.documentType}
                  </p>
                </div>
                
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <span>{generatedGrid.metadata.totalRows} rows</span>
                  <span>{generatedGrid.metadata.totalColumns} columns</span>
                  <span>{generatedGrid.metadata.calculatedCells} calculated</span>
                  <span>{generatedGrid.metadata.editableCells} editable</span>
                </div>
              </div>
            </div>

            {/* Runtime Grid */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <RuntimeGrid
                grid={generatedGrid}
                onGridUpdate={handleGridUpdate}
                onCellUpdate={handleCellUpdate}
                onExport={handleExport}
                onSave={handleSave}
                showToolbar={true}
                showValidation={true}
              />
            </div>

            {/* Reset Button */}
            <div className="flex justify-center">
              <button
                onClick={() => {
                  setGeneratedGrid(null)
                  setGenerationStatus('')
                  setError(null)
                }}
                className="px-6 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Generate Another Grid
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default RuntimeGridDemo