import React, { useState, useEffect } from 'react'
import { 
  CheckCircle, 
  AlertTriangle, 
  XCircle, 
  RefreshCw, 
  ArrowRight,
  Info,
  Lightbulb,
  FileText,
  Calculator,
  TrendingUp
} from 'lucide-react'
import { Button } from './ui/button'
import { Card } from './ui/card'

interface DocumentValidationPanelProps {
  document: any
  validationResults: ValidationResults
  onValidationComplete: () => void
  onRegenerate: () => void
}

interface ValidationResults {
  status: 'valid' | 'warning' | 'error'
  errors: string[]
  warnings: string[]
  suggestions: string[]
  details?: {
    structureValidation: StructureValidation
    formulaValidation: FormulaValidation
    dataIntegrity: DataIntegrityValidation
    industryAlignment: IndustryAlignmentValidation
  }
}

interface StructureValidation {
  isValid: boolean
  totalCategories: number
  totalLineItems: number
  missingCategories: string[]
  emptyCategories: string[]
  score: number
}

interface FormulaValidation {
  isValid: boolean
  totalFormulas: number
  validFormulas: number
  circularReferences: string[]
  missingDependencies: string[]
  score: number
}

interface DataIntegrityValidation {
  isValid: boolean
  balanceSheetBalanced: boolean
  cashFlowReconciled: boolean
  consistencyScore: number
  completenessScore: number
}

interface IndustryAlignmentValidation {
  score: number
  missingStandardMetrics: string[]
  recommendedAdditions: string[]
  benchmarkAlignment: number
}

/**
 * Document Validation Panel
 * Displays comprehensive validation results and allows users to address issues
 */
