import React, { useState, useCallback } from 'react'
import {
  Sparkles,
  Settings,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Info,
  Download,
  Eye,
  Edit3,
  RefreshCw
} from 'lucide-react'
import { Button } from './ui/button'
import { Card } from './ui/card'
import { Badge } from './ui/badge'
import { Textarea } from './ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Checkbox } from './ui/checkbox'
import { Slider } from './ui/slider'
import { WBSViewer } from './WBSViewer'
import {
  WBSGenerationRequest,
  WBSGenerationResult,
  WBSStructure,
  DocumentType,
  Industry,
  ComplexityLevel
} from '../types/wbs'

interface WBSGeneratorProps {
  onStructureGenerated?: (structure: WBSStructure) => void
  onClose?: () => void
  initialRequest?: Partial<WBSGenerationRequest>
}

/**
 * Component for generating WBS structures using AI
 */
export function WBSGenerator({ 
  onStructureGenerated, 
  onClose, 
  initialRequest 
}: WBSGeneratorProps) {
  const [step, setStep] = useState<'configure' | 'generating' | 'review'>('configure')
  const [request, setRequest] = useState<WBSGenerationRequest>({
    documentType: initialRequest?.documentType || 'profitability-analysis',
    industry: initialRequest?.industry || 'general',
    complexity: initialRequest?.complexity || 'basic',
    context: {
      businessType: 'General',
      timeframe: 'Annual',
      analysisGoals: [],
      stakeholders: [],
      constraints: [],
      keyMetrics: [],
      existingData: false,
      integrationRequirements: [],
      ...initialRequest?.context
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
      locale: 'en-US',
      ...initialRequest?.preferences
    }
  })
  
  const [generationResult, setGenerationResult] = useState<WBSGenerationResult | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Document type options
  const documentTypes: { value: DocumentType; label: string; description: string }[] = [
    { value: 'profitability-analysis', label: 'Profitability Analysis', description: 'Analyze revenue, costs, and margins' },
    { value: 'break-even-analysis', label: 'Break-Even Analysis', description: 'Calculate break-even point and contribution margin' },
    { value: 'cash-flow-forecast', label: 'Cash Flow Forecast', description: 'Project future cash flows and liquidity' },
    { value: 'budget-variance', label: 'Budget Variance Analysis', description: 'Compare actual vs budgeted performance' },
    { value: 'roi-analysis', label: 'ROI Analysis', description: 'Evaluate return on investment with NPV and IRR' },
    { value: 'cost-benefit-analysis', label: 'Cost-Benefit Analysis', description: 'Quantitative analysis of costs vs benefits' },
    { value: 'financial-dashboard', label: 'Financial Dashboard', description: 'Comprehensive view of key financial metrics' },
    { value: 'sensitivity-analysis', label: 'Sensitivity Analysis', description: 'Analyze impact of variable changes' },
    { value: 'scenario-analysis', label: 'Scenario Analysis', description: 'Multiple scenario projections' }
  ]

  // Industry options
  const industries: { value: Industry; label: string }[] = [
    { value: 'general', label: 'General' },
    { value: 'technology', label: 'Technology' },
    { value: 'saas', label: 'SaaS' },
    { value: 'healthcare', label: 'Healthcare' },
    { value: 'manufacturing', label: 'Manufacturing' },
    { value: 'retail', label: 'Retail' },
    { value: 'financial-services', label: 'Financial Services' },
    { value: 'real-estate', label: 'Real Estate' },
    { value: 'energy', label: 'Energy' },
    { value: 'agriculture', label: 'Agriculture' },
    { value: 'hospitality', label: 'Hospitality' }
  ]

  // Complexity options
  const complexityLevels: { value: ComplexityLevel; label: string; description: string }[] = [
    { value: 'basic', label: 'Basic', description: 'Simple structure with essential items' },
    { value: 'intermediate', label: 'Intermediate', description: 'Moderate complexity with calculations' },
    { value: 'advanced', label: 'Advanced', description: 'Comprehensive structure with advanced formulas' }
  ]

  // Generate WBS structure
  const handleGenerate = useCallback(async () => {
    setIsGenerating(true)
    setError(null)
    setStep('generating')

    try {
      console.log('Generating WBS structure with request:', request)

      // Call backend API
      const response = await fetch('/api/wbs/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request)
      })

      if (!response.ok) {
        throw new Error(`Generation failed: ${response.status}`)
      }

      const data = await response.json()
      
      if (!data.success) {
        throw new Error(data.error || 'Generation failed')
      }

      console.log('WBS generation completed:', data.result)
      setGenerationResult(data.result)
      setStep('review')

    } catch (error) {
      console.error('WBS generation error:', error)
      setError(error instanceof Error ? error.message : 'Generation failed')
      setStep('configure')
    } finally {
      setIsGenerating(false)
    }
  }, [request])

  // Update request field
  const updateRequest = useCallback((field: keyof WBSGenerationRequest, value: any) => {
    setRequest(prev => ({ ...prev, [field]: value }))
  }, [])

  // Update context field
  const updateContext = useCallback((field: string, value: any) => {
    setRequest(prev => ({
      ...prev,
      context: { ...prev.context, [field]: value }
    }))
  }, [])

  // Update preferences field
  const updatePreferences = useCallback((field: string, value: any) => {
    setRequest(prev => ({
      ...prev,
      preferences: { ...prev.preferences, [field]: value }
    }))
  }, [])

  // Handle structure acceptance
  const handleAcceptStructure = useCallback(() => {
    if (generationResult?.structure) {
      onStructureGenerated?.(generationResult.structure)
      onClose?.()
    }
  }, [generationResult, onStructureGenerated, onClose])

  // Render configuration step
  const renderConfiguration = () => (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-2 mb-4">
          <div className="p-3 bg-gradient-to-r from-purple-500 to-blue-500 rounded-xl">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
        </div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
          WBS Structure Generator
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Create a comprehensive Work Breakdown Structure for your financial analysis
        </p>
      </div>

      {/* Basic Configuration */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Basic Configuration</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Document Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Document Type
            </label>
            <Select
              value={request.documentType}
              onValueChange={(value) => updateRequest('documentType', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {documentTypes.map(type => (
                  <SelectItem key={type.value} value={type.value}>
                    <div>
                      <div className="font-medium">{type.label}</div>
                      <div className="text-xs text-gray-500">{type.description}</div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Industry */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Industry
            </label>
            <Select
              value={request.industry}
              onValueChange={(value) => updateRequest('industry', value)}
            >
              <SelectTrigger>
                <SelectValue />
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

          {/* Complexity */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Complexity Level
            </label>
            <Select
              value={request.complexity}
              onValueChange={(value) => updateRequest('complexity', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {complexityLevels.map(level => (
                  <SelectItem key={level.value} value={level.value}>
                    <div>
                      <div className="font-medium">{level.label}</div>
                      <div className="text-xs text-gray-500">{level.description}</div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      {/* Context Configuration */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Context & Requirements</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Business Type
            </label>
            <Select
              value={request.context.businessType}
              onValueChange={(value) => updateContext('businessType', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Startup">Startup</SelectItem>
                <SelectItem value="Small Business">Small Business</SelectItem>
                <SelectItem value="Mid-Market">Mid-Market</SelectItem>
                <SelectItem value="Enterprise">Enterprise</SelectItem>
                <SelectItem value="General">General</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Timeframe
            </label>
            <Select
              value={request.context.timeframe}
              onValueChange={(value) => updateContext('timeframe', value)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Monthly">Monthly</SelectItem>
                <SelectItem value="Quarterly">Quarterly</SelectItem>
                <SelectItem value="Annual">Annual</SelectItem>
                <SelectItem value="Multi-Year">Multi-Year</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Analysis Goals (optional)
          </label>
          <Textarea
            placeholder="Describe your analysis goals and objectives..."
            value={request.context.analysisGoals?.join('\n') || ''}
            onChange={(e) => updateContext('analysisGoals', e.target.value.split('\n').filter(Boolean))}
            className="min-h-20"
          />
        </div>
      </Card>

      {/* Preferences */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Generation Preferences</h3>
        
        <div className="space-y-4">
          {/* Checkboxes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="includeIndustryStandards"
                checked={request.preferences.includeIndustryStandards}
                onCheckedChange={(checked) => updatePreferences('includeIndustryStandards', checked)}
              />
              <label htmlFor="includeIndustryStandards" className="text-sm font-medium">
                Include Industry Standards
              </label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="includeFormulas"
                checked={request.preferences.includeFormulas}
                onCheckedChange={(checked) => updatePreferences('includeFormulas', checked)}
              />
              <label htmlFor="includeFormulas" className="text-sm font-medium">
                Include Formulas
              </label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="includeValidation"
                checked={request.preferences.includeValidation}
                onCheckedChange={(checked) => updatePreferences('includeValidation', checked)}
              />
              <label htmlFor="includeValidation" className="text-sm font-medium">
                Include Validation Rules
              </label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="includeExamples"
                checked={request.preferences.includeExamples}
                onCheckedChange={(checked) => updatePreferences('includeExamples', checked)}
              />
              <label htmlFor="includeExamples" className="text-sm font-medium">
                Include Examples
              </label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="prioritizeSimplicity"
                checked={request.preferences.prioritizeSimplicity}
                onCheckedChange={(checked) => updatePreferences('prioritizeSimplicity', checked)}
              />
              <label htmlFor="prioritizeSimplicity" className="text-sm font-medium">
                Prioritize Simplicity
              </label>
            </div>
          </div>

          {/* Sliders */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Maximum Depth: {request.preferences.maxDepth}
              </label>
              <Slider
                value={[request.preferences.maxDepth]}
                onValueChange={([value]) => updatePreferences('maxDepth', value)}
                min={1}
                max={5}
                step={1}
                className="w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Maximum Line Items: {request.preferences.maxLineItems}
              </label>
              <Slider
                value={[request.preferences.maxLineItems]}
                onValueChange={([value]) => updatePreferences('maxLineItems', value)}
                min={10}
                max={100}
                step={10}
                className="w-full"
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Error Display */}
      {error && (
        <Card className="p-4 border-red-200 bg-red-50">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            <p className="text-red-800">{error}</p>
          </div>
        </Card>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        
        <Button
          onClick={handleGenerate}
          disabled={isGenerating}
          className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              Generate WBS Structure
            </>
          )}
        </Button>
      </div>
    </div>
  )

  // Render generating step
  const renderGenerating = () => (
    <div className="text-center space-y-6 py-12">
      <div className="flex items-center justify-center">
        <div className="p-4 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full">
          <Loader2 className="w-12 h-12 text-white animate-spin" />
        </div>
      </div>
      
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Generating WBS Structure
        </h2>
        <p className="text-gray-600">
          Creating a comprehensive Work Breakdown Structure based on your requirements...
        </p>
      </div>
      
      <div className="max-w-md mx-auto">
        <div className="bg-gray-200 rounded-full h-2">
          <div className="bg-gradient-to-r from-purple-600 to-blue-600 h-2 rounded-full animate-pulse" style={{ width: '60%' }} />
        </div>
      </div>
    </div>
  )

  // Render review step
  const renderReview = () => {
    if (!generationResult) return null

    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Generated WBS Structure</h2>
            <p className="text-gray-600">Review and customize your Work Breakdown Structure</p>
          </div>
          
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-sm">
              Confidence: {Math.round(generationResult.confidence * 100)}%
            </Badge>
            <Badge variant="outline" className="text-sm">
              {generationResult.processingTime}ms
            </Badge>
          </div>
        </div>

        {/* Generation Summary */}
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle className="w-5 h-5 text-green-600" />
            <h3 className="font-semibold text-gray-900">Generation Summary</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Categories: </span>
              <span className="font-medium">{generationResult.structure.categories.length}</span>
            </div>
            <div>
              <span className="text-gray-500">Line Items: </span>
              <span className="font-medium">{generationResult.structure.metadata.totalLineItems}</span>
            </div>
            <div>
              <span className="text-gray-500">Calculated Fields: </span>
              <span className="font-medium">{generationResult.structure.metadata.calculatedFields}</span>
            </div>
          </div>

          {/* Warnings and Suggestions */}
          {(generationResult.warnings.length > 0 || generationResult.suggestions.length > 0) && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              {generationResult.warnings.map((warning, index) => (
                <div key={index} className="flex items-start gap-2 mb-2">
                  <AlertTriangle className="w-4 h-4 text-yellow-600 mt-0.5" />
                  <p className="text-sm text-yellow-800">{warning}</p>
                </div>
              ))}
              
              {generationResult.suggestions.map((suggestion, index) => (
                <div key={index} className="flex items-start gap-2 mb-2">
                  <Info className="w-4 h-4 text-blue-600 mt-0.5" />
                  <p className="text-sm text-blue-800">{suggestion}</p>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* WBS Structure Viewer */}
        <WBSViewer
          structure={generationResult.structure}
          readonly={false}
          onExport={() => {
            // Handle export
            console.log('Export WBS structure')
          }}
        />

        {/* Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => setStep('configure')}>
              <Settings className="w-4 h-4 mr-2" />
              Reconfigure
            </Button>
            
            <Button variant="outline" onClick={handleGenerate}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Regenerate
            </Button>
          </div>
          
          <div className="flex items-center gap-2">
            <Button variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
            
            <Button onClick={handleAcceptStructure}>
              <CheckCircle className="w-4 h-4 mr-2" />
              Use This Structure
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      {step === 'configure' && renderConfiguration()}
      {step === 'generating' && renderGenerating()}
      {step === 'review' && renderReview()}
    </div>
  )
}