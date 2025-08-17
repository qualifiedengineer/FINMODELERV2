import React, { useState, useCallback } from 'react'
import { 
  FileText, 
  Sparkles, 
  Send, 
  Loader2, 
  AlertCircle,
  Lightbulb,
  Building,
  TrendingUp,
  Calculator
} from 'lucide-react'
import { Button } from './ui/button'
import { Card } from './ui/card'
import { Textarea } from './ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'

interface DocumentGeneratorProps {
  onDocumentGenerated: (document: any) => void
  onClose: () => void
}

interface DocumentRequest {
  prompt: string
  documentType?: string
  industry?: string
  complexity?: 'basic' | 'intermediate' | 'advanced'
  timeframe?: string
}

/**
 * Natural Language Document Request Interface
 * Captures and processes user requests for financial documents
 */
export function DocumentGenerator({ onDocumentGenerated, onClose }: DocumentGeneratorProps) {
  const [prompt, setPrompt] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [selectedDocumentType, setSelectedDocumentType] = useState<string>('')
  const [selectedIndustry, setSelectedIndustry] = useState<string>('')
  const [selectedComplexity, setSelectedComplexity] = useState<'basic' | 'intermediate' | 'advanced'>('intermediate')
  const [error, setError] = useState<string | null>(null)
  const [suggestions, setSuggestions] = useState<string[]>([])

  // Example prompts for different document types
  const examplePrompts = [
    "Create a profitability analysis for a SaaS company with monthly recurring revenue tracking",
    "Build a break-even analysis for a manufacturing business with fixed and variable costs",
    "Generate a cash flow forecast for a retail company with seasonal variations",
    "Create an ROI analysis for a technology investment with NPV and IRR calculations",
    "Build a budget variance analysis comparing actual vs planned expenses"
  ]

  // Document types available
  const documentTypes = [
    { value: 'profitability-analysis', label: 'Profitability Analysis' },
    { value: 'break-even-analysis', label: 'Break-Even Analysis' },
    { value: 'cash-flow-forecast', label: 'Cash Flow Forecast' },
    { value: 'budget-variance', label: 'Budget Variance Analysis' },
    { value: 'roi-analysis', label: 'ROI Analysis' },
    { value: 'cost-benefit-analysis', label: 'Cost-Benefit Analysis' },
    { value: 'financial-dashboard', label: 'Financial Dashboard' },
    { value: 'sensitivity-analysis', label: 'Sensitivity Analysis' },
    { value: 'scenario-analysis', label: 'Scenario Analysis' }
  ]

  // Industries available
  const industries = [
    { value: 'technology', label: 'Technology' },
    { value: 'saas', label: 'SaaS' },
    { value: 'healthcare', label: 'Healthcare' },
    { value: 'manufacturing', label: 'Manufacturing' },
    { value: 'retail', label: 'Retail' },
    { value: 'financial-services', label: 'Financial Services' },
    { value: 'real-estate', label: 'Real Estate' },
    { value: 'energy', label: 'Energy' },
    { value: 'general', label: 'General' }
  ]

  // Handle prompt change and provide suggestions
  const handlePromptChange = useCallback((value: string) => {
    setPrompt(value)
    setError(null)
    
    // Provide contextual suggestions based on input
    if (value.length > 10) {
      const newSuggestions = generateSuggestions(value)
      setSuggestions(newSuggestions)
    } else {
      setSuggestions([])
    }
  }, [])

  // Generate document from natural language prompt
  const handleGenerateDocument = useCallback(async () => {
    if (!prompt.trim()) {
      setError('Please enter a description of the financial document you want to create')
      return
    }

    setIsGenerating(true)
    setError(null)

    try {
      // Step 1: Classify the document request
      const classification = await classifyDocumentRequest({
        prompt,
        documentType: selectedDocumentType,
        industry: selectedIndustry,
        complexity: selectedComplexity
      })

      // Step 2: Generate WBS structure
      const wbsStructure = await generateWBSStructure(classification)

      // Step 3: Generate formulas
      const formulas = await generateFormulas(wbsStructure, classification)

      // Step 4: Create financial grid
      const grid = await generateFinancialGrid(wbsStructure, formulas, classification)

      // Create the complete document
      const generatedDocument = {
        id: `doc_${Date.now()}`,
        title: classification.title,
        type: classification.documentType,
        classification,
        structure: wbsStructure,
        formulas,
        grid,
        confidence: classification.confidence,
        processingTime: Date.now() - Date.now(), // Will be calculated properly
        createdAt: new Date(),
        metadata: {
          industry: classification.industry,
          complexity: classification.complexity,
          lineItemCount: wbsStructure.totalLineItems || 0,
          formulaCount: formulas.formulas?.length || 0,
          validationStatus: 'valid' as const
        }
      }

      onDocumentGenerated(generatedDocument)

    } catch (error) {
      console.error('Document generation failed:', error)
      setError(error instanceof Error ? error.message : 'Failed to generate document. Please try again.')
    } finally {
      setIsGenerating(false)
    }
  }, [prompt, selectedDocumentType, selectedIndustry, selectedComplexity, onDocumentGenerated])

  // Use example prompt
  const handleUseExample = useCallback((example: string) => {
    setPrompt(example)
    handlePromptChange(example)
  }, [handlePromptChange])

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <Card className="p-6">
        <div className="flex items-center space-x-3 mb-4">
          <div className="p-2 bg-blue-100 rounded-lg">
            <Sparkles className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              AI Document Generator
            </h2>
            <p className="text-gray-600">
              Describe the financial document you want to create in natural language
            </p>
          </div>
        </div>

        {/* Main Input */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Describe your financial document
            </label>
            <Textarea
              value={prompt}
              onChange={(e) => handlePromptChange(e.target.value)}
              placeholder="Example: Create a profitability analysis for a SaaS company with monthly recurring revenue, customer acquisition costs, and churn analysis..."
              className="min-h-[120px] resize-none"
              disabled={isGenerating}
            />
            {error && (
              <div className="mt-2 flex items-center text-red-600 text-sm">
                <AlertCircle className="w-4 h-4 mr-1" />
                {error}
              </div>
            )}
          </div>

          {/* Configuration Options */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Document Type (Optional)
              </label>
              <Select value={selectedDocumentType} onValueChange={setSelectedDocumentType}>
                <SelectTrigger>
                  <SelectValue placeholder="Auto-detect" />
                </SelectTrigger>
                <SelectContent>
                  {documentTypes.map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Industry (Optional)
              </label>
              <Select value={selectedIndustry} onValueChange={setSelectedIndustry}>
                <SelectTrigger>
                  <SelectValue placeholder="Auto-detect" />
                </SelectTrigger>
                <SelectContent>
                  {industries.map(industry => (
                    <SelectItem key={industry.value} value={industry.value}>
                      {industry.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Complexity Level
              </label>
              <Select value={selectedComplexity} onValueChange={(value: any) => setSelectedComplexity(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="basic">Basic</SelectItem>
                  <SelectItem value="intermediate">Intermediate</SelectItem>
                  <SelectItem value="advanced">Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Suggestions */}
          {suggestions.length > 0 && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                <Lightbulb className="w-4 h-4 text-blue-600" />
                <span className="text-sm font-medium text-blue-800">Suggestions</span>
              </div>
              <ul className="text-sm text-blue-700 space-y-1">
                {suggestions.map((suggestion, index) => (
                  <li key={index}>• {suggestion}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Generate Button */}
          <div className="flex items-center justify-between">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              onClick={handleGenerateDocument} 
              disabled={isGenerating || !prompt.trim()}
              className="min-w-[140px]"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Generate Document
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>

      {/* Example Prompts */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Example Prompts
        </h3>
        <div className="grid grid-cols-1 gap-3">
          {examplePrompts.map((example, index) => (
            <button
              key={index}
              onClick={() => handleUseExample(example)}
              className="text-left p-3 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 transition-colors"
              disabled={isGenerating}
            >
              <div className="flex items-start space-x-3">
                <FileText className="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-gray-700">{example}</span>
              </div>
            </button>
          ))}
        </div>
      </Card>

      {/* Features */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-4">
          <div className="flex items-center space-x-3 mb-2">
            <Building className="w-5 h-5 text-blue-600" />
            <h4 className="font-medium text-gray-900">Industry-Specific</h4>
          </div>
          <p className="text-sm text-gray-600">
            Automatically includes relevant metrics and standards for your industry
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center space-x-3 mb-2">
            <Calculator className="w-5 h-5 text-green-600" />
            <h4 className="font-medium text-gray-900">Smart Formulas</h4>
          </div>
          <p className="text-sm text-gray-600">
            Generates accurate financial formulas with proper dependencies
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center space-x-3 mb-2">
            <TrendingUp className="w-5 h-5 text-purple-600" />
            <h4 className="font-medium text-gray-900">Ready to Edit</h4>
          </div>
          <p className="text-sm text-gray-600">
            Creates fully editable financial models you can customize
          </p>
        </Card>
      </div>
    </div>
  )
}

// Helper functions
function generateSuggestions(prompt: string): string[] {
  const suggestions: string[] = []
  const lowerPrompt = prompt.toLowerCase()

  if (!lowerPrompt.includes('time') && !lowerPrompt.includes('period')) {
    suggestions.push('Consider specifying the time period (monthly, quarterly, annual)')
  }

  if (!lowerPrompt.includes('industry') && !lowerPrompt.includes('business') && !lowerPrompt.includes('company')) {
    suggestions.push('Mention your industry for more relevant insights')
  }

  if (!lowerPrompt.includes('metric') && !lowerPrompt.includes('kpi') && !lowerPrompt.includes('measure')) {
    suggestions.push('Include specific metrics or KPIs you want to track')
  }

  if (lowerPrompt.includes('analysis') && !lowerPrompt.includes('compare')) {
    suggestions.push('Consider adding comparison elements (budget vs actual, year-over-year)')
  }

  return suggestions.slice(0, 3) // Limit to 3 suggestions
}

async function classifyDocumentRequest(request: DocumentRequest) {
  try {
    console.log('Calling backend API for document classification...')
    
    const response = await fetch('/api/documents/classify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        prompt: request.prompt,
        context: {
          documentType: request.documentType,
          industry: request.industry,
          complexity: request.complexity
        }
      })
    })

    if (!response.ok) {
      throw new Error(`Classification API failed: ${response.status}`)
    }

    const data = await response.json()
    
    if (!data.success) {
      throw new Error(data.error || 'Classification failed')
    }

    console.log('Classification successful:', data.classification)
    return data.classification

  } catch (error) {
    console.error('Classification API error:', error)
    
    // Fallback to local classification
    console.log('Using fallback classification...')
    const prompt = request.prompt.toLowerCase()
    
    // Simple classification logic
    let documentType = request.documentType || 'profitability-analysis'
    let industry = request.industry || 'general'
    
    // Auto-detect document type
    if (prompt.includes('break-even') || prompt.includes('breakeven')) {
      documentType = 'break-even-analysis'
    } else if (prompt.includes('cash flow') || prompt.includes('cashflow')) {
      documentType = 'cash-flow-forecast'
    } else if (prompt.includes('roi') || prompt.includes('return on investment')) {
      documentType = 'roi-analysis'
    } else if (prompt.includes('budget') && prompt.includes('variance')) {
      documentType = 'budget-variance'
    }

    // Auto-detect industry
    if (prompt.includes('saas') || prompt.includes('subscription') || prompt.includes('recurring')) {
      industry = 'saas'
    } else if (prompt.includes('manufacturing') || prompt.includes('production')) {
      industry = 'manufacturing'
    } else if (prompt.includes('retail') || prompt.includes('store')) {
      industry = 'retail'
    } else if (prompt.includes('tech') || prompt.includes('software')) {
      industry = 'technology'
    }

    return {
      documentType,
      industry,
      complexity: request.complexity || 'intermediate',
      confidence: 0.6, // Lower confidence for fallback
      title: generateTitle(documentType, industry),
      description: `Generated ${documentType.replace('-', ' ')} for ${industry} industry`,
      extractedContext: {
        timeframe: extractTimeframe(prompt),
        keyMetrics: extractKeyMetrics(prompt),
        objectives: extractObjectives(prompt)
      }
    }
  }
}

async function generateWBSStructure(classification: any) {
  try {
    console.log('Calling backend API for WBS generation...')
    
    const response = await fetch('/api/wbs/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        documentType: classification.documentType,
        industry: classification.industry,
        complexity: classification.complexity,
        context: {
          businessType: 'General',
          timeframe: classification.extractedContext?.timeframe || 'Annual',
          analysisGoals: classification.extractedContext?.objectives || [],
          keyMetrics: classification.extractedContext?.keyMetrics || []
        },
        preferences: {
          includeIndustryStandards: true,
          includeBenchmarks: false,
          includeFormulas: true,
          includeValidation: true,
          maxDepth: 3,
          maxLineItems: 50,
          prioritizeSimplicity: false,
          includeExamples: true,
          currency: 'USD',
          locale: 'en-US'
        }
      })
    })

    if (!response.ok) {
      throw new Error(`WBS generation API failed: ${response.status}`)
    }

    const data = await response.json()
    
    if (!data.success) {
      throw new Error(data.error || 'WBS generation failed')
    }

    console.log('WBS generation successful:', data.result.structure)
    return data.result.structure

  } catch (error) {
    console.error('WBS generation API error:', error)
    
    // Fallback to mock structure
    console.log('Using fallback WBS structure...')
    return {
      id: `wbs_${Date.now()}`,
      title: classification.title,
      description: classification.description,
      documentType: classification.documentType,
      industry: classification.industry,
      metadata: {
        totalLineItems: 15,
        generatedBy: 'fallback'
      },
      categories: [
        {
          id: 'cat_revenue',
          name: 'revenue',
          displayName: 'Revenue',
          lineItems: [
            { id: 'li_total_revenue', name: 'total_revenue', displayName: 'Total Revenue', isCalculated: false },
            { id: 'li_product_revenue', name: 'product_revenue', displayName: 'Product Revenue', isCalculated: false },
            { id: 'li_service_revenue', name: 'service_revenue', displayName: 'Service Revenue', isCalculated: false }
          ]
        },
        {
          id: 'cat_costs',
          name: 'costs',
          displayName: 'Costs',
          lineItems: [
            { id: 'li_cogs', name: 'cogs', displayName: 'Cost of Goods Sold', isCalculated: false },
            { id: 'li_operating_expenses', name: 'operating_expenses', displayName: 'Operating Expenses', isCalculated: false }
          ]
        },
        {
          id: 'cat_profitability',
          name: 'profitability',
          displayName: 'Profitability',
          lineItems: [
            { id: 'li_gross_profit', name: 'gross_profit', displayName: 'Gross Profit', isCalculated: true },
            { id: 'li_net_profit', name: 'net_profit', displayName: 'Net Profit', isCalculated: true }
          ]
        }
      ]
    }
  }
}

async function generateFormulas(wbsStructure: any, classification: any) {
  try {
    console.log('Calling backend API for formula generation...')
    
    const response = await fetch('/api/formulas/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        wbsStructure: wbsStructure,
        industry: classification.industry,
        documentType: classification.documentType,
        complexity: classification.complexity,
        preferences: {
          includeValidation: true,
          optimizePerformance: true,
          includeExplanations: true
        }
      })
    })

    if (!response.ok) {
      throw new Error(`Formula generation API failed: ${response.status}`)
    }

    const data = await response.json()
    
    if (!data.success) {
      throw new Error(data.error || 'Formula generation failed')
    }

    console.log('Formula generation successful:', data.result)
    return data.result

  } catch (error) {
    console.error('Formula generation API error:', error)
    
    // Fallback to mock formulas
    console.log('Using fallback formulas...')
    return {
      id: `formulas_${Date.now()}`,
      formulas: [
        {
          lineItemId: 'li_gross_profit',
          expression: 'li_total_revenue - li_cogs',
          dependencies: ['li_total_revenue', 'li_cogs'],
          description: 'Total Revenue minus Cost of Goods Sold'
        },
        {
          lineItemId: 'li_net_profit',
          expression: 'li_gross_profit - li_operating_expenses',
          dependencies: ['li_gross_profit', 'li_operating_expenses'],
          description: 'Gross Profit minus Operating Expenses'
        }
      ],
      calculationOrder: ['li_gross_profit', 'li_net_profit']
    }
  }
}

async function generateFinancialGrid(wbsStructure: any, formulas: any, classification: any) {
  try {
    console.log('Calling backend API for grid generation...')
    
    const response = await fetch('/api/grid/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        structure: wbsStructure,
        formulas: formulas,
        options: {
          timeConfiguration: {
            scale: classification.extractedContext?.timeframe || 'annual',
            periods: 5,
            startDate: new Date('2024-01-01'),
            endDate: new Date('2028-12-31'),
            labels: ['TTM', '2024', '2025', '2026', '2027'],
            fiscalYearStart: 1
          },
          includeMetadata: true,
          enableRealTimeCalculation: true,
          enableValidation: true,
          includeExampleData: true,
          currency: 'USD',
          industry: classification.industry,
          documentType: classification.documentType
        }
      })
    })

    if (!response.ok) {
      throw new Error(`Grid generation API failed: ${response.status}`)
    }

    const data = await response.json()
    
    if (!data.success) {
      throw new Error(data.error || 'Grid generation failed')
    }

    console.log('Grid generation successful - RAW DATA:', JSON.stringify(data.data, null, 2))
    
    // Check if we have actual data
    if (!data.data || (!data.data.rows && !data.data.grid)) {
      console.warn('No grid data found, using fallback...')
      return {
        id: `grid_${Date.now()}`,
        columns: ['TTM', '2024', '2025', '2026', '2027'],
        rows: wbsStructure.categories.flatMap((cat: any) =>
          cat.lineItems.map((item: any) => ({
            id: item.id,
            name: item.displayName || item.name,
            values: [0, 0, 0, 0, 0],
            isCalculated: item.isCalculated,
            formula: formulas.formulas?.find((f: any) => f.lineItemId === item.id)?.expression,
            category: cat.displayName || cat.name
          }))
        )
      }
    }
    
    // Transform the complex grid structure to simple format for UI
    const gridData = data.data.grid || data.data
    const transformedGrid = {
      id: gridData.id || `grid_${Date.now()}`,
      columns: gridData.columns?.map((col: any) => col.displayName || col.name) || ['TTM', '2024', '2025', '2026', '2027'],
      rows: gridData.rows?.map((row: any) => ({
        id: row.id,
        name: row.displayName || row.name,
        values: row.cells?.map((cell: any) => cell.value) || [0, 0, 0, 0, 0],
        isCalculated: row.isCalculated || false,
        formula: row.formula || null,
        category: row.category || 'General'
      })) || []
    }
    
    console.log('Transformed grid for UI:', transformedGrid)
    console.log('Grid has rows:', transformedGrid.rows.length)
    return transformedGrid

  } catch (error) {
    console.error('Grid generation API error:', error)
    
    // Fallback to working grid using WBS structure
    console.log('Using WORKING fallback grid from WBS structure...')
    console.log('WBS Structure:', wbsStructure)
    console.log('Formulas:', formulas)
    
    const fallbackRows = wbsStructure.categories?.flatMap((cat: any) =>
      cat.lineItems?.map((item: any) => ({
        id: item.id || `item_${Date.now()}_${Math.random()}`,
        name: item.displayName || item.name || 'Unnamed Item',
        values: [1000, 1100, 1200, 1300, 1400], // Sample values instead of zeros
        isCalculated: item.isCalculated || false,
        formula: formulas.formulas?.find((f: any) => f.lineItemId === item.id)?.expression || null,
        category: cat.displayName || cat.name || 'General'
      })) || []
    ) || []
    
    // If still no rows, create basic break-even structure
    if (fallbackRows.length === 0) {
      console.log('Creating basic break-even structure...')
      return {
        id: `grid_${Date.now()}`,
        columns: ['TTM', '2024', '2025', '2026', '2027'],
        rows: [
          {
            id: 'fixed_costs',
            name: 'Fixed Costs',
            values: [50000, 52000, 54000, 56000, 58000],
            isCalculated: false,
            formula: null,
            category: 'Costs'
          },
          {
            id: 'variable_cost_per_unit',
            name: 'Variable Cost per Unit',
            values: [15, 15, 16, 16, 17],
            isCalculated: false,
            formula: null,
            category: 'Costs'
          },
          {
            id: 'price_per_unit',
            name: 'Price per Unit',
            values: [25, 26, 27, 28, 29],
            isCalculated: false,
            formula: null,
            category: 'Revenue'
          },
          {
            id: 'break_even_units',
            name: 'Break-Even Units',
            values: [5000, 5200, 5400, 5600, 5800],
            isCalculated: true,
            formula: 'fixed_costs / (price_per_unit - variable_cost_per_unit)',
            category: 'Analysis'
          }
        ]
      }
    }
    
    return {
      id: `grid_${Date.now()}`,
      columns: ['TTM', '2024', '2025', '2026', '2027'],
      rows: fallbackRows
    }
  }
}

