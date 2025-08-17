import { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  Save, 
  Download, 
  Upload, 
  Share, 
  Copy, 
  Trash2, 
  Search, 
  Filter,
  FileText,
  Clock,
  User,
  Eye,
  Edit,
  Plus,
  FolderOpen
} from 'lucide-react'
import { RootState } from '@/store/store'
import { setModelConfig, resetCurrentModel } from '@/store/slices/financialModelSlice'
import { FinancialModel, ModelConfig } from '@/types/financial'
import { useToast } from '@/hooks/use-toast'

interface ModelManagerProps {
  onCreateNew: () => void
  onLoadModel: (model: FinancialModel) => void
}

export function ModelManager({ onCreateNew, onLoadModel }: ModelManagerProps) {
  const { toast } = useToast()
  const dispatch = useDispatch()
  const { currentModel } = useSelector((state: RootState) => state.financialModel)
  
  const [savedModels, setSavedModels] = useState<FinancialModel[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedType, setSelectedType] = useState<string>('all')
  const [sortBy, setSortBy] = useState<'name' | 'date' | 'type'>('date')
  const [isLoading, setIsLoading] = useState(false)
  const [showSaveDialog, setShowSaveDialog] = useState(false)
  const [showImportDialog, setShowImportDialog] = useState(false)

  // Load saved models on component mount
  useEffect(() => {
    loadSavedModels()
  }, [])

  const loadSavedModels = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/models')
      if (response.ok) {
        const models = await response.json()
        setSavedModels(models)
      }
    } catch (error) {
      console.error('Failed to load models:', error)
      toast({
        title: "Load Error",
        description: "Failed to load saved models",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const saveCurrentModel = async (name: string, description?: string) => {
    if (!currentModel.config) {
      toast({
        title: "Save Error",
        description: "No model to save",
        variant: "destructive"
      })
      return
    }

    setIsLoading(true)
    try {
      const modelToSave: FinancialModel = {
        id: currentModel.config.id,
        config: {
          ...currentModel.config,
          name,
          description,
          updatedAt: new Date()
        },
        lineItems: currentModel.lineItems,
        data: currentModel.data,
        customFunctions: [],
        calculationResults: {},
        metadata: {
          totalDataPoints: currentModel.data.length,
          completenessPercentage: 85,
          hasErrors: false,
          hasWarnings: false
        }
      }

      const response = await fetch('/api/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(modelToSave)
      })

      if (response.ok) {
        await loadSavedModels()
        setShowSaveDialog(false)
        toast({
          title: "Model Saved",
          description: `${name} has been saved successfully`
        })
      } else {
        throw new Error('Save failed')
      }
    } catch (error) {
      toast({
        title: "Save Error",
        description: "Failed to save model",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const deleteModel = async (modelId: string) => {
    if (!confirm('Are you sure you want to delete this model?')) return

    setIsLoading(true)
    try {
      const response = await fetch(`/api/models/${modelId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        await loadSavedModels()
        toast({
          title: "Model Deleted",
          description: "Model has been deleted successfully"
        })
      } else {
        throw new Error('Delete failed')
      }
    } catch (error) {
      toast({
        title: "Delete Error",
        description: "Failed to delete model",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const exportModel = (model: FinancialModel) => {
    const exportData = {
      ...model,
      exportedAt: new Date().toISOString(),
      version: '1.0'
    }
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${model.config.name.replace(/\s+/g, '-').toLowerCase()}.json`
    a.click()
    URL.revokeObjectURL(url)
    
    toast({
      title: "Model Exported",
      description: "Model has been exported successfully"
    })
  }

  const importModel = (file: File) => {
    const reader = new FileReader()
    reader.onload = async (e) => {
      try {
        const importedData = JSON.parse(e.target?.result as string)
        
        // Validate imported data structure
        if (!importedData.config || !importedData.lineItems) {
          throw new Error('Invalid model file format')
        }

        // Generate new ID for imported model
        const importedModel: FinancialModel = {
          ...importedData,
          id: `model_${Date.now()}`,
          config: {
            ...importedData.config,
            id: `model_${Date.now()}`,
            name: `${importedData.config.name} (Imported)`,
            createdAt: new Date(),
            updatedAt: new Date()
          }
        }

        // Save imported model
        const response = await fetch('/api/models', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(importedModel)
        })

        if (response.ok) {
          await loadSavedModels()
          setShowImportDialog(false)
          toast({
            title: "Model Imported",
            description: `${importedModel.config.name} has been imported successfully`
          })
        } else {
          throw new Error('Import failed')
        }
      } catch (error) {
        toast({
          title: "Import Error",
          description: "Failed to import model. Please check the file format.",
          variant: "destructive"
        })
      }
    }
    reader.readAsText(file)
  }

  // Filter and sort models
  const filteredModels = savedModels
    .filter(model => {
      const matchesSearch = model.config.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           (model.config.description || '').toLowerCase().includes(searchTerm.toLowerCase())
      const matchesType = selectedType === 'all' || model.config.outputType === selectedType
      return matchesSearch && matchesType
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.config.name.localeCompare(b.config.name)
        case 'date':
          return new Date(b.config.updatedAt).getTime() - new Date(a.config.updatedAt).getTime()
        case 'type':
          return a.config.outputType.localeCompare(b.config.outputType)
        default:
          return 0
      }
    })

  const outputTypes = Array.from(new Set(savedModels.map(model => model.config.outputType)))

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FolderOpen className="h-5 w-5" />
                Model Manager
              </CardTitle>
              <CardDescription>
                Save, load, and share your financial models
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowImportDialog(true)}>
                <Upload className="h-4 w-4 mr-1" />
                Import
              </Button>
              <Button variant="outline" size="sm" onClick={() => setShowSaveDialog(true)}>
                <Save className="h-4 w-4 mr-1" />
                Save Current
              </Button>
              <Button size="sm" onClick={onCreateNew}>
                <Plus className="h-4 w-4 mr-1" />
                New Model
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
                placeholder="Search models..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={selectedType} onValueChange={setSelectedType}>
              <SelectTrigger className="w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {outputTypes.map(type => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date">Sort by Date</SelectItem>
                <SelectItem value="name">Sort by Name</SelectItem>
                <SelectItem value="type">Sort by Type</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-primary">{savedModels.length}</div>
              <div className="text-sm text-muted-foreground">Saved Models</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{outputTypes.length}</div>
              <div className="text-sm text-muted-foreground">Model Types</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {savedModels.reduce((sum, model) => sum + model.lineItems.length, 0)}
              </div>
              <div className="text-sm text-muted-foreground">Total Line Items</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {savedModels.reduce((sum, model) => sum + model.data.length, 0)}
              </div>
              <div className="text-sm text-muted-foreground">Data Points</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Model Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <div className="col-span-full flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mr-3"></div>
            <span>Loading models...</span>
          </div>
        ) : filteredModels.length === 0 ? (
          <div className="col-span-full">
            <Card>
              <CardContent className="p-8 text-center">
                <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <h3 className="text-lg font-semibold mb-2">No Models Found</h3>
                <p className="text-muted-foreground mb-4">
                  {savedModels.length === 0 
                    ? "Create your first financial model to get started"
                    : "No models match your current filters"
                  }
                </p>
                <Button onClick={onCreateNew}>
                  <Plus className="h-4 w-4 mr-1" />
                  Create New Model
                </Button>
              </CardContent>
            </Card>
          </div>
        ) : (
          filteredModels.map((model) => (
            <ModelCard
              key={model.id}
              model={model}
              onLoad={() => onLoadModel(model)}
              onDelete={() => deleteModel(model.id)}
              onExport={() => exportModel(model)}
            />
          ))
        )}
      </div>

      {/* Save Dialog */}
      {showSaveDialog && (
        <SaveModelDialog
          currentModel={currentModel}
          onSave={saveCurrentModel}
          onCancel={() => setShowSaveDialog(false)}
        />
      )}

      {/* Import Dialog */}
      {showImportDialog && (
        <ImportModelDialog
          onImport={importModel}
          onCancel={() => setShowImportDialog(false)}
        />
      )}
    </div>
  )
}

// Individual Model Card Component
interface ModelCardProps {
  model: FinancialModel
  onLoad: () => void
  onDelete: () => void
  onExport: () => void
}

function ModelCard({ model, onLoad, onDelete, onExport }: ModelCardProps) {
  const formatDate = (date: Date | string): string => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const getCompletionPercentage = (): number => {
    const totalPossibleEntries = model.lineItems.length * (model.config.periods?.length || 1)
    return totalPossibleEntries > 0 ? (model.data.length / totalPossibleEntries) * 100 : 0
  }

  return (
    <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={onLoad}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg line-clamp-1">{model.config.name}</CardTitle>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="outline" className="text-xs">
                {model.config.outputType}
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {model.config.timePeriod}
              </Badge>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {model.config.description && (
          <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
            {model.config.description}
          </p>
        )}

        <div className="space-y-3">
          {/* Stats */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-muted-foreground">Line Items:</span>
              <div className="font-medium">{model.lineItems.length}</div>
            </div>
            <div>
              <span className="text-muted-foreground">Data Points:</span>
              <div className="font-medium">{model.data.length}</div>
            </div>
            <div>
              <span className="text-muted-foreground">Periods:</span>
              <div className="font-medium">{model.config.periods?.length || 0}</div>
            </div>
            <div>
              <span className="text-muted-foreground">Completion:</span>
              <div className="font-medium">{getCompletionPercentage().toFixed(0)}%</div>
            </div>
          </div>

          {/* Completion Bar */}
          <div>
            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
              <span>Data Completion</span>
              <span>{getCompletionPercentage().toFixed(0)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1.5">
              <div 
                className="bg-primary h-1.5 rounded-full transition-all"
                style={{ width: `${getCompletionPercentage()}%` }}
              />
            </div>
          </div>

          {/* Metadata */}
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatDate(model.config.updatedAt)}
            </div>
            <div className="flex items-center gap-1">
              <User className="h-3 w-3" />
              v{model.config.version || 1}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2 border-t" onClick={(e) => e.stopPropagation()}>
            <Button variant="outline" size="sm" className="flex-1" onClick={onLoad}>
              <Eye className="h-3 w-3 mr-1" />
              Open
            </Button>
            <Button variant="ghost" size="sm" onClick={onExport}>
              <Download className="h-3 w-3" />
            </Button>
            <Button variant="ghost" size="sm" onClick={onDelete} className="text-destructive">
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Save Model Dialog Component
interface SaveModelDialogProps {
  currentModel: any
  onSave: (name: string, description?: string) => void
  onCancel: () => void
}

function SaveModelDialog({ currentModel, onSave, onCancel }: SaveModelDialogProps) {
  const [name, setName] = useState(currentModel.config?.name || '')
  const [description, setDescription] = useState(currentModel.config?.description || '')

  const handleSave = () => {
    if (!name.trim()) return
    onSave(name.trim(), description.trim() || undefined)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <Card className="w-full max-w-md mx-4">
        <CardHeader>
          <CardTitle>Save Financial Model</CardTitle>
          <CardDescription>
            Save your current model for future use
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="text-sm font-medium">Model Name *</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter model name"
              className="mt-1"
            />
          </div>
          <div>
            <label className="text-sm font-medium">Description</label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your model (optional)"
              className="mt-1"
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!name.trim()}>
              <Save className="h-4 w-4 mr-1" />
              Save Model
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// Import Model Dialog Component
interface ImportModelDialogProps {
  onImport: (file: File) => void
  onCancel: () => void
}

function ImportModelDialog({ onImport, onCancel }: ImportModelDialogProps) {
  const [dragActive, setDragActive] = useState(false)

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      onImport(e.dataTransfer.files[0])
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onImport(e.target.files[0])
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <Card className="w-full max-w-md mx-4">
        <CardHeader>
          <CardTitle>Import Financial Model</CardTitle>
          <CardDescription>
            Import a previously exported model file
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
              dragActive 
                ? 'border-primary bg-primary/5' 
                : 'border-muted-foreground/25 hover:border-primary/50'
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-sm text-muted-foreground mb-4">
              Drag and drop your model file here, or click to browse
            </p>
            <input
              type="file"
              accept=".json"
              onChange={handleFileSelect}
              className="hidden"
              id="file-input"
            />
            <Button variant="outline" onClick={() => document.getElementById('file-input')?.click()}>
              Choose File
            </Button>
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}