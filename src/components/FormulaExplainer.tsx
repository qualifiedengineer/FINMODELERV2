import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Calculator, 
  Eye, 
  BookOpen, 
  TrendingUp, 
  AlertCircle, 
  CheckCircle,
  Copy,
  ExternalLink,
  Lightbulb,
  Target
} from 'lucide-react'
import { FormulaResult, CalculationStep } from '@/types/financial'
import { FormulaEngine } from '@/lib/formulaEngine'
import { useToast } from '@/hooks/use-toast'

interface FormulaExplainerProps {
  formula: string
  lineItemName: string
  periodId: string
  context: Record<string, number>
  onClose?: () => void
}

interface AIExplanation {
  plainEnglish: string
  stepByStep: string[]
  example: {
    description: string
    inputs: Record<string, number>
    formula: string
    result: number
    steps: string[]
    explanation: string
  }
  assumptions: string[]
  limitations: string[]
  confidence: number
  relatedConcepts: string[]
}

export function FormulaExplainer({ 
  formula, 
  lineItemName, 
  periodId, 
  context, 
  onClose 
}: FormulaExplainerProps) {
  const { toast } = useToast()
  const [calculationResult, setCalculationResult] = useState<FormulaResult | null>(null)
  const [aiExplanation, setAiExplanation] = useState<AIExplanation | null>(null)
  const [isLoadingAI, setIsLoadingAI] = useState(false)
  const [selectedStep, setSelectedStep] = useState<number | null>(null)
  const [formulaEngine] = useState(() => new FormulaEngine())

  // Calculate the formula
  useEffect(() => {
    // Set up context data in formula engine
    Object.entries(context).forEach(([key, value]) => {
      formulaEngine.setData(key, periodId, value)
    })

    const result = formulaEngine.calculateFormula(formula, lineItemName, periodId, context)
    setCalculationResult(result)
  }, [formula, lineItemName, periodId, context, formulaEngine])

  // Fetch AI explanation
  useEffect(() => {
    const fetchAIExplanation = async () => {
      setIsLoadingAI(true)
      try {
        const response = await fetch('/api/analysis/explain-formula', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            formula,
            context: {
              lineItemName,
              periodId,
              variables: context,
              calculationResult
            }
          })
        })

        if (response.ok) {
          const explanation = await response.json()
          setAiExplanation(explanation)
        }
      } catch (error) {
        console.error('Failed to fetch AI explanation:', error)
      } finally {
        setIsLoadingAI(false)
      }
    }

    if (calculationResult) {
      fetchAIExplanation()
    }
  }, [formula, lineItemName, periodId, context, calculationResult])

  const copyFormula = () => {
    navigator.clipboard.writeText(formula)
    toast({
      title: "Formula Copied",
      description: "The formula has been copied to your clipboard"
    })
  }

  const copyResult = () => {
    if (calculationResult) {
      navigator.clipboard.writeText(calculationResult.value.toString())
      toast({
        title: "Result Copied",
        description: "The calculation result has been copied to your clipboard"
      })
    }
  }

  if (!calculationResult) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span className="ml-2">Calculating...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                Formula Explanation
              </CardTitle>
              <CardDescription>
                Understanding the calculation for {lineItemName}
              </CardDescription>
            </div>
            {onClose && (
              <Button variant="outline" size="sm" onClick={onClose}>
                Close
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent>
          {/* Formula and Result Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <h4 className="font-semibold">Formula</h4>
                <Button variant="ghost" size="sm" onClick={copyFormula}>
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
              <div className="p-3 bg-muted rounded-lg font-mono text-sm">
                {formula}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2 mb-2">
                <h4 className="font-semibold">Result</h4>
                <Button variant="ghost" size="sm" onClick={copyResult}>
                  <Copy className="h-3 w-3" />
                </Button>
                {calculationResult.isValid ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-red-500" />
                )}
              </div>
              <div className={`p-3 rounded-lg font-mono text-lg font-bold ${
                calculationResult.isValid 
                  ? 'bg-green-50 text-green-700' 
                  : 'bg-red-50 text-red-700'
              }`}>
                {calculationResult.isValid 
                  ? formatNumber(calculationResult.value)
                  : 'Error'
                }
              </div>
            </div>
          </div>

          {/* Status Indicators */}
          <div className="flex gap-2 mb-4">
            <Badge variant={calculationResult.isValid ? 'default' : 'destructive'}>
              {calculationResult.isValid ? 'Valid' : 'Invalid'}
            </Badge>
            {calculationResult.dependencies.length > 0 && (
              <Badge variant="outline">
                {calculationResult.dependencies.length} dependencies
              </Badge>
            )}
            {calculationResult.warnings.length > 0 && (
              <Badge variant="secondary">
                {calculationResult.warnings.length} warnings
              </Badge>
            )}
          </div>

          {/* Errors */}
          {calculationResult.errors.length > 0 && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg mb-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="h-4 w-4 text-red-500" />
                <h4 className="font-semibold text-red-700">Calculation Errors</h4>
              </div>
              <ul className="text-sm text-red-600 space-y-1">
                {calculationResult.errors.map((error, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="text-red-400 mt-1">•</span>
                    {error}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Warnings */}
          {calculationResult.warnings.length > 0 && (
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg mb-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="h-4 w-4 text-yellow-500" />
                <h4 className="font-semibold text-yellow-700">Warnings</h4>
              </div>
              <ul className="text-sm text-yellow-600 space-y-1">
                {calculationResult.warnings.map((warning, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="text-yellow-400 mt-1">•</span>
                    {warning}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detailed Explanation Tabs */}
      <Card>
        <CardContent className="p-0">
          <Tabs defaultValue="steps" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="steps" className="flex items-center gap-2">
                <Calculator className="h-4 w-4" />
                Steps
              </TabsTrigger>
              <TabsTrigger value="explanation" className="flex items-center gap-2">
                <BookOpen className="h-4 w-4" />
                AI Explanation
              </TabsTrigger>
              <TabsTrigger value="dependencies" className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Dependencies
              </TabsTrigger>
              <TabsTrigger value="examples" className="flex items-center gap-2">
                <Lightbulb className="h-4 w-4" />
                Examples
              </TabsTrigger>
            </TabsList>

            {/* Calculation Steps */}
            <TabsContent value="steps" className="p-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Step-by-Step Calculation</h3>
                
                {calculationResult.steps.length === 0 ? (
                  <p className="text-muted-foreground">No calculation steps available</p>
                ) : (
                  <div className="space-y-3">
                    {calculationResult.steps.map((step, index) => (
                      <Card 
                        key={index}
                        className={`cursor-pointer transition-all ${
                          selectedStep === index ? 'ring-2 ring-primary' : 'hover:shadow-md'
                        }`}
                        onClick={() => setSelectedStep(selectedStep === index ? null : index)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <Badge variant="outline" className="text-xs">
                                Step {index + 1}
                              </Badge>
                              <span className="font-medium">{step.description}</span>
                            </div>
                            <div className="font-mono text-sm bg-muted px-2 py-1 rounded">
                              {formatNumber(step.result)}
                            </div>
                          </div>
                          
                          {selectedStep === index && (
                            <div className="mt-4 pt-4 border-t space-y-3">
                              <div>
                                <h5 className="font-medium mb-2">Formula:</h5>
                                <div className="p-2 bg-muted rounded font-mono text-sm">
                                  {step.formula}
                                </div>
                              </div>
                              
                              <div>
                                <h5 className="font-medium mb-2">Inputs:</h5>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                  {Object.entries(step.inputs).map(([key, value]) => (
                                    <div key={key} className="p-2 bg-muted rounded text-sm">
                                      <div className="font-medium">{key}</div>
                                      <div className="font-mono">{formatNumber(value)}</div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            {/* AI Explanation */}
            <TabsContent value="explanation" className="p-6">
              <div className="space-y-6">
                <h3 className="text-lg font-semibold">AI-Powered Explanation</h3>
                
                {isLoadingAI ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    <span className="ml-2">Generating explanation...</span>
                  </div>
                ) : aiExplanation ? (
                  <div className="space-y-6">
                    {/* Plain English Explanation */}
                    <div>
                      <h4 className="font-semibold mb-3 flex items-center gap-2">
                        <BookOpen className="h-4 w-4" />
                        Plain English Explanation
                      </h4>
                      <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                        <p className="text-blue-800">{aiExplanation.plainEnglish}</p>
                      </div>
                    </div>

                    {/* Step-by-Step Breakdown */}
                    <div>
                      <h4 className="font-semibold mb-3">Step-by-Step Breakdown</h4>
                      <ol className="space-y-2">
                        {aiExplanation.stepByStep.map((step, index) => (
                          <li key={index} className="flex items-start gap-3">
                            <Badge variant="outline" className="text-xs mt-1">
                              {index + 1}
                            </Badge>
                            <span className="flex-1">{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>

                    {/* Assumptions */}
                    {aiExplanation.assumptions.length > 0 && (
                      <div>
                        <h4 className="font-semibold mb-3 flex items-center gap-2">
                          <Target className="h-4 w-4" />
                          Key Assumptions
                        </h4>
                        <ul className="space-y-2">
                          {aiExplanation.assumptions.map((assumption, index) => (
                            <li key={index} className="flex items-start gap-2">
                              <span className="text-muted-foreground mt-1">•</span>
                              <span>{assumption}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Limitations */}
                    {aiExplanation.limitations.length > 0 && (
                      <div>
                        <h4 className="font-semibold mb-3 flex items-center gap-2">
                          <AlertCircle className="h-4 w-4" />
                          Limitations & Considerations
                        </h4>
                        <ul className="space-y-2">
                          {aiExplanation.limitations.map((limitation, index) => (
                            <li key={index} className="flex items-start gap-2">
                              <span className="text-muted-foreground mt-1">•</span>
                              <span>{limitation}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Related Concepts */}
                    {aiExplanation.relatedConcepts.length > 0 && (
                      <div>
                        <h4 className="font-semibold mb-3">Related Financial Concepts</h4>
                        <div className="flex flex-wrap gap-2">
                          {aiExplanation.relatedConcepts.map((concept, index) => (
                            <Badge key={index} variant="secondary" className="cursor-pointer">
                              {concept}
                              <ExternalLink className="h-3 w-3 ml-1" />
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Confidence Score */}
                    <div className="p-4 bg-muted rounded-lg">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">AI Confidence Score</span>
                        <div className="flex items-center gap-2">
                          <div className="w-32 bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-primary h-2 rounded-full transition-all"
                              style={{ width: `${aiExplanation.confidence * 100}%` }}
                            />
                          </div>
                          <span className="text-sm font-mono">
                            {Math.round(aiExplanation.confidence * 100)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>AI explanation unavailable</p>
                    <p className="text-sm">Check your AI service connection</p>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Dependencies */}
            <TabsContent value="dependencies" className="p-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Formula Dependencies</h3>
                
                {calculationResult.dependencies.length === 0 ? (
                  <p className="text-muted-foreground">This formula has no dependencies</p>
                ) : (
                  <div className="space-y-3">
                    {calculationResult.dependencies.map((dependency, index) => (
                      <Card key={index}>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <Badge variant="outline">{dependency}</Badge>
                              <span className="font-medium">
                                {context[dependency] !== undefined 
                                  ? formatNumber(context[dependency])
                                  : 'Not available'
                                }
                              </span>
                            </div>
                            {context[dependency] === undefined && (
                              <AlertCircle className="h-4 w-4 text-red-500" />
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Examples */}
            <TabsContent value="examples" className="p-6">
              <div className="space-y-6">
                <h3 className="text-lg font-semibold">Worked Examples</h3>
                
                {aiExplanation?.example ? (
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-semibold mb-2">Example Scenario</h4>
                      <p className="text-muted-foreground mb-4">
                        {aiExplanation.example.description}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base">Example Inputs</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            {Object.entries(aiExplanation.example.inputs).map(([key, value]) => (
                              <div key={key} className="flex justify-between">
                                <span className="font-medium">{key}:</span>
                                <span className="font-mono">{formatNumber(value)}</span>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader>
                          <CardTitle className="text-base">Example Result</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="text-center">
                            <div className="text-2xl font-bold text-primary mb-2">
                              {formatNumber(aiExplanation.example.result)}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              Final Result
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    <div>
                      <h4 className="font-semibold mb-3">Calculation Steps</h4>
                      <ol className="space-y-2">
                        {aiExplanation.example.steps.map((step, index) => (
                          <li key={index} className="flex items-start gap-3">
                            <Badge variant="outline" className="text-xs mt-1">
                              {index + 1}
                            </Badge>
                            <span className="flex-1">{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>

                    <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <h5 className="font-semibold mb-2">Explanation</h5>
                      <p className="text-blue-800">{aiExplanation.example.explanation}</p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Lightbulb className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No examples available</p>
                    <p className="text-sm">Examples will be generated by AI when available</p>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}

// Utility function to format numbers
function formatNumber(value: number): string {
  if (Math.abs(value) >= 1000000) {
    return `${(value / 1000000).toFixed(2)}M`
  } else if (Math.abs(value) >= 1000) {
    return `${(value / 1000).toFixed(2)}K`
  } else {
    return value.toLocaleString(undefined, { 
      minimumFractionDigits: 0, 
      maximumFractionDigits: 2 
    })
  }
}