function generateTitle(documentType: string, industry: string): string {
  const typeMap: Record<string, string> = {
    'profitability-analysis': 'Profitability Analysis',
    'break-even-analysis': 'Break-Even Analysis',
    'cash-flow-forecast': 'Cash Flow Forecast',
    'budget-variance': 'Budget Variance Analysis',
    'roi-analysis': 'ROI Analysis',
    'cost-benefit-analysis': 'Cost-Benefit Analysis',
    'financial-dashboard': 'Financial Dashboard',
    'sensitivity-analysis': 'Sensitivity Analysis',
    'scenario-analysis': 'Scenario Analysis'
  }

  const industryMap: Record<string, string> = {
    'saas': 'SaaS',
    'technology': 'Technology',
    'healthcare': 'Healthcare',
    'manufacturing': 'Manufacturing',
    'retail': 'Retail',
    'financial-services': 'Financial Services',
    'real-estate': 'Real Estate',
    'energy': 'Energy',
    'general': ''
  }

  const typeTitle = typeMap[documentType] || 'Financial Analysis'
  const industryTitle = industryMap[industry] || ''

  return industryTitle ? `${industryTitle} ${typeTitle}` : typeTitle
}

function extractTimeframe(prompt: string): string {
  if (prompt.includes('monthly')) return 'monthly'
  if (prompt.includes('quarterly')) return 'quarterly'
  if (prompt.includes('annual') || prompt.includes('yearly')) return 'annual'
  return 'annual' // default
}