export function DocumentValidationPanel({ 
  document, 
  validationResults, 
  onValidationComplete, 
  onRegenerate 
}: DocumentValidationPanelProps) {
  const [isRevalidating, setIsRevalidating] = useState(false)
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['overview']))

  // Auto-expand sections with issues
  useEffect(() => {
    const sectionsWithIssues = new Set(['overview'])
    
    if (validationResults.errors.length > 0) {
      sectionsWithIssues.add('errors')
    }
    if (validationResults.warnings.length > 0) {
      sectionsWithIssues.add('warnings')
    }
    if (validationResults.details?.formulaValidation && !validationResults.details.formulaValidation.isValid) {
      sectionsWithIssues.add('formulas')
    }
    
    setExpandedSections(sectionsWithIssues)
  }, [validationResults])

  const toggleSection = (section: string) => {
    const newExpanded = new Set(expandedSections)
    if (newExpanded.has(section)) {
      newExpanded.delete(section)
    } else {
      newExpanded.add(section)
    }
    setExpandedSections(newExpanded)
  }

  const handleRevalidate = async () => {
    setIsRevalidating(true)
    // Simulate revalidation
    await new Promise(resolve => setTimeout(resolve, 2000))
    setIsRevalidating(false)
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'valid':
        return <CheckCircle className="w-5 h-5 text-green-600" />
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-600" />
      case 'error':
        return <XCircle className="w-5 h-5 text-red-600" />
      default:
        return <Info className="w-5 h-5 text-blue-600" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'valid':
        return 'text-green-700 bg-green-50 border-green-200'
      case 'warning':
        return 'text-yellow-700 bg-yellow-50 border-yellow-200'
      case 'error':
        return 'text-red-700 bg-red-50 border-red-200'
      default:
        return 'text-blue-700 bg-blue-50 border-blue-200'
    }
  }

  const canProceed = validationResults.status !== 'error'

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            {getStatusIcon(validationResults.status)}
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                Document Validation
              </h2>
              <p className="text-gray-600">
                {document.title} • {document.metadata.lineItemCount} line items
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <Button 
              variant="outline" 
              onClick={handleRevalidate}
              disabled={isRevalidating}
            >
              {isRevalidating ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Validating...
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Revalidate
                </>
              )}
            </Button>
            
            <Button variant="outline" onClick={onRegenerate}>
              Regenerate Document
            </Button>
          </div>
        </div>

        {/* Overall Status */}
        <div className={`p-4 rounded-lg border ${getStatusColor(validationResults.status)}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              {getStatusIcon(validationResults.status)}
              <div>
                <h3 className="font-medium">
                  {validationResults.status === 'valid' && 'Document is Valid'}
                  {validationResults.status === 'warning' && 'Document has Warnings'}
                  {validationResults.status === 'error' && 'Document has Errors'}
                </h3>
                <p className="text-sm opacity-90">
                  {validationResults.status === 'valid' && 'All validations passed. Ready to proceed.'}
                  {validationResults.status === 'warning' && `${validationResults.warnings.length} warnings found. Review recommended.`}
                  {validationResults.status === 'error' && `${validationResults.errors.length} errors found. Must be fixed before proceeding.`}
                </p>
              </div>
            </div>
            
            {canProceed && (
              <Button onClick={onValidationComplete}>
                Continue
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Validation Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Structure Validation */}
        {validationResults.details?.structureValidation && (
          <Card className="p-6">
            <button
              onClick={() => toggleSection('structure')}
              className="flex items-center justify-between w-full text-left"
            >
              <div className="flex items-center space-x-3">
                <FileText className="w-5 h-5 text-blue-600" />
                <div>
                  <h3 className="font-semibold text-gray-900">Structure Validation</h3>
                  <p className="text-sm text-gray-600">
                    Score: {Math.round(validationResults.details.structureValidation.score * 100)}%
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {validationResults.details.structureValidation.isValid ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-yellow-600" />
                )}
              </div>
            </button>

            {expandedSections.has('structure') && (
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Categories:</span>
                    <span className="ml-2 font-medium">{validationResults.details.structureValidation.totalCategories}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Line Items:</span>
                    <span className="ml-2 font-medium">{validationResults.details.structureValidation.totalLineItems}</span>
                  </div>
                </div>

                {validationResults.details.structureValidation.emptyCategories.length > 0 && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <h4 className="text-sm font-medium text-yellow-800 mb-1">Empty Categories</h4>
                    <ul className="text-sm text-yellow-700 space-y-1">
                      {validationResults.details.structureValidation.emptyCategories.map((category, index) => (
                        <li key={index}>• {category}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </Card>
        )}

        {/* Formula Validation */}
        {validationResults.details?.formulaValidation && (
          <Card className="p-6">
            <button
              onClick={() => toggleSection('formulas')}
              className="flex items-center justify-between w-full text-left"
            >
              <div className="flex items-center space-x-3">
                <Calculator className="w-5 h-5 text-green-600" />
                <div>
                  <h3 className="font-semibold text-gray-900">Formula Validation</h3>
                  <p className="text-sm text-gray-600">
                    {validationResults.details.formulaValidation.validFormulas} of {validationResults.details.formulaValidation.totalFormulas} valid
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {validationResults.details.formulaValidation.isValid ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-600" />
                )}
              </div>
            </button>

            {expandedSections.has('formulas') && (
              <div className="mt-4 space-y-3">
                {validationResults.details.formulaValidation.circularReferences.length > 0 && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                    <h4 className="text-sm font-medium text-red-800 mb-1">Circular References</h4>
                    <ul className="text-sm text-red-700 space-y-1">
                      {validationResults.details.formulaValidation.circularReferences.map((ref, index) => (
                        <li key={index}>• {ref}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {validationResults.details.formulaValidation.missingDependencies.length > 0 && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                    <h4 className="text-sm font-medium text-yellow-800 mb-1">Missing Dependencies</h4>
                    <ul className="text-sm text-yellow-700 space-y-1">
                      {validationResults.details.formulaValidation.missingDependencies.map((dep, index) => (
                        <li key={index}>• {dep}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </Card>
        )}

        {/* Data Integrity */}
        {validationResults.details?.dataIntegrity && (
          <Card className="p-6">
            <button
              onClick={() => toggleSection('integrity')}
              className="flex items-center justify-between w-full text-left"
            >
              <div className="flex items-center space-x-3">
                <TrendingUp className="w-5 h-5 text-purple-600" />
                <div>
                  <h3 className="font-semibold text-gray-900">Data Integrity</h3>
                  <p className="text-sm text-gray-600">
                    Consistency: {Math.round(validationResults.details.dataIntegrity.consistencyScore * 100)}%
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                {validationResults.details.dataIntegrity.isValid ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-yellow-600" />
                )}
              </div>
            </button>

            {expandedSections.has('integrity') && (
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-1 gap-3">
                  <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <span className="text-sm text-gray-600">Balance Sheet Balanced</span>
                    {validationResults.details.dataIntegrity.balanceSheetBalanced ? (
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-600" />
                    )}
                  </div>
                  <div className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <span className="text-sm text-gray-600">Cash Flow Reconciled</span>
                    {validationResults.details.dataIntegrity.cashFlowReconciled ? (
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-600" />
                    )}
                  </div>
                </div>
              </div>
            )}
          </Card>
        )}

        {/* Industry Alignment */}
        {validationResults.details?.industryAlignment && (
          <Card className="p-6">
            <button
              onClick={() => toggleSection('industry')}
              className="flex items-center justify-between w-full text-left"
            >
              <div className="flex items-center space-x-3">
                <TrendingUp className="w-5 h-5 text-indigo-600" />
                <div>
                  <h3 className="font-semibold text-gray-900">Industry Alignment</h3>
                  <p className="text-sm text-gray-600">
                    Score: {Math.round(validationResults.details.industryAlignment.score * 100)}%
                  </p>
                </div>
              </div>
            </button>

            {expandedSections.has('industry') && (
              <div className="mt-4 space-y-3">
                {validationResults.details.industryAlignment.missingStandardMetrics.length > 0 && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <h4 className="text-sm font-medium text-blue-800 mb-1">Missing Standard Metrics</h4>
                    <ul className="text-sm text-blue-700 space-y-1">
                      {validationResults.details.industryAlignment.missingStandardMetrics.map((metric, index) => (
                        <li key={index}>• {metric}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {validationResults.details.industryAlignment.recommendedAdditions.length > 0 && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <h4 className="text-sm font-medium text-green-800 mb-1">Recommended Additions</h4>
                    <ul className="text-sm text-green-700 space-y-1">
                      {validationResults.details.industryAlignment.recommendedAdditions.map((addition, index) => (
                        <li key={index}>• {addition}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </Card>
        )}
      </div>

      {/* Errors */}
      {validationResults.errors.length > 0 && (
        <Card className="p-6">
          <div className="flex items-center space-x-3 mb-4">
            <XCircle className="w-5 h-5 text-red-600" />
            <h3 className="font-semibold text-gray-900">
              Errors ({validationResults.errors.length})
            </h3>
          </div>
          <div className="space-y-2">
            {validationResults.errors.map((error, index) => (
              <div key={index} className="flex items-start space-x-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                <XCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-red-700">{error}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Warnings */}
      {validationResults.warnings.length > 0 && (
        <Card className="p-6">
          <div className="flex items-center space-x-3 mb-4">
            <AlertTriangle className="w-5 h-5 text-yellow-600" />
            <h3 className="font-semibold text-gray-900">
              Warnings ({validationResults.warnings.length})
            </h3>
          </div>
          <div className="space-y-2">
            {validationResults.warnings.map((warning, index) => (
              <div key={index} className="flex items-start space-x-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <AlertTriangle className="w-4 h-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-yellow-700">{warning}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Suggestions */}
      {validationResults.suggestions.length > 0 && (
        <Card className="p-6">
          <div className="flex items-center space-x-3 mb-4">
            <Lightbulb className="w-5 h-5 text-blue-600" />
            <h3 className="font-semibold text-gray-900">
              Suggestions ({validationResults.suggestions.length})
            </h3>
          </div>
          <div className="space-y-2">
            {validationResults.suggestions.map((suggestion, index) => (
              <div key={index} className="flex items-start space-x-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <Lightbulb className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-blue-700">{suggestion}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Action Buttons */}
      <Card className="p-6">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600">
            {canProceed 
              ? 'Document validation complete. You can proceed to customization.'
              : 'Please fix the errors above before proceeding.'
            }
          </div>
          
          <div className="flex items-center space-x-3">
            <Button variant="outline" onClick={onRegenerate}>
              Regenerate Document
            </Button>
            
            <Button 
              onClick={onValidationComplete}
              disabled={!canProceed}
            >
              {canProceed ? 'Continue to Customization' : 'Fix Errors First'}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}