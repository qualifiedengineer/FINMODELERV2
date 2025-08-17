import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { useDispatch } from 'react-redux'
import { setModelConfig } from '@/store/slices/financialModelSlice'
import { ArrowLeft, ArrowRight, Calendar, Info, Sparkles } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { ValidationUtils } from '@/lib/validation'
import { STATEMENT_TEMPLATES } from '@/data/statementTemplates'
import type { ModelConfig, TimePeriod, FinancialModel } from '@/types/financial'

interface ModelConfigurationWizardProps {
  onComplete: () => void
  onCancel: () => void
}

export function ModelConfigurationWizard({ onComplete, onCancel }: ModelConfigurationWizardProps) {
  const dispatch = useDispatch()
  const { toast } = useToast()
  const [step, setStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [aiSuggestions, setAiSuggestions] = useState<string[]>([])
  const [config, setConfig] = useState<Partial<ModelConfig>>({
    name: '',
    description: '',
    timePeriod: undefined,
    outputType: undefined,
    periods: [],
  })

  const timePeriodOptions = [
    { 
      value: 'YoY', 
      label: 'Year-over-Year', 
      description: 'Compare annual periods',
      icon: '📅',
      defaultPeriods: 3,
      periodLength: 'year'
    },
    { 
      value: 'QoQ', 
      label: 'Quarter-over-Quarter', 
      description: 'Compare quarterly periods',
      icon: '📊',
      defaultPeriods: 8,
      periodLength: 'quarter'
    },
    { 
      value: 'MoM', 
      label: 'Month-over-Month', 
      description: 'Compare monthly periods',
      icon: '📈',
      defaultPeriods: 12,
      periodLength: 'month'
    },
    { 
      value: 'WoW', 
      label: 'Week-over-Week', 
      description: 'Compare weekly periods',
      icon: '⚡',
      defaultPeriods: 26,
      periodLength: 'week'
    },
  ]

  const outputTypeOptions = Object.entries(STATEMENT_TEMPLATES).map(([key, template]) => ({
    value: key,
    label: template.name,
    description: template.description,
    requiredInputs: template.requiredInputs,
    defaultPeriods: template.defaultPeriods,
    complexity: template.categories.length > 5 ? 'high' : template.categories.length > 3 ? 'medium' : 'low'
  }))

  // Generate periods based on time period selection
  const generatePeriods = (timePeriod: string, count: number = 4): TimePeriod[] => {
    const periods: TimePeriod[] = []
    const now = new Date()
    
    for (let i = 0; i < count; i++) {
      let startDate: Date
      let endDate: Date
      let label: string

      switch (timePeriod) {
        case 'YoY':
          startDate = new Date(now.getFullYear() - i, 0, 1)
          endDate = new Date(now.getFullYear() - i, 11, 31)
          label = `${now.getFullYear() - i}`
          break
        case 'QoQ':
          const quarter = Math.floor(now.getMonth() / 3) - i
          const year = now.getFullYear() + Math.floor(quarter / 4)
          const q = ((quarter % 4) + 4) % 4
          startDate = new Date(year, q * 3, 1)
          endDate = new Date(year, q * 3 + 3, 0)
          label = `${year} Q${q + 1}`
          break
        case 'MoM':
          startDate = new Date(now.getFullYear(), now.getMonth() - i, 1)
          endDate = new Date(now.getFullYear(), now.getMonth() - i + 1, 0)
          label = startDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short' })
          break
        case 'WoW':
          const weekStart = new Date(now)
          weekStart.setDate(now.getDate() - (now.getDay() + 7 * i))
          startDate = new Date(weekStart)
          endDate = new Date(weekStart)
          endDate.setDate(weekStart.getDate() + 6)
          label = `Week of ${startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
          break
        default:
          startDate = new Date()
          endDate = new Date()
          label = 'Period'
      }

      periods.push({
        id: `period_${i}`,
        label,
        startDate,
        endDate,
        type: i === 0 ? 'actual' : 'actual', // Can be customized later
        sortOrder: count - i
      })
    }

    return periods.reverse()
  }

  // Fetch AI suggestions for model configuration
  const fetchAISuggestions = async (outputType: string) => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/analysis/suggest-configuration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ outputType, industry: 'general' })
      })
      
      if (response.ok) {
        const suggestions = await response.json()
        setAiSuggestions(suggestions.suggestions || [])
      }
    } catch (error) {
      console.error('Failed to fetch AI suggestions:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (config.outputType) {
      fetchAISuggestions(config.outputType)
    }
  }, [config.outputType])

  useEffect(() => {
    if (config.timePeriod) {
      const option = timePeriodOptions.find(opt => opt.value === config.timePeriod)
      const periods = generatePeriods(config.timePeriod, option?.defaultPeriods || 4)
      setConfig(prev => ({ ...prev, periods }))
    }
  }, [config.timePeriod])

  const handleNext = () => {
    if (step < 4) {
      setStep(step + 1)
    } else {
      // Validate configuration before completing
      // Create a temporary model for validation
      const tempModel: FinancialModel = {
        id: 'temp',
        config,
        lineItems: [],
        data: [],
        customFunctions: [],
        calculationResults: {},
        metadata: {
          totalDataPoints: 0,
          completenessPercentage: 0,
          hasErrors: false,
          hasWarnings: false
        }
      }
      const validation = ValidationUtils.validateModel(tempModel)
      
      if (!validation.isValid) {
        toast({
          title: "Configuration Error",
          description: validation.errors[0]?.message || "Please fix the configuration errors",
          variant: "destructive"
        })
        return
      }

      // Complete the wizard
      const finalConfig: ModelConfig = {
        id: `model_${Date.now()}`,
        name: config.name || 'Untitled Model',
        description: config.description || '',
        timePeriod: config.timePeriod!,
        outputType: config.outputType!,
        periods: config.periods || [],
        createdAt: new Date(),
        updatedAt: new Date(),
        version: 1
      }
      
      dispatch(setModelConfig(finalConfig))
      
      toast({
        title: "Model Created",
        description: `${finalConfig.name} has been created successfully`,
      })
      
      onComplete()
    }
  }

  const canProceed = () => {
    switch (step) {
      case 1:
        return config.timePeriod !== undefined
      case 2:
        return config.outputType !== undefined
      case 3:
        return config.name && config.name.trim().length > 0
      case 4:
        return config.periods && config.periods.length > 0
      default:
        return false
    }
  }

  const handlePeriodUpdate = (index: number, field: keyof TimePeriod, value: any) => {
    const updatedPeriods = [...(config.periods || [])]
    updatedPeriods[index] = { ...updatedPeriods[index], [field]: value }
    setConfig(prev => ({ ...prev, periods: updatedPeriods }))
  }

  return (
    <div className="container mx-auto p-6 max-w-2xl">
      <div className="mb-8">
        <Button variant="ghost" onClick={onCancel} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Home
        </Button>
        
        <h1 className="text-3xl font-bold mb-2">Create Financial Model</h1>
        <p className="text-muted-foreground">Step {step} of 4</p>
        
        {/* Progress indicator */}
        <div className="flex space-x-2 mt-4">
          {[1, 2, 3, 4].map((stepNum) => (
            <div
              key={stepNum}
              className={`h-2 flex-1 rounded-full ${
                stepNum <= step ? 'bg-primary' : 'bg-muted'
              }`}
            />
          ))}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {step === 1 && (
              <>
                <Calendar className="h-5 w-5" />
                Select Time Period
              </>
            )}
            {step === 2 && (
              <>
                <Info className="h-5 w-5" />
                Choose Output Type
              </>
            )}
            {step === 3 && (
              <>
                <Sparkles className="h-5 w-5" />
                Model Details
              </>
            )}
            {step === 4 && (
              <>
                <Calendar className="h-5 w-5" />
                Configure Periods
              </>
            )}
          </CardTitle>
          <CardDescription>
            {step === 1 && 'Choose how you want to compare your financial data across time periods'}
            {step === 2 && 'Select the type of financial analysis you want to perform'}
            {step === 3 && 'Provide a name and description for your financial model'}
            {step === 4 && 'Review and customize the time periods for your analysis'}
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {step === 1 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {timePeriodOptions.map((option) => (
                  <Card
                    key={option.value}
                    className={`cursor-pointer transition-all hover:shadow-md ${
                      config.timePeriod === option.value
                        ? 'ring-2 ring-primary bg-primary/5'
                        : 'hover:bg-muted/50'
                    }`}
                    onClick={() => setConfig({ ...config, timePeriod: option.value as any })}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start space-x-3">
                        <div className="text-2xl">{option.icon}</div>
                        <div className="flex-1">
                          <h3 className="font-semibold">{option.label}</h3>
                          <p className="text-sm text-muted-foreground mb-2">
                            {option.description}
                          </p>
                          <div className="flex gap-2">
                            <Badge variant="secondary" className="text-xs">
                              {option.defaultPeriods} periods
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {option.periodLength}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
              
              {config.timePeriod && (
                <div className="p-4 bg-muted rounded-lg">
                  <h4 className="font-medium mb-2">Selected Configuration</h4>
                  <p className="text-sm text-muted-foreground">
                    You've selected {timePeriodOptions.find(o => o.value === config.timePeriod)?.label} analysis.
                    This will create {timePeriodOptions.find(o => o.value === config.timePeriod)?.defaultPeriods} time periods for comparison.
                  </p>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-3 max-h-96 overflow-y-auto">
                {outputTypeOptions.map((option) => (
                  <Card
                    key={option.value}
                    className={`cursor-pointer transition-all hover:shadow-md ${
                      config.outputType === option.value
                        ? 'ring-2 ring-primary bg-primary/5'
                        : 'hover:bg-muted/50'
                    }`}
                    onClick={() => setConfig({ ...config, outputType: option.value as any })}
                  >
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3 className="font-semibold">{option.label}</h3>
                          <p className="text-sm text-muted-foreground mb-2">
                            {option.description}
                          </p>
                          <div className="flex gap-2 flex-wrap">
                            <Badge 
                              variant={option.complexity === 'high' ? 'destructive' : 
                                     option.complexity === 'medium' ? 'default' : 'secondary'}
                              className="text-xs"
                            >
                              {option.complexity} complexity
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {option.defaultPeriods} periods
                            </Badge>
                          </div>
                        </div>
                      </div>
                      {option.requiredInputs.length > 0 && (
                        <div className="mt-3 pt-3 border-t">
                          <p className="text-xs text-muted-foreground mb-1">Key inputs:</p>
                          <p className="text-xs">{option.requiredInputs.slice(0, 3).join(', ')}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>

              {config.outputType && aiSuggestions.length > 0 && (
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Sparkles className="h-4 w-4 text-blue-600" />
                    <h4 className="font-medium text-blue-900">AI Suggestions</h4>
                  </div>
                  <ul className="text-sm text-blue-800 space-y-1">
                    {aiSuggestions.slice(0, 3).map((suggestion, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-blue-400 mt-1">•</span>
                        {suggestion}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="model-name">Model Name *</Label>
                  <Input
                    id="model-name"
                    type="text"
                    placeholder="Enter a descriptive name for your model"
                    value={config.name}
                    onChange={(e) => setConfig({ ...config, name: e.target.value })}
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Choose a clear, descriptive name that identifies the purpose of this model
                  </p>
                </div>

                <div>
                  <Label htmlFor="model-description">Description (Optional)</Label>
                  <Textarea
                    id="model-description"
                    placeholder="Describe the purpose and scope of this financial model..."
                    value={config.description}
                    onChange={(e) => setConfig({ ...config, description: e.target.value })}
                    className="mt-1"
                    rows={3}
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Provide additional context about what this model will analyze
                  </p>
                </div>
              </div>
              
              <div className="p-4 bg-muted rounded-lg">
                <h4 className="font-medium mb-3">Configuration Summary</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-medium text-muted-foreground">Time Period:</span>
                    <p>{timePeriodOptions.find(o => o.value === config.timePeriod)?.label}</p>
                  </div>
                  <div>
                    <span className="font-medium text-muted-foreground">Output Type:</span>
                    <p>{outputTypeOptions.find(o => o.value === config.outputType)?.label}</p>
                  </div>
                  <div>
                    <span className="font-medium text-muted-foreground">Periods:</span>
                    <p>{config.periods?.length || 0} time periods</p>
                  </div>
                  <div>
                    <span className="font-medium text-muted-foreground">Complexity:</span>
                    <p className="capitalize">
                      {outputTypeOptions.find(o => o.value === config.outputType)?.complexity}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Time Periods Configuration</h4>
                <Badge variant="outline">
                  {config.periods?.length || 0} periods
                </Badge>
              </div>

              <div className="space-y-3 max-h-64 overflow-y-auto">
                {config.periods?.map((period, index) => (
                  <Card key={period.id} className="p-4">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                      <div>
                        <Label className="text-xs text-muted-foreground">Period Label</Label>
                        <Input
                          value={period.label}
                          onChange={(e) => handlePeriodUpdate(index, 'label', e.target.value)}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Start Date</Label>
                        <Input
                          type="date"
                          value={period.startDate.toISOString().split('T')[0]}
                          onChange={(e) => handlePeriodUpdate(index, 'startDate', new Date(e.target.value))}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">End Date</Label>
                        <Input
                          type="date"
                          value={period.endDate.toISOString().split('T')[0]}
                          onChange={(e) => handlePeriodUpdate(index, 'endDate', new Date(e.target.value))}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Type</Label>
                        <Select
                          value={period.type}
                          onValueChange={(value: 'forecast' | 'actual') => 
                            handlePeriodUpdate(index, 'type', value)
                          }
                        >
                          <SelectTrigger className="mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="actual">Actual</SelectItem>
                            <SelectItem value="forecast">Forecast</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>

              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-start gap-2">
                  <Info className="h-4 w-4 text-blue-600 mt-0.5" />
                  <div className="text-sm text-blue-800">
                    <p className="font-medium mb-1">Period Configuration Tips:</p>
                    <ul className="space-y-1 text-xs">
                      <li>• Mark historical periods as "Actual" and future periods as "Forecast"</li>
                      <li>• Ensure periods don't overlap and are in chronological order</li>
                      <li>• Period labels should be clear and consistent</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-between pt-6">
            <Button 
              variant="outline" 
              onClick={() => setStep(step - 1)}
              disabled={step === 1}
            >
              Previous
            </Button>
            
            <Button 
              onClick={handleNext}
              disabled={!canProceed() || isLoading}
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2" />
                  Processing...
                </>
              ) : (
                <>
                  {step === 4 ? 'Create Model' : 'Next'}
                  {step < 4 && <ArrowRight className="h-4 w-4 ml-2" />}
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}