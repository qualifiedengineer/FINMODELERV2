import React, { useState, useCallback } from 'react'
import {
  Calculator,
  Settings,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Info,
  Download,
  Eye,
  Edit3,
  RefreshCw,
  Zap,
  BookOpen
} from 'lucide-react'
import { Button } from './ui/button'
import { Card } from './ui/card'
import { Badge } from './ui/badge'
import { Textarea } from './ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Checkbox } from './ui/checkbox'
import { Slider } from './ui/slider'
import { FormulaViewer } from './FormulaViewer'
import {
  FormulaGenerationRequest,
  FormulaGenerationResult,
  FormulaSet,
  GeneratedFormula,
  Industry,
  ComplexityLevel
} from '../types/formula'
import { WBSStructure } from '../types/wbs'

interface FormulaGeneratorProps {
  wbsStructure: WBSStructure
  onFormulasGenerated?: (formulaSet: FormulaSet) => void
  onClose?: () => void
  initialRequest?: Partial<FormulaGenerationRequest>
}

/**
 * Component for generating AI-powered formulas from WBS structures
 */
export function FormulaGenerator({ 
  wbsStructure,
  onFormulasGenerated, 
  onClose, 
  initialRequest 
}: FormulaGeneratorProps) {
  const [step, setStep] = useState<'configure' | 'generating' | 'review'>('configure')
  const [request, setRequest] = useState<FormulaGenerationRequest>({
    wbsStructure,
    industry: initialRequest?.industry || 'general',
    complexity: initialRequest?.complexity || 'intermediate',
    context: {
      documentType: wbsStructure.documentType,
      businessType: 'General',
      timeframe: 'Annual',
      analysisGoals: [],
      existingFormulas: [],
      customRules: [],
      constraints: [],
      ...initialRequest?.context
    },
    preferences: {
      includeIndustryStandards: true,
      prioritizeSimplicity: false,
      allowComplexFormulas: true,
      includeValidation: true,
      includeExplanations: true,
      maxComplexity: 'advanced',
      preferredFormulaTypes: ['calculation', 'sum', 'ratio'],
      customFormulaLibrary: [],
      ...initialRequest?.preferences
    }
  })
  
  const [generationResult, setGenerationResult] = useState<FormulaGenerationResult | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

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
    { value: 'basic', label: 'Basic', description: 'Simple formulas with minimal dependencies' },
    { value: 'intermediate', label: 'Intermediate', description: 'Moderate complexity with standard calculations' },
    { value: 'advanced', label: 'Advanced', description: 'Complex formulas with advanced financial logic' }
  ]

  // Generate formulas
  const handleGenerate = useCallback(async () => {
    setIsGenerating(true)
    setError(null)
    setStep('generating')

    try {
      console.log('Generating formulas with request:', request)

      // Call backend API
      const response = await fetch('/api/formulas/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request)
      })

      if (!response.ok) {
        throw new Error(`Formula generation failed: ${response.status}`)
      }

      const data = await response.json()
      
      if (!data.success) {
        throw new Error(data.error || 'Formula generation failed')
      }

      console.log('Formula generation completed:', data.result)
      setGenerationResult(data.result)
      setStep('review')

    } catch (error) {
      console.error('Formula generation error:', error)
      setError(error instanceof Error ? error.message : 'Formula generation failed')
      setStep('configure')
    } finally {
      setIsGenerating(false)
    }
  }, [request])

  // Update request field
  const updateRequest = useCallback((field: keyof FormulaGenerationRequest, value: any) => {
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

  // Handle formula acceptance
  const handleAcceptFormulas = useCallback(() => {
    if (generationResult?.formulaSet) {
      onFormulasGenerated?.(generationResult.formulaSet)
      onClose?.()
    }
  }, [generationResult, onFormulasGenerated, onClose])

  // Render configuration step
  const renderConfiguration = () => (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-2 mb-4">
          <div className="p-3 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl">
            <Calculator className="w-8 h-8 text-white" />
          </div>
        </div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
          AI Formula Generator
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Generate intelligent formulas for your financial analysis using AI
        </p>
      </div>

      {/* WBS Summary */}
      <Card className="p-4 bg-blue-50 border-blue-200">
        <div className="flex items-center gap-2 mb-2">
          <BookOpen className="w-5 h-5 text-blue-600" />
          <h3 className="font-semibold text-blue-900">Source Structure</h3>
        </div>
        <div className="text-sm text-blue-800">
          <p><strong>Document:</strong> {wbsStructure.title}</p>
          <p><strong>Categories:</strong> {wbsStructure.categories.length}</p>
          <p><strong>Line Items:</strong> {wbsStructure.metadata.totalLineItems}</p>
          <p><strong>Calculated Fields:</strong> {wbsStructure.metadata.calculatedFields}</p>
        </div>
      </Card>

      {/* Basic Configuration */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Formula Configuration</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          {/* Business Type */}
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

          {/* Timeframe */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Analysis Timeframe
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

      {/* Formula Preferences */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Formula Preferences</h3>
        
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
                id="includeExplanations"
                checked={request.preferences.includeExplanations}
                onCheckedChange={(checked) => updatePreferences('includeExplanations', checked)}
              />
              <label htmlFor="includeExplanations" className="text-sm font-medium">
                Include Formula Explanations
              </label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="allowComplexFormulas"
                checked={request.preferences.allowComplexFormulas}
                onCheckedChange={(checked) => updatePreferences('allowComplexFormulas', checked)}
              />
              <label htmlFor="allowComplexFormulas" className="text-sm font-medium">
                Allow Complex Formulas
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
          className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Generating Formulas...
            </>
          ) : (
            <>
              <Zap className="w-4 h-4 mr-2" />
              Generate AI Formulas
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
        <div className="p-4 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full">
          <Loader2 className="w-12 h-12 text-white animate-spin" />
        </div>
      </div>
      
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Generating AI Formulas
        </h2>
        <p className="text-gray-600">
          Creating intelligent formulas based on your WBS structure and preferences...
        </p>
      </div>
      
      <div className="max-w-md mx-auto">
        <div className="bg-gray-200 rounded-full h-2">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 h-2 rounded-full animate-pulse" style={{ width: '70%' }} />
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
            <h2 className="text-2xl font-bold text-gray-900">Generated Formula Set</h2>
            <p className="text-gray-600">Review and customize your AI-generated formulas</p>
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
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Formulas: </span>
              <span className="font-medium">{generationResult.formulaSet.formulas.length}</span>
            </div>
            <div>
              <span className="text-gray-500">Dependencies: </span>
              <span className="font-medium">{generationResult.formulaSet.dependencies.length}</span>
            </div>
            <div>
              <span className="text-gray-500">Industry Standards: </span>
              <span className="font-medium">{generationResult.industryStandards.length}</span>
            </div>
            <div>
              <span className="text-gray-500">Validation Score: </span>
              <span className="font-medium">{Math.round(generationResult.validationReport.overallScore * 100)}%</span>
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

        {/* Formula Set Viewer */}
        <FormulaViewer
          formulaSet={generationResult.formulaSet}
          readonly={false}
          onExport={() => {
            console.log('Export formula set')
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
            
            <Button onClick={handleAcceptFormulas}>
              <CheckCircle className="w-4 h-4 mr-2" />
              Use These Formulas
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