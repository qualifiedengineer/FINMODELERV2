import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Plus, 
  Search, 
  Filter, 
  Edit, 
  Trash2, 
  Copy, 
  Download, 
  Upload, 
  BookOpen, 
  Calculator, 
  Star,
  Code,
  Play,
  Eye,
  Settings
} from 'lucide-react'
import { CustomFunction, CalculationExample } from '@/types/financial'
import { CustomFunctionBuilder } from './CustomFunctionBuilder'
import { useToast } from '@/hooks/use-toast'

interface FunctionLibraryProps {
  functions: CustomFunction[]
  onCreateFunction: (func: CustomFunction) => void
  onUpdateFunction: (func: CustomFunction) => void
  onDeleteFunction: (id: string) => void
  onUseFunction: (func: CustomFunction) => void
  availableVariables?: string[]
}

export function FunctionLibrary({
  functions,
  onCreateFunction,
  onUpdateFunction,
  onDeleteFunction,
  onUseFunction,
  availableVariables = []
}: FunctionLibraryProps) {
  const { toast } = useToast()
  
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [showBuiltIn, setShowBuiltIn] = useState(true)
  const [showCustom, setShowCustom] = useState(true)
  const [editingFunction, setEditingFunction] = useState<CustomFunction | null>(null)
  const [showBuilder, setShowBuilder] = useState(false)
  const [selectedFunction, setSelectedFunction] = useState<CustomFunction | null>(null)

  // Built-in functions for reference
  const builtInFunctions: CustomFunction[] = [
    {
      id: 'sum',
      name: 'SUM',
      displayName: 'Sum',
      formula: 'SUM(...args)',
      description: 'Calculates the sum of all provided values',
      category: 'Mathematical',
      isBuiltIn: true,
      parameters: [
        {
          name: 'values',
          type: 'number',
          description: 'Values to sum',
          isRequired: true,
          validation: { allowNegative: true }
        }
      ],
      examples: [
        {
          description: 'Sum of quarterly revenues',
          inputs: { q1: 100000, q2: 120000, q3: 110000, q4: 130000 },
          formula: 'SUM(q1, q2, q3, q4)',
          result: 460000,
          steps: ['Add all quarterly values', '100000 + 120000 + 110000 + 130000 = 460000'],
          explanation: 'This calculates the total annual revenue by summing all quarters'
        }
      ],
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: 'average',
      name: 'AVERAGE',
      displayName: 'Average',
      formula: 'AVERAGE(...args)',
      description: 'Calculates the arithmetic mean of all provided values',
      category: 'Statistical',
      isBuiltIn: true,
      parameters: [
        {
          name: 'values',
          type: 'number',
          description: 'Values to average',
          isRequired: true,
          validation: { allowNegative: true }
        }
      ],
      examples: [
        {
          description: 'Average monthly sales',
          inputs: { jan: 50000, feb: 60000, mar: 55000 },
          formula: 'AVERAGE(jan, feb, mar)',
          result: 55000,
          steps: ['Sum all values: 165000', 'Divide by count: 165000 / 3 = 55000'],
          explanation: 'This calculates the average monthly sales for Q1'
        }
      ],
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: 'if',
      name: 'IF',
      displayName: 'If Condition',
      formula: 'IF(condition, true_value, false_value)',
      description: 'Returns one value if condition is true, another if false',
      category: 'Logical',
      isBuiltIn: true,
      parameters: [
        {
          name: 'condition',
          type: 'number',
          description: 'Condition to evaluate (non-zero is true)',
          isRequired: true,
          validation: { allowNegative: true }
        },
        {
          name: 'true_value',
          type: 'number',
          description: 'Value to return if condition is true',
          isRequired: true,
          validation: { allowNegative: true }
        },
        {
          name: 'false_value',
          type: 'number',
          description: 'Value to return if condition is false',
          isRequired: true,
          validation: { allowNegative: true }
        }
      ],
      examples: [
        {
          description: 'Bonus calculation based on performance',
          inputs: { performance: 85, base_bonus: 5000, high_bonus: 10000 },
          formula: 'IF(performance > 80, high_bonus, base_bonus)',
          result: 10000,
          steps: ['Check if 85 > 80: true', 'Return high_bonus: 10000'],
          explanation: 'Employee gets higher bonus for performance above 80%'
        }
      ],
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ]

  // Combine built-in and custom functions
  const allFunctions = [
    ...(showBuiltIn ? builtInFunctions : []),
    ...(showCustom ? functions : [])
  ]

  // Filter functions
  const filteredFunctions = allFunctions.filter(func => {
    const matchesSearch = 
      func.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      func.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      func.description.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesCategory = selectedCategory === 'all' || func.category === selectedCategory
    
    return matchesSearch && matchesCategory
  })

  // Get unique categories
  const categories = Array.from(new Set(allFunctions.map(func => func.category)))

  const handleCreateFunction = () => {
    setEditingFunction(null)
    setShowBuilder(true)
  }

  const handleEditFunction = (func: CustomFunction) => {
    if (func.isBuiltIn) {
      toast({
        title: "Cannot Edit Built-in Function",
        description: "Built-in functions cannot be modified. Create a custom function instead.",
        variant: "destructive"
      })
      return
    }
    setEditingFunction(func)
    setShowBuilder(true)
  }

  const handleSaveFunction = (func: CustomFunction) => {
    if (editingFunction) {
      onUpdateFunction(func)
      toast({
        title: "Function Updated",
        description: `${func.displayName} has been updated successfully`
      })
    } else {
      onCreateFunction(func)
      toast({
        title: "Function Created",
        description: `${func.displayName} has been created successfully`
      })
    }
    setShowBuilder(false)
    setEditingFunction(null)
  }

  const handleDeleteFunction = (func: CustomFunction) => {
    if (func.isBuiltIn) {
      toast({
        title: "Cannot Delete Built-in Function",
        description: "Built-in functions cannot be deleted.",
        variant: "destructive"
      })
      return
    }

    if (confirm(`Are you sure you want to delete "${func.displayName}"?`)) {
      onDeleteFunction(func.id)
      toast({
        title: "Function Deleted",
        description: `${func.displayName} has been deleted`
      })
    }
  }

  const handleCopyFunction = (func: CustomFunction) => {
    const functionText = `${func.name}(${func.parameters.map(p => p.name).join(', ')})`
    navigator.clipboard.writeText(functionText)
    toast({
      title: "Function Copied",
      description: "Function signature has been copied to your clipboard"
    })
  }

  const exportFunctions = () => {
    const customFunctions = functions.filter(f => !f.isBuiltIn)
    const exportData = {
      functions: customFunctions,
      exportedAt: new Date().toISOString(),
      version: '1.0'
    }
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `custom-functions-${new Date().toISOString().split('T')[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (showBuilder) {
    return (
      <CustomFunctionBuilder
        existingFunction={editingFunction || undefined}
        onSave={handleSaveFunction}
        onCancel={() => {
          setShowBuilder(false)
          setEditingFunction(null)
        }}
        availableVariables={availableVariables}
      />
    )
  }

  if (selectedFunction) {
    return (
      <FunctionDetailView
        func={selectedFunction}
        onBack={() => setSelectedFunction(null)}
        onEdit={() => handleEditFunction(selectedFunction)}
        onUse={() => onUseFunction(selectedFunction)}
        onCopy={() => handleCopyFunction(selectedFunction)}
      />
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
                <BookOpen className="h-5 w-5" />
                Function Library
              </CardTitle>
              <CardDescription>
                Browse and manage your custom financial functions
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={exportFunctions}>
                <Download className="h-4 w-4 mr-1" />
                Export
              </Button>
              <Button size="sm" onClick={handleCreateFunction}>
                <Plus className="h-4 w-4 mr-1" />
                Create Function
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search functions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map(category => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex gap-2">
              <Button
                variant={showBuiltIn ? "default" : "outline"}
                size="sm"
                onClick={() => setShowBuiltIn(!showBuiltIn)}
              >
                Built-in
              </Button>
              <Button
                variant={showCustom ? "default" : "outline"}
                size="sm"
                onClick={() => setShowCustom(!showCustom)}
              >
                Custom
              </Button>
            </div>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {filteredFunctions.length}
              </div>
              <div className="text-sm text-muted-foreground">Available</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {filteredFunctions.filter(f => f.isBuiltIn).length}
              </div>
              <div className="text-sm text-muted-foreground">Built-in</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {filteredFunctions.filter(f => !f.isBuiltIn).length}
              </div>
              <div className="text-sm text-muted-foreground">Custom</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {categories.length}
              </div>
              <div className="text-sm text-muted-foreground">Categories</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Function Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredFunctions.length === 0 ? (
          <div className="col-span-full">
            <Card>
              <CardContent className="p-8 text-center">
                <Calculator className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <h3 className="text-lg font-semibold mb-2">No Functions Found</h3>
                <p className="text-muted-foreground mb-4">
                  {functions.length === 0 
                    ? "Create your first custom function to get started"
                    : "No functions match your current filters"
                  }
                </p>
                <Button onClick={handleCreateFunction}>
                  <Plus className="h-4 w-4 mr-1" />
                  Create Function
                </Button>
              </CardContent>
            </Card>
          </div>
        ) : (
          filteredFunctions.map((func) => (
            <FunctionCard
              key={func.id}
              func={func}
              onView={() => setSelectedFunction(func)}
              onEdit={() => handleEditFunction(func)}
              onDelete={() => handleDeleteFunction(func)}
              onUse={() => onUseFunction(func)}
              onCopy={() => handleCopyFunction(func)}
            />
          ))
        )}
      </div>
    </div>
  )
}

// Individual Function Card Component
interface FunctionCardProps {
  func: CustomFunction
  onView: () => void
  onEdit: () => void
  onDelete: () => void
  onUse: () => void
  onCopy: () => void
}

function FunctionCard({ func, onView, onEdit, onDelete, onUse, onCopy }: FunctionCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={onView}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <CardTitle className="text-lg">{func.displayName}</CardTitle>
              {func.isBuiltIn && (
                <Badge variant="secondary" className="text-xs">
                  <Star className="h-3 w-3 mr-1" />
                  Built-in
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2">
              <code className="text-sm bg-muted px-2 py-1 rounded font-mono">
                {func.name}
              </code>
              <Badge variant="outline" className="text-xs">
                {func.category}
              </Badge>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
          {func.description}
        </p>

        <div className="space-y-3">
          {/* Parameters */}
          <div>
            <div className="text-xs font-medium text-muted-foreground mb-1">
              Parameters ({func.parameters.length})
            </div>
            <div className="flex flex-wrap gap-1">
              {func.parameters.slice(0, 3).map((param) => (
                <Badge key={param.name} variant="outline" className="text-xs">
                  {param.name}
                </Badge>
              ))}
              {func.parameters.length > 3 && (
                <Badge variant="outline" className="text-xs">
                  +{func.parameters.length - 3} more
                </Badge>
              )}
            </div>
          </div>

          {/* Examples */}
          {func.examples.length > 0 && (
            <div>
              <div className="text-xs font-medium text-muted-foreground mb-1">
                Examples ({func.examples.length})
              </div>
              <div className="text-xs text-muted-foreground">
                {func.examples[0].description}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 pt-2 border-t" onClick={(e) => e.stopPropagation()}>
            <Button variant="outline" size="sm" className="flex-1" onClick={onUse}>
              <Play className="h-3 w-3 mr-1" />
              Use
            </Button>
            <Button variant="ghost" size="sm" onClick={onCopy}>
              <Copy className="h-3 w-3" />
            </Button>
            {!func.isBuiltIn && (
              <>
                <Button variant="ghost" size="sm" onClick={onEdit}>
                  <Edit className="h-3 w-3" />
                </Button>
                <Button variant="ghost" size="sm" onClick={onDelete} className="text-destructive">
                  <Trash2 className="h-3 w-3" />
                </Button>
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Function Detail View Component
interface FunctionDetailViewProps {
  func: CustomFunction
  onBack: () => void
  onEdit: () => void
  onUse: () => void
  onCopy: () => void
}

function FunctionDetailView({ func, onBack, onEdit, onUse, onCopy }: FunctionDetailViewProps) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <Button variant="ghost" size="sm" onClick={onBack}>
                  ← Back
                </Button>
                <CardTitle className="text-2xl">{func.displayName}</CardTitle>
                {func.isBuiltIn && (
                  <Badge variant="secondary">
                    <Star className="h-3 w-3 mr-1" />
                    Built-in
                  </Badge>
                )}
              </div>
              <CardDescription className="text-base">
                {func.description}
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onCopy}>
                <Copy className="h-4 w-4 mr-1" />
                Copy
              </Button>
              {!func.isBuiltIn && (
                <Button variant="outline" onClick={onEdit}>
                  <Edit className="h-4 w-4 mr-1" />
                  Edit
                </Button>
              )}
              <Button onClick={onUse}>
                <Play className="h-4 w-4 mr-1" />
                Use Function
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <h4 className="font-semibold mb-2">Function Name</h4>
              <code className="text-lg bg-muted px-3 py-2 rounded font-mono block">
                {func.name}
              </code>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Category</h4>
              <Badge variant="outline" className="text-sm">
                {func.category}
              </Badge>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Parameters</h4>
              <div className="text-lg font-semibold">
                {func.parameters.length}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Details */}
      <Tabs defaultValue="formula" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="formula">Formula</TabsTrigger>
          <TabsTrigger value="parameters">Parameters</TabsTrigger>
          <TabsTrigger value="examples">Examples</TabsTrigger>
        </TabsList>

        <TabsContent value="formula">
          <Card>
            <CardHeader>
              <CardTitle>Formula Definition</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="p-4 bg-muted rounded-lg font-mono text-lg">
                {func.formula}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="parameters">
          <Card>
            <CardHeader>
              <CardTitle>Parameters ({func.parameters.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {func.parameters.length === 0 ? (
                <p className="text-muted-foreground">This function has no parameters</p>
              ) : (
                <div className="space-y-4">
                  {func.parameters.map((param, index) => (
                    <div key={index} className="p-4 border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold">{param.name}</h4>
                        <div className="flex gap-2">
                          <Badge variant="outline">{param.type}</Badge>
                          {param.isRequired && (
                            <Badge variant="secondary">Required</Badge>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        {param.description}
                      </p>
                      {param.defaultValue !== undefined && (
                        <p className="text-sm">
                          <span className="font-medium">Default:</span> {param.defaultValue}
                        </p>
                      )}
                      {param.validation && (
                        <div className="text-sm mt-2">
                          <span className="font-medium">Validation:</span>
                          <ul className="list-disc list-inside ml-4 text-muted-foreground">
                            {param.validation.min !== undefined && (
                              <li>Minimum: {param.validation.min}</li>
                            )}
                            {param.validation.max !== undefined && (
                              <li>Maximum: {param.validation.max}</li>
                            )}
                            <li>
                              Negative values: {param.validation.allowNegative ? 'Allowed' : 'Not allowed'}
                            </li>
                          </ul>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="examples">
          <Card>
            <CardHeader>
              <CardTitle>Usage Examples ({func.examples.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {func.examples.length === 0 ? (
                <p className="text-muted-foreground">No examples available for this function</p>
              ) : (
                <div className="space-y-6">
                  {func.examples.map((example, index) => (
                    <div key={index} className="p-4 border rounded-lg">
                      <h4 className="font-semibold mb-2">Example {index + 1}</h4>
                      <p className="text-muted-foreground mb-4">{example.description}</p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        <div>
                          <h5 className="font-medium mb-2">Inputs</h5>
                          <div className="space-y-1">
                            {Object.entries(example.inputs).map(([key, value]) => (
                              <div key={key} className="flex justify-between text-sm">
                                <span className="font-mono">{key}:</span>
                                <span className="font-mono">{value.toLocaleString()}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                        
                        <div>
                          <h5 className="font-medium mb-2">Result</h5>
                          <div className="text-2xl font-bold font-mono text-primary">
                            {example.result.toLocaleString()}
                          </div>
                        </div>
                      </div>

                      <div className="mb-4">
                        <h5 className="font-medium mb-2">Formula</h5>
                        <code className="block p-2 bg-muted rounded font-mono text-sm">
                          {example.formula}
                        </code>
                      </div>

                      {example.explanation && (
                        <div>
                          <h5 className="font-medium mb-2">Explanation</h5>
                          <p className="text-sm text-muted-foreground">
                            {example.explanation}
                          </p>
                        </div>
                      )}
                    </div>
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