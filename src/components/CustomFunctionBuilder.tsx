import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Checkbox } from '@/components/ui/checkbox'
import { 
  Plus, 
  Trash2, 
  Play, 
  Save, 
  Copy, 
  BookOpen, 
  Calculator, 
  Code, 
  TestTube,
  AlertTriangle,
  CheckCircle,
  Lightbulb,
  Settings,
  Eye,
  EyeOff
} from 'lucide-react'
import { CustomFunction, FunctionParameter, CalculationExample, DataType } from '@/types/financial'
import { ValidationUtils } from '@/lib/validation'
import { FormulaEngine } from '@/lib/formulaEngine'
import { useToast } from '@/hooks/use-toast'

interface CustomFunctionBuilderProps {
  existingFunction?: CustomFunction
  onSave: (func: CustomFunction) => void
  onCancel: () => void
  availableVariables?: string[]
}

export function CustomFunctionBuilder({ 
  existingFunction, 
  onSave, 
  onCancel,
  availableVariables = []
}: CustomFunctionBuilderProps) {
  const { toast } = useToast()
  const [formulaEngine] = useState(() => new FormulaEngine())
  
  const [functionData, setFunctionData] = useState<Partial<CustomFunction>>({
    id: existingFunction?.id || `func_${Date.now()}`,
    name: existingFunction?.name || '',
    displayName: existingFunction?.displayName || '',
    formula: existingFunction?.formula || '',
    description: existingFunction?.description || '',
    category: existingFunction?.category || 'Custom',
    isBuiltIn: false,
    parameters: existingFunction?.parameters || [],
    examples: existingFunction?.examples || [],
    createdAt: existingFunction?.createdAt || new Date(),
    updatedAt: new Date()
  })

  const [testInputs, setTestInputs] = useState<Record<string, number>>({})
  const [testResult, setTestResult] = useState<{ value: number; isValid: boolean; errors: string[] } | null>(null)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [syntaxErrors, setSyntaxErrors] = useState<string[]>([])
  const [isValidating, setIsValidating] = useState(false)

  // Validate function data in real-time
  useEffect(() => {
    const validation = ValidationUtils.validateCustomFunction(functionData)
    setSyntaxErrors(validation.errors.map(e => e.message))
  }, [functionData])

  // Test the function with current inputs
  const testFunction = () => {
    if (!functionData.formula) return

    try {
      // Set up test context
      const context: Record<string, number> = {}
      functionData.parameters?.forEach(param => {
        context[param.name] = testInputs[param.name] || param.defaultValue || 0
      })

      const result = formulaEngine.calculateFormula(
        functionData.formula,
        functionData.name || 'test_function',
        'test_period',
        context
      )

      setTestResult({
        value: result.value,
        isValid: result.isValid,
        errors: result.errors
      })

      if (result.isValid) {
        toast({
          title: "Test Successful",
          description: `Function returned: ${result.value}`
        })
      }
    } catch (error) {
      setTestResult({
        value: 0,
        isValid: false,
        errors: [error instanceof Error ? error.message : 'Unknown error']
      })
    }
  }

  // Add parameter
  const addParameter = () => {
    const newParam: FunctionParameter = {
      name: `param${(functionData.parameters?.length || 0) + 1}`,
      type: 'number',
      description: '',
      isRequired: true,
      validation: { allowNegative: true }
    }
    
    setFunctionData({
      ...functionData,
      parameters: [...(functionData.parameters || []), newParam]
    })
  }

  // Remove parameter
  const removeParameter = (index: number) => {
    const updatedParams = functionData.parameters?.filter((_, i) => i !== index) || []
    setFunctionData({
      ...functionData,
      parameters: updatedParams
    })
  }

  // Update parameter
  const updateParameter = (index: number, updates: Partial<FunctionParameter>) => {
    const updatedParams = [...(functionData.parameters || [])]
    updatedParams[index] = { ...updatedParams[index], ...updates }
    setFunctionData({
      ...functionData,
      parameters: updatedParams
    })
  }

  // Add example
  const addExample = () => {
    const newExample: CalculationExample = {
      description: 'Example calculation',
      inputs: {},
      formula: functionData.formula || '',
      result: 0,
      steps: [],
      explanation: ''
    }
    
    setFunctionData({
      ...functionData,
      examples: [...(functionData.examples || []), newExample]
    })
  }

  // Remove example
  const removeExample = (index: number) => {
    const updatedExamples = functionData.examples?.filter((_, i) => i !== index) || []
    setFunctionData({
      ...functionData,
      examples: updatedExamples
    })
  }

  // Update example
  const updateExample = (index: number, updates: Partial<CalculationExample>) => {
    const updatedExamples = [...(functionData.examples || [])]
    updatedExamples[index] = { ...updatedExamples[index], ...updates }
    setFunctionData({
      ...functionData,
      examples: updatedExamples
    })
  }

  // Generate example from current test
  const generateExampleFromTest = () => {
    if (!testResult?.isValid || !functionData.formula) return

    const example: CalculationExample = {
      description: `Example using ${Object.keys(testInputs).join(', ')}`,
      inputs: { ...testInputs },
      formula: functionData.formula,
      result: testResult.value,
      steps: [`Calculate: ${functionData.formula}`, `Result: ${testResult.value}`],
      explanation: `This example demonstrates the function with the given inputs.`
    }

    setFunctionData({
      ...functionData,
      examples: [...(functionData.examples || []), example]
    })

    toast({
      title: "Example Added",
      description: "Test result has been saved as an example"
    })
  }

  // Save function
  const handleSave = () => {
    const validation = ValidationUtils.validateCustomFunction(functionData)
    
    if (!validation.isValid) {
      toast({
        title: "Validation Error",
        description: validation.errors[0]?.message || "Please fix validation errors",
        variant: "destructive"
      })
      return
    }

    const finalFunction: CustomFunction = {
      id: functionData.id!,
      name: functionData.name!,
      displayName: functionData.displayName!,
      formula: functionData.formula!,
      description: functionData.description!,
      category: functionData.category!,
      isBuiltIn: false,
      parameters: functionData.parameters || [],
      examples: functionData.examples || [],
      createdAt: functionData.createdAt!,
      updatedAt: new Date()
    }

    onSave(finalFunction)
  }

  const builtInFunctions = [
    'SUM', 'AVERAGE', 'MIN', 'MAX', 'ABS', 'ROUND', 'SQRT', 'POWER', 'IF', 'COUNT'
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                {existingFunction ? 'Edit Custom Function' : 'Create Custom Function'}
              </CardTitle>
              <CardDescription>
                Build reusable financial calculations with parameters and validation
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onCancel}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={syntaxErrors.length > 0}>
                <Save className="h-4 w-4 mr-1" />
                Save Function
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* Validation Status */}
          {syntaxErrors.length > 0 && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle className="h-4 w-4 text-red-500" />
                <span className="font-medium text-red-700">Validation Errors</span>
              </div>
              <ul className="text-sm text-red-600 space-y-1">
                {syntaxErrors.map((error, index) => (
                  <li key={index}>• {error}</li>
                ))}
              </ul>
            </div>
          )}

          {syntaxErrors.length === 0 && functionData.name && functionData.formula && (
            <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span className="font-medium text-green-700">Function is valid and ready to save</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Main Content */}
      <Tabs defaultValue="basic" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="basic">Basic Info</TabsTrigger>
          <TabsTrigger value="parameters">Parameters</TabsTrigger>
          <TabsTrigger value="testing">Testing</TabsTrigger>
          <TabsTrigger value="examples">Examples</TabsTrigger>
        </TabsList>

        {/* Basic Information */}
        <TabsContent value="basic" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Function Details</CardTitle>
              <CardDescription>
                Define the basic properties of your custom function
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="func-name">Function Name *</Label>
                  <Input
                    id="func-name"
                    value={functionData.name}
                    onChange={(e) => setFunctionData({ ...functionData, name: e.target.value })}
                    placeholder="e.g., growth_rate"
                    className="font-mono"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Use lowercase letters, numbers, and underscores only
                  </p>
                </div>

                <div>
                  <Label htmlFor="func-display-name">Display Name *</Label>
                  <Input
                    id="func-display-name"
                    value={functionData.displayName}
                    onChange={(e) => setFunctionData({ ...functionData, displayName: e.target.value })}
                    placeholder="e.g., Growth Rate"
                  />
                </div>

                <div>
                  <Label htmlFor="func-category">Category</Label>
                  <Select
                    value={functionData.category}
                    onValueChange={(value) => setFunctionData({ ...functionData, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Financial">Financial</SelectItem>
                      <SelectItem value="Mathematical">Mathematical</SelectItem>
                      <SelectItem value="Statistical">Statistical</SelectItem>
                      <SelectItem value="Logical">Logical</SelectItem>
                      <SelectItem value="Custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="show-advanced"
                    checked={showAdvanced}
                    onCheckedChange={setShowAdvanced}
                  />
                  <Label htmlFor="show-advanced">Show advanced options</Label>
                </div>
              </div>

              <div>
                <Label htmlFor="func-description">Description *</Label>
                <Textarea
                  id="func-description"
                  value={functionData.description}
                  onChange={(e) => setFunctionData({ ...functionData, description: e.target.value })}
                  placeholder="Describe what this function calculates and when to use it..."
                  rows={3}
                />
              </div>

              <div>
                <Label htmlFor="func-formula">Formula *</Label>
                <div className="relative">
                  <Textarea
                    id="func-formula"
                    value={functionData.formula}
                    onChange={(e) => setFunctionData({ ...functionData, formula: e.target.value })}
                    placeholder="e.g., (current - previous) / previous * 100"
                    className="font-mono"
                    rows={4}
                  />
                  <div className="absolute top-2 right-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAdvanced(!showAdvanced)}
                    >
                      {showAdvanced ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Use parameter names as variables. Available functions: {builtInFunctions.join(', ')}
                </p>
              </div>

              {showAdvanced && (
                <div className="p-4 bg-muted rounded-lg space-y-4">
                  <h4 className="font-semibold flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    Advanced Options
                  </h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>Available Variables</Label>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {availableVariables.map(variable => (
                          <Badge key={variable} variant="outline" className="text-xs cursor-pointer"
                            onClick={() => {
                              const textarea = document.getElementById('func-formula') as HTMLTextAreaElement
                              if (textarea) {
                                const start = textarea.selectionStart
                                const end = textarea.selectionEnd
                                const newFormula = functionData.formula?.substring(0, start) + 
                                                 variable + 
                                                 functionData.formula?.substring(end)
                                setFunctionData({ ...functionData, formula: newFormula })
                              }
                            }}
                          >
                            {variable}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div>
                      <Label>Built-in Functions</Label>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {builtInFunctions.map(func => (
                          <Badge key={func} variant="secondary" className="text-xs cursor-pointer"
                            onClick={() => {
                              const textarea = document.getElementById('func-formula') as HTMLTextAreaElement
                              if (textarea) {
                                const start = textarea.selectionStart
                                const end = textarea.selectionEnd
                                const newFormula = functionData.formula?.substring(0, start) + 
                                                 `${func}()` + 
                                                 functionData.formula?.substring(end)
                                setFunctionData({ ...functionData, formula: newFormula })
                              }
                            }}
                          >
                            {func}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Parameters */}
        <TabsContent value="parameters" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Function Parameters</CardTitle>
                  <CardDescription>
                    Define the inputs your function accepts
                  </CardDescription>
                </div>
                <Button onClick={addParameter}>
                  <Plus className="h-4 w-4 mr-1" />
                  Add Parameter
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {functionData.parameters?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Calculator className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No parameters defined</p>
                  <p className="text-sm">Add parameters to make your function reusable</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {functionData.parameters?.map((param, index) => (
                    <Card key={index} className="p-4">
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
                        <div>
                          <Label className="text-xs">Parameter Name</Label>
                          <Input
                            value={param.name}
                            onChange={(e) => updateParameter(index, { name: e.target.value })}
                            className="mt-1 font-mono"
                            placeholder="param_name"
                          />
                        </div>

                        <div>
                          <Label className="text-xs">Type</Label>
                          <Select
                            value={param.type}
                            onValueChange={(value: DataType) => updateParameter(index, { type: value })}
                          >
                            <SelectTrigger className="mt-1">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="number">Number</SelectItem>
                              <SelectItem value="currency">Currency</SelectItem>
                              <SelectItem value="percentage">Percentage</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label className="text-xs">Default Value</Label>
                          <Input
                            type="number"
                            value={param.defaultValue || ''}
                            onChange={(e) => updateParameter(index, { 
                              defaultValue: e.target.value ? parseFloat(e.target.value) : undefined 
                            })}
                            className="mt-1"
                            placeholder="0"
                          />
                        </div>

                        <div className="flex items-end gap-2">
                          <div className="flex items-center space-x-2">
                            <Checkbox
                              id={`required-${index}`}
                              checked={param.isRequired}
                              onCheckedChange={(checked) => updateParameter(index, { isRequired: !!checked })}
                            />
                            <Label htmlFor={`required-${index}`} className="text-xs">Required</Label>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeParameter(index)}
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>

                        <div className="md:col-span-4">
                          <Label className="text-xs">Description</Label>
                          <Input
                            value={param.description}
                            onChange={(e) => updateParameter(index, { description: e.target.value })}
                            className="mt-1"
                            placeholder="Describe what this parameter represents..."
                          />
                        </div>

                        {showAdvanced && (
                          <div className="md:col-span-4 p-3 bg-muted rounded">
                            <Label className="text-xs font-medium">Validation Rules</Label>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-2">
                              <div>
                                <Label className="text-xs">Min Value</Label>
                                <Input
                                  type="number"
                                  value={param.validation?.min || ''}
                                  onChange={(e) => updateParameter(index, {
                                    validation: {
                                      ...param.validation,
                                      min: e.target.value ? parseFloat(e.target.value) : undefined
                                    }
                                  })}
                                  className="mt-1"
                                />
                              </div>
                              <div>
                                <Label className="text-xs">Max Value</Label>
                                <Input
                                  type="number"
                                  value={param.validation?.max || ''}
                                  onChange={(e) => updateParameter(index, {
                                    validation: {
                                      ...param.validation,
                                      max: e.target.value ? parseFloat(e.target.value) : undefined
                                    }
                                  })}
                                  className="mt-1"
                                />
                              </div>
                              <div className="flex items-center space-x-2 mt-4">
                                <Checkbox
                                  id={`allow-negative-${index}`}
                                  checked={param.validation?.allowNegative ?? true}
                                  onCheckedChange={(checked) => updateParameter(index, {
                                    validation: {
                                      ...param.validation,
                                      allowNegative: !!checked
                                    }
                                  })}
                                />
                                <Label htmlFor={`allow-negative-${index}`} className="text-xs">
                                  Allow negative values
                                </Label>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Testing */}
        <TabsContent value="testing" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <TestTube className="h-5 w-5" />
                    Test Your Function
                  </CardTitle>
                  <CardDescription>
                    Test your function with different input values
                  </CardDescription>
                </div>
                <Button onClick={testFunction} disabled={!functionData.formula}>
                  <Play className="h-4 w-4 mr-1" />
                  Run Test
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Test Inputs */}
              <div>
                <h4 className="font-semibold mb-3">Test Inputs</h4>
                {functionData.parameters?.length === 0 ? (
                  <p className="text-muted-foreground">No parameters defined to test</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {functionData.parameters?.map((param) => (
                      <div key={param.name}>
                        <Label className="text-sm">{param.name}</Label>
                        <Input
                          type="number"
                          value={testInputs[param.name] || param.defaultValue || ''}
                          onChange={(e) => setTestInputs({
                            ...testInputs,
                            [param.name]: parseFloat(e.target.value) || 0
                          })}
                          className="mt-1"
                          placeholder={`Enter ${param.name}`}
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          {param.description}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Test Result */}
              {testResult && (
                <div>
                  <h4 className="font-semibold mb-3">Test Result</h4>
                  <Card className={`p-4 ${
                    testResult.isValid 
                      ? 'bg-green-50 border-green-200' 
                      : 'bg-red-50 border-red-200'
                  }`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {testResult.isValid ? (
                          <CheckCircle className="h-5 w-5 text-green-500" />
                        ) : (
                          <AlertTriangle className="h-5 w-5 text-red-500" />
                        )}
                        <div>
                          <div className="font-semibold">
                            {testResult.isValid ? 'Success' : 'Error'}
                          </div>
                          <div className={`font-mono text-lg ${
                            testResult.isValid ? 'text-green-700' : 'text-red-700'
                          }`}>
                            {testResult.isValid ? testResult.value.toLocaleString() : 'N/A'}
                          </div>
                        </div>
                      </div>
                      
                      {testResult.isValid && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={generateExampleFromTest}
                        >
                          <Plus className="h-4 w-4 mr-1" />
                          Save as Example
                        </Button>
                      )}
                    </div>

                    {!testResult.isValid && testResult.errors.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-red-300">
                        <h5 className="font-medium text-red-700 mb-2">Errors:</h5>
                        <ul className="text-sm text-red-600 space-y-1">
                          {testResult.errors.map((error, index) => (
                            <li key={index}>• {error}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </Card>
                </div>
              )}

              {/* Formula Preview */}
              <div>
                <h4 className="font-semibold mb-3">Formula Preview</h4>
                <div className="p-3 bg-muted rounded font-mono text-sm">
                  {functionData.formula || 'No formula defined'}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Examples */}
        <TabsContent value="examples" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Lightbulb className="h-5 w-5" />
                    Usage Examples
                  </CardTitle>
                  <CardDescription>
                    Provide examples to help users understand your function
                  </CardDescription>
                </div>
                <Button onClick={addExample}>
                  <Plus className="h-4 w-4 mr-1" />
                  Add Example
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {functionData.examples?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No examples defined</p>
                  <p className="text-sm">Add examples to help users understand your function</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {functionData.examples?.map((example, index) => (
                    <Card key={index} className="p-4">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h5 className="font-semibold">Example {index + 1}</h5>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeExample(index)}
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>

                        <div>
                          <Label className="text-sm">Description</Label>
                          <Input
                            value={example.description}
                            onChange={(e) => updateExample(index, { description: e.target.value })}
                            className="mt-1"
                            placeholder="Describe this example..."
                          />
                        </div>

                        <div>
                          <Label className="text-sm">Expected Result</Label>
                          <Input
                            type="number"
                            value={example.result}
                            onChange={(e) => updateExample(index, { 
                              result: parseFloat(e.target.value) || 0 
                            })}
                            className="mt-1"
                          />
                        </div>

                        <div>
                          <Label className="text-sm">Explanation</Label>
                          <Textarea
                            value={example.explanation}
                            onChange={(e) => updateExample(index, { explanation: e.target.value })}
                            className="mt-1"
                            rows={3}
                            placeholder="Explain how this example works..."
                          />
                        </div>

                        <div>
                          <Label className="text-sm">Input Values</Label>
                          <div className="mt-2 p-3 bg-muted rounded">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                              {functionData.parameters?.map((param) => (
                                <div key={param.name}>
                                  <Label className="text-xs">{param.name}</Label>
                                  <Input
                                    type="number"
                                    value={example.inputs[param.name] || ''}
                                    onChange={(e) => updateExample(index, {
                                      inputs: {
                                        ...example.inputs,
                                        [param.name]: parseFloat(e.target.value) || 0
                                      }
                                    })}
                                    className="mt-1"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}