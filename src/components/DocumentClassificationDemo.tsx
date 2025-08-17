import React, { useState } from 'react'
import { 
  FileText, 
  Sparkles, 
  Send, 
  RotateCcw,
  TrendingUp,
  Building,
  Clock,
  Target,
  Users,
  AlertCircle,
  CheckCircle
} from 'lucide-react'
import { DocumentClassificationService, DocumentRequest, ClassificationResult } from '../services/DocumentClassificationService'
import { OllamaService } from '../services/OllamaService'
import { ClassificationPreview } from './ClassificationPreview'
import { Button } from './ui/button'
import { Card } from './ui/card'

/**
 * Demo component showcasing the Document Classification System
 */
export function DocumentClassificationDemo() {
  const [prompt, setPrompt] = useState('')
  const [classification, setClassification] = useState<ClassificationResult | null>(null)
  const [isClassifying, setIsClassifying] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showDetailedAnalysis, setShowDetailedAnalysis] = useState(false)
  
  const [classificationService] = useState(() => 
    new DocumentClassificationService(new OllamaService())
  )

  // Example prompts for demonstration
  const examplePrompts = [
    {
      title: 'SaaS Profitability Analysis',
      prompt: 'I need a comprehensive profitability analysis for my SaaS business including MRR, customer acquisition costs, churn rates, and lifetime value calculations over the next 12 months',
      category: 'SaaS Business'
    },
    {
      title: 'Manufacturing Break-Even',
      prompt: 'Help me calculate the break-even point for my new manufacturing product line with fixed costs of $500K and variable costs per unit',
      category: 'Manufacturing'
    },
    {
      title: 'Healthcare Cash Flow',
      prompt: 'Create a cash flow forecast for my medical clinic focusing on patient volume, insurance reimbursements, and operational expenses',
      category: 'Healthcare'
    },
    {
      title: 'Tech Startup ROI',
      prompt: 'I need an ROI analysis for our technology startup investment including NPV, IRR calculations, and sensitivity analysis for different growth scenarios',
      category: 'Technology'
    },
    {
      title: 'Retail Budget Variance',
      prompt: 'Analyze budget vs actual performance for my retail chain with variance analysis by store location and product category',
      category: 'Retail'
    }
  ]

  const handleClassify = async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt to classify')
      return
    }

    setIsClassifying(true)
    setError(null)
    setClassification(null)

    try {
      const request: DocumentRequest = {
        prompt: prompt.trim(),
        context: {
          timeframe: 'monthly' // Default context
        }
      }

      const result = await classificationService.classifyRequest(request)
      setClassification(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Classification failed')
    } finally {
      setIsClassifying(false)
    }
  }

  const handleExampleClick = (examplePrompt: string) => {
    setPrompt(examplePrompt)
    setClassification(null)
    setError(null)
  }

  const handleReset = () => {
    setPrompt('')
    setClassification(null)
    setError(null)
    setShowDetailedAnalysis(false)
  }

  const handleFeedback = (feedback: any) => {
    console.log('Feedback received:', feedback)
    // In a real implementation, this would be handled by the classification service
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <div className="flex items-center justify-center gap-3">
          <div className="p-3 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">
            AI Document Classification System
          </h1>
        </div>
        <p className="text-lg text-gray-600 max-w-3xl mx-auto">
          Intelligent classification of financial document requests using AI-powered analysis. 
          Automatically identifies document types, industries, complexity levels, and provides 
          actionable suggestions for improvement.
        </p>
      </div>

      {/* Input Section */}
      <Card className="p-6">
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-4">
            <FileText className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-semibold text-gray-900">
              Describe Your Financial Analysis Needs
            </h2>
          </div>

          <div className="space-y-3">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe what kind of financial analysis or document you need. Be as specific as possible about your industry, timeframe, and objectives..."
              className="w-full h-32 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              disabled={isClassifying}
            />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Button
                  onClick={handleClassify}
                  disabled={isClassifying || !prompt.trim()}
                  className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
                >
                  {isClassifying ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Classifying...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Classify Document
                    </>
                  )}
                </Button>

                <Button variant="outline" onClick={handleReset}>
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Reset
                </Button>
              </div>

              {classification && (
                <Button
                  variant="outline"
                  onClick={() => setShowDetailedAnalysis(!showDetailedAnalysis)}
                >
                  {showDetailedAnalysis ? 'Hide' : 'Show'} Detailed Analysis
                </Button>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Example Prompts */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Try These Example Prompts
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {examplePrompts.map((example, index) => (
            <div
              key={index}
              onClick={() => handleExampleClick(example.prompt)}
              className="p-4 border border-gray-200 rounded-lg cursor-pointer hover:border-blue-300 hover:bg-blue-50 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-gray-900 text-sm">
                  {example.title}
                </h4>
                <span className="text-xs text-blue-600 bg-blue-100 px-2 py-1 rounded">
                  {example.category}
                </span>
              </div>
              <p className="text-sm text-gray-600 line-clamp-3">
                {example.prompt}
              </p>
            </div>
          ))}
        </div>
      </Card>

      {/* Error Display */}
      {error && (
        <Card className="p-4 bg-red-50 border-red-200">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <div>
              <h4 className="font-medium text-red-900">Classification Error</h4>
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        </Card>
      )}

      {/* Classification Results */}
      {classification && (
        <div className="space-y-6">
          <ClassificationPreview
            classification={classification}
            originalPrompt={prompt}
            onFeedback={handleFeedback}
            onEdit={() => {
              // Focus back on the input
              const textarea = document.querySelector('textarea')
              textarea?.focus()
            }}
            onProceed={() => {
              alert('In a real implementation, this would generate the document structure!')
            }}
            showDetailedAnalysis={showDetailedAnalysis}
          />

          {/* Classification Summary Stats */}
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Classification Summary
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="flex items-center justify-center w-12 h-12 bg-blue-100 rounded-full mx-auto mb-2">
                  <TrendingUp className="w-6 h-6 text-blue-600" />
                </div>
                <div className="text-sm font-medium text-gray-900">Document Type</div>
                <div className="text-xs text-gray-600 capitalize">
                  {classification.documentType.replace('-', ' ')}
                </div>
              </div>

              <div className="text-center">
                <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-full mx-auto mb-2">
                  <Building className="w-6 h-6 text-green-600" />
                </div>
                <div className="text-sm font-medium text-gray-900">Industry</div>
                <div className="text-xs text-gray-600 capitalize">
                  {classification.industry.replace('-', ' ')}
                </div>
              </div>

              <div className="text-center">
                <div className="flex items-center justify-center w-12 h-12 bg-purple-100 rounded-full mx-auto mb-2">
                  <Clock className="w-6 h-6 text-purple-600" />
                </div>
                <div className="text-sm font-medium text-gray-900">Complexity</div>
                <div className="text-xs text-gray-600 capitalize">
                  {classification.complexity}
                </div>
              </div>

              <div className="text-center">
                <div className="flex items-center justify-center w-12 h-12 bg-orange-100 rounded-full mx-auto mb-2">
                  {classification.confidence >= 0.8 ? (
                    <CheckCircle className="w-6 h-6 text-green-600" />
                  ) : classification.confidence >= 0.6 ? (
                    <Target className="w-6 h-6 text-orange-600" />
                  ) : (
                    <AlertCircle className="w-6 h-6 text-red-600" />
                  )}
                </div>
                <div className="text-sm font-medium text-gray-900">Confidence</div>
                <div className="text-xs text-gray-600">
                  {Math.round(classification.confidence * 100)}%
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Features Overview */}
      <Card className="p-6 bg-gradient-to-r from-blue-50 to-purple-50">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          System Features
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h4 className="font-medium text-gray-900">AI-Powered Classification</h4>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Automatic document type identification</li>
              <li>• Industry-specific context extraction</li>
              <li>• Complexity level determination</li>
              <li>• Confidence scoring with detailed breakdown</li>
            </ul>
          </div>
          <div className="space-y-3">
            <h4 className="font-medium text-gray-900">Smart Feedback System</h4>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• User feedback collection and learning</li>
              <li>• Classification accuracy improvement</li>
              <li>• Personalized suggestions</li>
              <li>• Fallback mechanisms for reliability</li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  )
}