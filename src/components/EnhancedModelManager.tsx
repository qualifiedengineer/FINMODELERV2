import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  FileSpreadsheet, 
  Upload, 
  FolderOpen, 
  Plus,
  Database,
  Import
} from 'lucide-react'
import { ModelManager } from './ModelManager'
import { DataImporter } from './DataImporter'
import { FinancialModel } from '@/types/financial'
import { 
  setModelConfig, 
  addLineItem, 
  updateDataEntry,
  resetCurrentModel 
} from '@/store/slices/financialModelSlice'
import { useToast } from '@/hooks/use-toast'

interface EnhancedModelManagerProps {
  onCreateNew: () => void
  onLoadModel: (model: FinancialModel) => void
}

interface ImportResult {
  lineItems: any[]
  dataEntries: any[]
  periods: any[]
  modelConfig: {
    name: string
    description?: string
    outputType: any
    timePeriod: any
  }
}

export function EnhancedModelManager({ onCreateNew, onLoadModel }: EnhancedModelManagerProps) {
  const dispatch = useDispatch()
  const { toast } = useToast()
  const [activeTab, setActiveTab] = useState('models')
  const [showDataImporter, setShowDataImporter] = useState(false)

  const handleDataImport = async (importResult: ImportResult) => {
    try {
      // Create new model configuration
      const modelConfig = {
        id: `model_${Date.now()}`,
        name: importResult.modelConfig.name,
        description: importResult.modelConfig.description,
        timePeriod: importResult.modelConfig.timePeriod,
        outputType: importResult.modelConfig.outputType,
        periods: importResult.periods,
        createdAt: new Date(),
        updatedAt: new Date(),
        version: 1
      }

      // Reset current model and set new configuration
      dispatch(resetCurrentModel())
      dispatch(setModelConfig(modelConfig))

      // Add imported line items
      importResult.lineItems.forEach(lineItem => {
        dispatch(addLineItem(lineItem))
      })

      // Add imported data entries
      importResult.dataEntries.forEach(dataEntry => {
        dispatch(updateDataEntry(dataEntry))
      })

      // Save the imported model
      const newModel: FinancialModel = {
        id: modelConfig.id,
        config: modelConfig,
        lineItems: importResult.lineItems,
        data: importResult.dataEntries,
        customFunctions: [],
        calculationResults: {},
        metadata: {
          totalDataPoints: importResult.dataEntries.length,
          completenessPercentage: 100,
          hasErrors: false,
          hasWarnings: false
        }
      }

      // Save to backend
      const response = await fetch('/api/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newModel)
      })

      if (response.ok) {
        setShowDataImporter(false)
        setActiveTab('models')
        
        toast({
          title: "Import Successful",
          description: `Created model "${modelConfig.name}" with ${importResult.lineItems.length} line items and ${importResult.dataEntries.length} data points`
        })

        // Load the newly created model
        onLoadModel(newModel)
      } else {
        throw new Error('Failed to save imported model')
      }
    } catch (error) {
      toast({
        title: "Import Error",
        description: "Failed to create model from imported data",
        variant: "destructive"
      })
    }
  }

  if (showDataImporter) {
    return (
      <DataImporter
        onImportComplete={handleDataImport}
        onCancel={() => setShowDataImporter(false)}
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
                <Database className="h-5 w-5" />
                Financial Model Manager
              </CardTitle>
              <CardDescription>
                Create, import, and manage your financial models
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={() => setShowDataImporter(true)}
                className="flex items-center gap-2"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Import Data
              </Button>
              <Button onClick={onCreateNew} className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                New Model
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="models" className="flex items-center gap-2">
            <FolderOpen className="h-4 w-4" />
            Saved Models
          </TabsTrigger>
          <TabsTrigger value="import" className="flex items-center gap-2">
            <Import className="h-4 w-4" />
            Import Options
          </TabsTrigger>
          <TabsTrigger value="templates" className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4" />
            Templates
          </TabsTrigger>
        </TabsList>

        <TabsContent value="models" className="mt-6">
          <ModelManager 
            onCreateNew={onCreateNew}
            onLoadModel={onLoadModel}
          />
        </TabsContent>

        <TabsContent value="import" className="mt-6">
          <ImportOptionsTab onStartImport={() => setShowDataImporter(true)} />
        </TabsContent>

        <TabsContent value="templates" className="mt-6">
          <TemplatesTab onCreateFromTemplate={onCreateNew} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

// Import Options Tab
interface ImportOptionsTabProps {
  onStartImport: () => void
}

function ImportOptionsTab({ onStartImport }: ImportOptionsTabProps) {
  const importOptions = [
    {
      title: "Excel/CSV Import",
      description: "Import financial data from Excel spreadsheets or CSV files",
      icon: FileSpreadsheet,
      features: [
        "Support for .xlsx, .xls, and .csv files",
        "Intelligent column mapping",
        "Automatic data type detection",
        "Preview before import",
        "Flexible period configuration"
      ],
      action: onStartImport,
      buttonText: "Import from Excel/CSV"
    },
    {
      title: "JSON Model Import",
      description: "Import previously exported financial models",
      icon: Upload,
      features: [
        "Full model structure preservation",
        "Custom functions included",
        "Calculation history maintained",
        "Metadata and settings restored"
      ],
      action: () => {}, // This would trigger the existing JSON import
      buttonText: "Import JSON Model"
    }
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {importOptions.map((option, index) => {
        const Icon = option.icon
        return (
          <Card key={index} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Icon className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg">{option.title}</CardTitle>
                  <CardDescription>{option.description}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">Features:</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    {option.features.map((feature, featureIndex) => (
                      <li key={featureIndex} className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-primary rounded-full" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
                <Button onClick={option.action} className="w-full">
                  {option.buttonText}
                </Button>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

// Templates Tab
interface TemplatesTabProps {
  onCreateFromTemplate: () => void
}

function TemplatesTab({ onCreateFromTemplate }: TemplatesTabProps) {
  const templates = [
    {
      name: "Income Statement",
      description: "Standard profit & loss statement template",
      lineItems: 15,
      periods: "Quarterly",
      complexity: "Basic"
    },
    {
      name: "Balance Sheet",
      description: "Assets, liabilities, and equity template",
      lineItems: 25,
      periods: "Annual",
      complexity: "Intermediate"
    },
    {
      name: "Cash Flow Statement",
      description: "Operating, investing, and financing activities",
      lineItems: 20,
      periods: "Monthly",
      complexity: "Intermediate"
    },
    {
      name: "Budget Planning",
      description: "Comprehensive budget planning template",
      lineItems: 30,
      periods: "Monthly",
      complexity: "Advanced"
    },
    {
      name: "Break-Even Analysis",
      description: "Calculate break-even points and scenarios",
      lineItems: 10,
      periods: "Scenario-based",
      complexity: "Basic"
    },
    {
      name: "Financial Forecast",
      description: "Multi-year financial forecasting model",
      lineItems: 35,
      periods: "Annual",
      complexity: "Advanced"
    }
  ]

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-lg font-semibold mb-2">Financial Model Templates</h3>
        <p className="text-muted-foreground">
          Start with pre-built templates designed for common financial modeling scenarios
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates.map((template, index) => (
          <Card key={index} className="hover:shadow-md transition-shadow cursor-pointer" onClick={onCreateFromTemplate}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{template.name}</CardTitle>
              <CardDescription className="text-sm">{template.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Line Items:</span>
                    <div className="font-medium">{template.lineItems}</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Periods:</span>
                    <div className="font-medium">{template.periods}</div>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div className="text-sm">
                    <span className="text-muted-foreground">Complexity:</span>
                    <span className={`ml-1 font-medium ${
                      template.complexity === 'Basic' ? 'text-green-600' :
                      template.complexity === 'Intermediate' ? 'text-yellow-600' :
                      'text-red-600'
                    }`}>
                      {template.complexity}
                    </span>
                  </div>
                  <Button size="sm" variant="outline">
                    Use Template
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="p-6 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-blue-100 rounded-lg">
            <FileSpreadsheet className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h4 className="font-semibold text-blue-900 mb-1">Custom Template Creation</h4>
            <p className="text-blue-800 text-sm mb-3">
              Need a specific template? You can create custom templates by building a model and saving it as a template for future use.
            </p>
            <Button variant="outline" size="sm" className="border-blue-300 text-blue-700 hover:bg-blue-100">
              Learn More
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}