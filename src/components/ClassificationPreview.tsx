import React, { useState, useEffect } from 'react'
import { 
  CheckCircle, 
  AlertTriangle, 
  ThumbsUp, 
  ThumbsDown, 
  Edit3,
  Info,
  TrendingUp,
  Building,
  Clock,
  BarChart3,
  Target,
  Users,
  AlertCircle,
  Lightbulb
} from 'lucide-react'
import { ClassificationResult, DocumentClassificationService } from '../services/DocumentClassificationService'
import { OllamaService } from '../services/OllamaService'
import { Button } from './ui/button'
import { Card } from './ui/card'

interface ClassificationPreviewProps {
  classification: ClassificationResult
  originalPrompt?: string
  onFeedback?: (feedback: ClassificationFeedback) => void
  onEdit?: () => void
  onProceed?: () => void
  onCancel?: () => void
  showDetailedAnalysis?: boolean
}

interface ClassificationFeedback {
  isAccurate: boolean
  correctDocumentType?: string
  correctIndustry?: string
  correctComplexity?: string
  comments?: string
}

/**
 * Preview component showing AI classification results with user feedback options
 */
export function ClassificationPreview({
  classification,
  originalPrompt,
  onFeedback,
  onEdit,
  onProceed,
  onCancel,
  showDetailedAnalysis = false
}: ClassificationPreviewProps) {
  const [showFeedback, setShowFeedback] = useState(false)
  const [feedback, setFeedback] = useState<Partial<ClassificationFeedback>>({})
  const [confidenceBreakdown, setConfidenceBreakdown] = useState<any>(null)
  const [validationResult, setValidationResult] = useState<any>(null)
  const [classificationService] = useState(() => new DocumentClassificationService(new OllamaService()))

  // Load detailed analysis when component mounts
  useEffect(() => {
    if (showDetailedAnalysis) {
      loadDetailedAnalysis()
    }
  }, [classification, showDetailedAnalysis])

  const loadDetailedAnalysis = async () => {
    try {
      // Get confidence breakdown
      const breakdown = classificationService.getConfidenceBreakdown(classification)
      setConfidenceBreakdown(breakdown)

      // Validate classification via backend
      const validation = await classificationService.validateClassificationViaBackend(classification)
      setValidationResult(validation)
    } catch (error) {
      console.error('Failed to load detailed analysis:', error)
    }
  }

  // Get confidence color based on score
  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600 bg-green-100'
    if (confidence >= 0.6) return 'text-yellow-600 bg-yellow-100'
    return 'text-red-600 bg-red-100'
  }

  // Get confidence label
  const getConfidenceLabel = (confidence: number) => {
    if (confidence >= 0.8) return 'High Confidence'
    if (confidence >= 0.6) return 'Medium Confidence'
    return 'Low Confidence'
  }

  // Handle feedback submission
  const handleFeedbackSubmit = async () => {
    const feedbackData = {
      isAccurate: feedback.isAccurate || false,
      correctDocumentType: feedback.correctDocumentType,
      correctIndustry: feedback.correctIndustry,
      correctComplexity: feedback.correctComplexity,
      comments: feedback.comments
    }

    if (onFeedback) {
      onFeedback(feedbackData)
    }

    // Also submit to enhanced feedback system
    if (originalPrompt) {
      try {
        await classificationService.recordFeedbackEnhanced(
          originalPrompt,
          classification,
          feedbackData
        )
      } catch (error) {
        console.error('Failed to record enhanced feedback:', error)
      }
    }

    setShowFeedback(false)
  }

  return (
    <div className="space-y-6">
      {/* Classification Results */}
      <Card className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`
              p-2 rounded-full
              ${classification.confidence >= 0.8 ? 'bg-green-100' :
                classification.confidence >= 0.6 ? 'bg-yellow-100' : 'bg-red-100'}
            `}>
              {classification.confidence >= 0.6 ? (
                <CheckCircle className={`w-5 h-5 ${
                  classification.confidence >= 0.8 ? 'text-green-600' : 'text-yellow-600'
                }`} />
              ) : (
                <AlertTriangle className="w-5 h-5 text-red-600" />
              )}
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Document Identified
              </h3>
              <p className="text-sm text-gray-600">
                AI analysis of your request
              </p>
            </div>
          </div>
          
          <div className={`
            px-3 py-1 rounded-full text-sm font-medium
            ${getConfidenceColor(classification.confidence)}
          `}>
            {Math.round(classification.confidence * 100)}% {getConfidenceLabel(classification.confidence)}
          </div>
        </div>

        {/* Main Classification Info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Document Type</span>
            </div>
            <p className="text-lg font-semibold text-gray-900">
              {classification.title}
            </p>
            <p className="text-sm text-gray-600">
              {classification.description}
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Building className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Industry</span>
            </div>
            <p className="text-lg font-semibold text-gray-900 capitalize">
              {classification.industry.replace('-', ' ')}
            </p>
            {classification.extractedContext.businessType && (
              <p className="text-sm text-gray-600">
                {classification.extractedContext.businessType}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Complexity</span>
            </div>
            <p className="text-lg font-semibold text-gray-900 capitalize">
              {classification.complexity}
            </p>
            {classification.extractedContext.timeframe && (
              <p className="text-sm text-gray-600">
                {classification.extractedContext.timeframe}
              </p>
            )}
          </div>
        </div>

        {/* Extracted Context */}
        {(classification.extractedContext.keyMetrics?.length || 
          classification.extractedContext.objectives?.length) && (
          <div className="border-t pt-4 space-y-4">
            {classification.extractedContext.keyMetrics?.length && (
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-2">Key Metrics Identified</h4>
                <div className="flex flex-wrap gap-2">
                  {classification.extractedContext.keyMetrics.map((metric, index) => (
                    <span
                      key={index}
                      className="px-2 py-1 bg-blue-100 text-blue-800 rounded-md text-sm"
                    >
                      {metric}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {classification.extractedContext.objectives?.length && (
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-2">Objectives</h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  {classification.extractedContext.objectives.map((objective, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-blue-500 mt-1">•</span>
                      {objective}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Detailed Confidence Analysis */}
      {showDetailedAnalysis && confidenceBreakdown && (
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            <h4 className="font-semibold text-gray-900">Confidence Analysis</h4>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {Math.round(confidenceBreakdown.factors.documentTypeConfidence * 100)}%
              </div>
              <div className="text-sm text-gray-600">Document Type</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {Math.round(confidenceBreakdown.factors.industryConfidence * 100)}%
              </div>
              <div className="text-sm text-gray-600">Industry</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {Math.round(confidenceBreakdown.factors.complexityConfidence * 100)}%
              </div>
              <div className="text-sm text-gray-600">Complexity</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {Math.round(confidenceBreakdown.factors.contextCompleteness * 100)}%
              </div>
              <div className="text-sm text-gray-600">Context</div>
            </div>
          </div>

          {confidenceBreakdown.recommendations.length > 0 && (
            <div className="border-t pt-4">
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="w-4 h-4 text-yellow-600" />
                <span className="text-sm font-medium text-gray-700">Recommendations</span>
              </div>
              <ul className="text-sm text-gray-600 space-y-1">
                {confidenceBreakdown.recommendations.map((rec: string, index: number) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="text-yellow-600 mt-1">•</span>
                    {rec}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      )}

      {/* Validation Results */}
      {showDetailedAnalysis && validationResult && (
        <Card className={`p-4 ${validationResult.isValid ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
          <div className="flex items-start gap-3">
            {validationResult.isValid ? (
              <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
            )}
            <div className="space-y-2">
              <h4 className={`font-medium ${validationResult.isValid ? 'text-green-900' : 'text-red-900'}`}>
                Classification {validationResult.isValid ? 'Validated' : 'Issues Found'}
              </h4>
              
              {validationResult.issues && validationResult.issues.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-red-800 mb-1">Issues:</p>
                  <ul className="text-sm text-red-700 space-y-1">
                    {validationResult.issues.map((issue: string, index: number) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-red-600 mt-1">•</span>
                        {issue}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {validationResult.suggestions && validationResult.suggestions.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-1">Suggestions:</p>
                  <ul className="text-sm text-gray-600 space-y-1">
                    {validationResult.suggestions.map((suggestion: string, index: number) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-blue-600 mt-1">•</span>
                        {suggestion}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex items-center gap-4 text-sm text-gray-600">
                <span>Completeness: {Math.round((validationResult.completeness || 0) * 100)}%</span>
                <span>Confidence: {Math.round(validationResult.confidence * 100)}%</span>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Suggestions for Improvement */}
      {classification.suggestedImprovements.length > 0 && (
        <Card className="p-4 bg-amber-50 border-amber-200">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-amber-600 mt-0.5" />
            <div className="space-y-2">
              <h4 className="font-medium text-amber-900">Suggestions to Improve Results</h4>
              <ul className="text-sm text-amber-800 space-y-1">
                {classification.suggestedImprovements.map((suggestion, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="text-amber-600 mt-1">•</span>
                    {suggestion}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFeedback(!showFeedback)}
          >
            <ThumbsUp className="w-4 h-4 mr-2" />
            Provide Feedback
          </Button>
          
          {onEdit && (
            <Button variant="outline" size="sm" onClick={onEdit}>
              <Edit3 className="w-4 h-4 mr-2" />
              Edit Request
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {onCancel && (
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          )}
          
          {onProceed && (
            <Button 
              onClick={onProceed}
              className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            >
              Generate Document
            </Button>
          )}
        </div>
      </div>

      {/* Feedback Form */}
      {showFeedback && (
        <Card className="p-4 bg-gray-50">
          <h4 className="font-medium text-gray-900 mb-4">Help Improve Classification</h4>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Is this classification accurate?
              </label>
              <div className="flex gap-4">
                <button
                  onClick={() => setFeedback({ ...feedback, isAccurate: true })}
                  className={`
                    flex items-center gap-2 px-3 py-2 rounded-md border transition-colors
                    ${feedback.isAccurate === true 
                      ? 'bg-green-100 border-green-300 text-green-800' 
                      : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'}
                  `}
                >
                  <ThumbsUp className="w-4 h-4" />
                  Yes, accurate
                </button>
                <button
                  onClick={() => setFeedback({ ...feedback, isAccurate: false })}
                  className={`
                    flex items-center gap-2 px-3 py-2 rounded-md border transition-colors
                    ${feedback.isAccurate === false 
                      ? 'bg-red-100 border-red-300 text-red-800' 
                      : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'}
                  `}
                >
                  <ThumbsDown className="w-4 h-4" />
                  No, incorrect
                </button>
              </div>
            </div>

            {feedback.isAccurate === false && (
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">
                    What should the document type be?
                  </label>
                  <input
                    type="text"
                    value={feedback.correctDocumentType || ''}
                    onChange={(e) => setFeedback({ ...feedback, correctDocumentType: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., Break-even Analysis"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">
                    What should the industry be?
                  </label>
                  <input
                    type="text"
                    value={feedback.correctIndustry || ''}
                    onChange={(e) => setFeedback({ ...feedback, correctIndustry: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="e.g., Manufacturing"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">
                Additional comments (optional)
              </label>
              <textarea
                value={feedback.comments || ''}
                onChange={(e) => setFeedback({ ...feedback, comments: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={3}
                placeholder="Any additional feedback to help improve our AI..."
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowFeedback(false)}>
                Cancel
              </Button>
              <Button onClick={handleFeedbackSubmit}>
                Submit Feedback
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}