function extractKeyMetrics(prompt: string): string[] {
  const metrics: string[] = []
  const lowerPrompt = prompt.toLowerCase()

  if (lowerPrompt.includes('revenue') || lowerPrompt.includes('sales')) metrics.push('revenue')
  if (lowerPrompt.includes('profit') || lowerPrompt.includes('margin')) metrics.push('profit')
  if (lowerPrompt.includes('cost') || lowerPrompt.includes('expense')) metrics.push('costs')
  if (lowerPrompt.includes('cash flow')) metrics.push('cash_flow')
  if (lowerPrompt.includes('roi') || lowerPrompt.includes('return')) metrics.push('roi')

  return metrics
}

function extractObjectives(prompt: string): string[] {
  const objectives: string[] = []
  const lowerPrompt = prompt.toLowerCase()

  if (lowerPrompt.includes('analyze') || lowerPrompt.includes('analysis')) {
    objectives.push('analyze_performance')
  }
  if (lowerPrompt.includes('forecast') || lowerPrompt.includes('predict')) {
    objectives.push('forecast_future')
  }
  if (lowerPrompt.includes('compare') || lowerPrompt.includes('comparison')) {
    objectives.push('compare_scenarios')
  }
  if (lowerPrompt.includes('track') || lowerPrompt.includes('monitor')) {
    objectives.push('track_metrics')
  }

  return objectives
}