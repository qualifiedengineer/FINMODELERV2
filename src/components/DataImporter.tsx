import { useState, useCallback } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { 
  Upload, 
  FileSpreadsheet, 
  CheckCircle, 
  AlertTriangle, 
  Eye,
  Download,
  Settings,
  Mapping,
  ArrowRight,
  X,
  Info
} from 'lucide-react'
import { LineItem, DataEntry, TimePeriod, OutputType, TimePeriodType } from '@/types/financial'
import { useToast } from '@/hooks/use-toast'

interface DataImporterProps {
  onImportComplete: (data: ImportResult) => void
  onCancel: () => void
}

interface ImportResult {
  lineItems: LineItem[]
  dataEntries: DataEntry[]
  periods: TimePeriod[]
  modelConfig: {
    name: string
    description?: string
    outputType: OutputType
    timePeriod: TimePeriodType
  }
}

interface ParsedData {
  headers: string[]
  rows: (string | number)[][]
  fileName: string
}

interface ColumnMapping {
  sourceColumn: string
  sourceIndex: number
  targetType: 'lineItem' | 'period' | 'value' | 'category' | 'notes' | 'skip'
  dataType: 'text' | 'number' | 'date' | 'currency'
  periodInfo?: {
    label: string
    type: 'forecast' | 'actual'
    date?: Date
  }
}

interface ImportSettings {
  hasHeaders: boolean
  headerRow: number
  dataStartRow: number
  skipEmptyRows: boolean
  autoDetectTypes: boolean
  defaultDataType: 'forecast' | 'actual'
  modelName: string
  modelDescription: string
  outputType: OutputType
  timePeriod: TimePeriodType
}

export function DataImporter({ onImportComplete, onCancel }: DataImporterProps) {
  const { toast } = useToast()
  
  const [step, setStep] = useState<'upload' | 'configure' | 'map' | 'preview' | 'complete'>('upload')
  const [parsedData, setParsedData] = useState<ParsedData | null>(null)
  const [columnMappings, setColumnMappings] = useState<ColumnMapping[]>([])
  const [importSettings, setImportSettings] = useState<ImportSettings>({
    hasHeaders: true,
    headerRow: 1,
    dataStartRow: 2,
    skipEmptyRows: true,
    autoDetectTypes: true,
    defaultDataType: 'actual',
    modelName: '',
    modelDescription: '',
    outputType: 'Custom',
    timePeriod: 'MoM'
  })
  const [previewData, setPreviewData] = useState<any[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [validationErrors, setValidationErrors] = useState<string[]>([])

  // File upload and parsing
  const handleFileUpload = useCallback(async (file: File) => {
    if (!file.name.match(/\.(xlsx?|csv)$/i)) {
      toast({
        title: "Invalid File Type",
        description: "Please upload an Excel (.xlsx, .xls) or CSV file",
        variant: "destructive"
      })
      return
    }

    setIsProcessing(true)
    try {
      let data: ParsedData

      if (file.name.toLowerCase().endsWith('.csv')) {
        data = await parseCSV(file)
      } else {
        data = await parseExcel(file)
      }

      setParsedData(data)
      setImportSettings(prev => ({
        ...prev,
        modelName: prev.modelName || `Imported from ${data.fileName}`
      }))
      
      // Auto-detect column mappings
      autoDetectMappings(data.headers)
      
      setStep('configure')
      toast({
        title: "File Loaded Successfully",
        description: `Found ${data.rows.length} rows with ${data.headers.length} columns`
      })
    } catch (error) {
      toast({
        title: "Import Error",
        description: "Failed to parse file. Please check the file format.",
        variant: "destructive"
      })
    } finally {
      setIsProcessing(false)
    }
  }, [toast])

  // Parse CSV file
  const parseCSV = async (file: File): Promise<ParsedData> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const text = e.target?.result as string
          const lines = text.split('\n').filter(line => line.trim())
          
          if (lines.length === 0) {
            throw new Error('Empty file')
          }

          // Parse CSV (simple implementation - could be enhanced with proper CSV parser)
          const rows = lines.map(line => {
            const cells = []
            let current = ''
            let inQuotes = false
            
            for (let i = 0; i < line.length; i++) {
              const char = line[i]
              if (char === '"') {
                inQuotes = !inQuotes
              } else if (char === ',' && !inQuotes) {
                cells.push(parseCell(current.trim()))
                current = ''
              } else {
                current += char
              }
            }
            cells.push(parseCell(current.trim()))
            return cells
          })

          const headers = rows[0]?.map(cell => String(cell)) || []
          const dataRows = rows.slice(1)

          resolve({
            headers,
            rows: dataRows,
            fileName: file.name
          })
        } catch (error) {
          reject(error)
        }
      }
      reader.onerror = () => reject(new Error('Failed to read file'))
      reader.readAsText(file)
    })
  }

  // Parse Excel file (mock implementation - would use xlsx library in real app)
  const parseExcel = async (file: File): Promise<ParsedData> => {
    // In a real implementation, you would use the xlsx library:
    // import * as XLSX from 'xlsx'
    // const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' })
    // const worksheet = workbook.Sheets[workbook.SheetNames[0]]
    // const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 })
    
    // Mock implementation for demonstration
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          headers: ['Line Item', 'Q1 2023', 'Q2 2023', 'Q3 2023', 'Q4 2023', 'Category', 'Notes'],
          rows: [
            ['Revenue', 100000, 120000, 110000, 130000, 'Income', 'Primary revenue stream'],
            ['Cost of Goods Sold', 60000, 70000, 65000, 75000, 'Expense', 'Direct costs'],
            ['Gross Profit', 40000, 50000, 45000, 55000, 'Calculated', 'Revenue - COGS'],
            ['Operating Expenses', 25000, 28000, 26000, 30000, 'Expense', 'General expenses'],
            ['Net Income', 15000, 22000, 19000, 25000, 'Calculated', 'Final profit']
          ],
          fileName: file.name
        })
      }, 1000)
    })
  }

  // Parse individual cell value
  const parseCell = (value: string): string | number => {
    if (!value || value === '') return ''
    
    // Try to parse as number
    const numValue = parseFloat(value.replace(/[,$%]/g, ''))
    if (!isNaN(numValue) && isFinite(numValue)) {
      return numValue
    }
    
    return value
  }

  // Auto-detect column mappings
  const autoDetectMappings = (headers: string[]) => {
    const mappings: ColumnMapping[] = headers.map((header, index) => {
      const lowerHeader = header.toLowerCase()
      let targetType: ColumnMapping['targetType'] = 'skip'
      let dataType: ColumnMapping['dataType'] = 'text'
      let periodInfo: ColumnMapping['periodInfo'] | undefined

      // Detect line item columns
      if (lowerHeader.includes('item') || lowerHeader.includes('account') || 
          lowerHeader.includes('description') || lowerHeader.includes('name')) {
        targetType = 'lineItem'
        dataType = 'text'
      }
      // Detect category columns
      else if (lowerHeader.includes('category') || lowerHeader.includes('type') || 
               lowerHeader.includes('class')) {
        targetType = 'category'
        dataType = 'text'
      }
      // Detect notes columns
      else if (lowerHeader.includes('note') || lowerHeader.includes('comment') || 
               lowerHeader.includes('description')) {
        targetType = 'notes'
        dataType = 'text'
      }
      // Detect period/date columns (could be period labels or actual dates)
      else if (lowerHeader.match(/\d{4}/) || lowerHeader.includes('q') || 
               lowerHeader.includes('month') || lowerHeader.includes('year')) {
        targetType = 'period'
        dataType = 'currency'
        periodInfo = {
          label: header,
          type: importSettings.defaultDataType,
          date: parsePeriodDate(header)
        }
      }
      // Default to value for numeric-looking headers
      else if (!isNaN(parseFloat(header)) || lowerHeader.match(/\d/)) {
        targetType = 'value'
        dataType = 'currency'
      }

      return {
        sourceColumn: header,
        sourceIndex: index,
        targetType,
        dataType,
        periodInfo
      }
    })

    setColumnMappings(mappings)
  }

  // Parse period date from header
  const parsePeriodDate = (header: string): Date | undefined => {
    // Simple date parsing - could be enhanced
    const yearMatch = header.match(/\d{4}/)
    if (yearMatch) {
      const year = parseInt(yearMatch[0])
      const quarterMatch = header.match(/q(\d)/i)
      if (quarterMatch) {
        const quarter = parseInt(quarterMatch[1])
        return new Date(year, (quarter - 1) * 3, 1)
      }
      return new Date(year, 0, 1)
    }
    return undefined
  }

  // Update column mapping
  const updateColumnMapping = (index: number, updates: Partial<ColumnMapping>) => {
    setColumnMappings(prev => prev.map((mapping, i) => 
      i === index ? { ...mapping, ...updates } : mapping
    ))
  }

  // Generate preview data
  const generatePreview = () => {
    if (!parsedData) return

    const errors: string[] = []
    const preview: any[] = []

    // Validate mappings
    const lineItemMappings = columnMappings.filter(m => m.targetType === 'lineItem')
    const periodMappings = columnMappings.filter(m => m.targetType === 'period')
    
    if (lineItemMappings.length === 0) {
      errors.push('At least one column must be mapped to "Line Item"')
    }
    if (periodMappings.length === 0) {
      errors.push('At least one column must be mapped to a period')
    }

    setValidationErrors(errors)
    
    if (errors.length > 0) {
      return
    }

    // Generate preview rows
    const dataRows = parsedData.rows.slice(importSettings.dataStartRow - 2, importSettings.dataStartRow + 3)
    
    dataRows.forEach((row, rowIndex) => {
      if (importSettings.skipEmptyRows && row.every(cell => !cell)) return

      const previewRow: any = { _rowIndex: importSettings.dataStartRow + rowIndex }
      
      columnMappings.forEach((mapping, colIndex) => {
        if (mapping.targetType !== 'skip' && row[colIndex] !== undefined) {
          previewRow[mapping.targetType] = row[colIndex]
          if (mapping.periodInfo) {
            previewRow.periodLabel = mapping.periodInfo.label
            previewRow.periodType = mapping.periodInfo.type
          }
        }
      })
      
      preview.push(previewRow)
    })

    setPreviewData(preview)
    setStep('preview')
  }

  // Process the import
  const processImport = async () => {
    if (!parsedData) return

    setIsProcessing(true)
    try {
      const lineItems: LineItem[] = []
      const dataEntries: DataEntry[] = []
      const periods: TimePeriod[] = []
      
      const lineItemMap = new Map<string, string>()
      const periodMap = new Map<string, string>()

      // Create periods from column mappings
      columnMappings
        .filter(m => m.targetType === 'period' && m.periodInfo)
        .forEach((mapping, index) => {
          const periodId = `period_${Date.now()}_${index}`
          periodMap.set(mapping.sourceColumn, periodId)
          
          periods.push({
            id: periodId,
            label: mapping.periodInfo!.label,
            startDate: mapping.periodInfo!.date || new Date(),
            endDate: mapping.periodInfo!.date || new Date(),
            type: mapping.periodInfo!.type,
            sortOrder: index + 1
          })
        })

      // Process data rows
      const dataRows = parsedData.rows.slice(importSettings.dataStartRow - 2)
      
      dataRows.forEach((row, rowIndex) => {
        if (importSettings.skipEmptyRows && row.every(cell => !cell)) return

        let lineItemName = ''
        let category = 'Imported'
        let notes = ''

        // Extract line item info
        columnMappings.forEach((mapping, colIndex) => {
          const cellValue = row[colIndex]
          if (!cellValue) return

          switch (mapping.targetType) {
            case 'lineItem':
              lineItemName = String(cellValue)
              break
            case 'category':
              category = String(cellValue)
              break
            case 'notes':
              notes = String(cellValue)
              break
          }
        })

        if (!lineItemName) return

        // Create line item if not exists
        if (!lineItemMap.has(lineItemName)) {
          const lineItemId = `item_${Date.now()}_${lineItems.length}`
          lineItemMap.set(lineItemName, lineItemId)
          
          lineItems.push({
            id: lineItemId,
            name: lineItemName.toLowerCase().replace(/\s+/g, '_'),
            displayName: lineItemName,
            category,
            isCustom: true,
            formula: undefined,
            description: notes || `Imported from ${parsedData.fileName}`,
            dataType: 'currency',
            dependencies: [],
            isCalculated: false,
            isRequired: false,
            sortOrder: lineItems.length + 1,
            formatting: {
              decimals: 2,
              showCurrency: true,
              showPercentage: false,
              negativeInParentheses: true
            }
          })
        }

        // Create data entries for each period column
        columnMappings.forEach((mapping, colIndex) => {
          if (mapping.targetType === 'period' && row[colIndex] !== undefined) {
            const lineItemId = lineItemMap.get(lineItemName)
            const periodId = periodMap.get(mapping.sourceColumn)
            const value = typeof row[colIndex] === 'number' ? row[colIndex] : parseFloat(String(row[colIndex])) || 0
            
            if (lineItemId && periodId) {
              dataEntries.push({
                id: `entry_${Date.now()}_${dataEntries.length}`,
                lineItemId,
                periodId,
                value,
                type: mapping.periodInfo?.type || importSettings.defaultDataType,
                notes,
                source: `Imported from ${parsedData.fileName}`,
                lastModified: new Date(),
                isLocked: false
              })
            }
          }
        })
      })

      const importResult: ImportResult = {
        lineItems,
        dataEntries,
        periods,
        modelConfig: {
          name: importSettings.modelName,
          description: importSettings.modelDescription,
          outputType: importSettings.outputType,
          timePeriod: importSettings.timePeriod
        }
      }

      onImportComplete(importResult)
      
      toast({
        title: "Import Successful",
        description: `Imported ${lineItems.length} line items with ${dataEntries.length} data points across ${periods.length} periods`
      })
    } catch (error) {
      toast({
        title: "Import Error",
        description: "Failed to process data. Please check your mappings and try again.",
        variant: "destructive"
      })
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5" />
                Import Financial Data
              </CardTitle>
              <CardDescription>
                Import financial data from Excel or CSV files
              </CardDescription>
            </div>
            <Button variant="outline" onClick={onCancel}>
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Progress Steps */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            {[
              { key: 'upload', label: 'Upload File', icon: Upload },
              { key: 'configure', label: 'Configure', icon: Settings },
              { key: 'map', label: 'Map Columns', icon: Mapping },
              { key: 'preview', label: 'Preview', icon: Eye },
              { key: 'complete', label: 'Complete', icon: CheckCircle }
            ].map((stepInfo, index) => {
              const isActive = step === stepInfo.key
              const isCompleted = ['upload', 'configure', 'map', 'preview'].indexOf(step) > index
              const Icon = stepInfo.icon
              
              return (
                <div key={stepInfo.key} className="flex items-center">
                  <div className={`flex items-center justify-center w-8 h-8 rounded-full border-2 ${
                    isActive ? 'border-primary bg-primary text-primary-foreground' :
                    isCompleted ? 'border-green-500 bg-green-500 text-white' :
                    'border-muted-foreground text-muted-foreground'
                  }`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className={`ml-2 text-sm ${isActive ? 'font-medium' : 'text-muted-foreground'}`}>
                    {stepInfo.label}
                  </span>
                  {index < 4 && (
                    <ArrowRight className="h-4 w-4 mx-4 text-muted-foreground" />
                  )}
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Step Content */}
      {step === 'upload' && (
        <UploadStep 
          onFileUpload={handleFileUpload}
          isProcessing={isProcessing}
        />
      )}

      {step === 'configure' && parsedData && (
        <ConfigureStep
          parsedData={parsedData}
          settings={importSettings}
          onSettingsChange={setImportSettings}
          onNext={() => setStep('map')}
          onBack={() => setStep('upload')}
        />
      )}

      {step === 'map' && (
        <MappingStep
          columnMappings={columnMappings}
          onMappingChange={updateColumnMapping}
          validationErrors={validationErrors}
          onNext={generatePreview}
          onBack={() => setStep('configure')}
        />
      )}

      {step === 'preview' && (
        <PreviewStep
          previewData={previewData}
          settings={importSettings}
          onImport={processImport}
          onBack={() => setStep('map')}
          isProcessing={isProcessing}
        />
      )}
    </div>
  )
}

// Upload Step Component
interface UploadStepProps {
  onFileUpload: (file: File) => void
  isProcessing: boolean
}

function UploadStep({ onFileUpload, isProcessing }: UploadStepProps) {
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
      onFileUpload(e.dataTransfer.files[0])
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Upload Your Data File</CardTitle>
        <CardDescription>
          Select an Excel (.xlsx, .xls) or CSV file containing your financial data
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div
          className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${
            dragActive 
              ? 'border-primary bg-primary/5' 
              : 'border-muted-foreground/25 hover:border-primary/50'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <FileSpreadsheet className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-lg font-semibold mb-2">
            {isProcessing ? 'Processing File...' : 'Drop your file here'}
          </h3>
          <p className="text-muted-foreground mb-6">
            {isProcessing 
              ? 'Please wait while we parse your data'
              : 'Drag and drop your Excel or CSV file, or click to browse'
            }
          </p>
          
          {!isProcessing && (
            <>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={(e) => e.target.files?.[0] && onFileUpload(e.target.files[0])}
                className="hidden"
                id="file-input"
              />
              <Button 
                variant="outline" 
                onClick={() => document.getElementById('file-input')?.click()}
              >
                <Upload className="h-4 w-4 mr-2" />
                Choose File
              </Button>
            </>
          )}
          
          {isProcessing && (
            <div className="flex items-center justify-center">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mr-3" />
              <span>Processing...</span>
            </div>
          )}
        </div>

        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-blue-600 mt-0.5" />
            <div className="text-blue-900">
              <h4 className="font-medium mb-1">Supported File Formats</h4>
              <ul className="text-sm space-y-1">
                <li>• Excel files (.xlsx, .xls)</li>
                <li>• CSV files (.csv)</li>
                <li>• Files should have headers in the first row</li>
                <li>• Financial data should be in numeric format</li>
              </ul>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Configure Step Component
interface ConfigureStepProps {
  parsedData: ParsedData
  settings: ImportSettings
  onSettingsChange: (settings: ImportSettings) => void
  onNext: () => void
  onBack: () => void
}

function ConfigureStep({ parsedData, settings, onSettingsChange, onNext, onBack }: ConfigureStepProps) {
  const updateSetting = (key: keyof ImportSettings, value: any) => {
    onSettingsChange({ ...settings, [key]: value })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Configure Import Settings</CardTitle>
        <CardDescription>
          Configure how your data should be interpreted and imported
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* File Settings */}
          <div className="space-y-4">
            <h4 className="font-semibold">File Structure</h4>
            
            <div className="flex items-center space-x-2">
              <Checkbox
                id="has-headers"
                checked={settings.hasHeaders}
                onCheckedChange={(checked) => updateSetting('hasHeaders', !!checked)}
              />
              <Label htmlFor="has-headers">File has headers</Label>
            </div>

            <div>
              <Label>Header Row</Label>
              <Input
                type="number"
                value={settings.headerRow}
                onChange={(e) => updateSetting('headerRow', parseInt(e.target.value) || 1)}
                min={1}
                className="mt-1"
              />
            </div>

            <div>
              <Label>Data Starts at Row</Label>
              <Input
                type="number"
                value={settings.dataStartRow}
                onChange={(e) => updateSetting('dataStartRow', parseInt(e.target.value) || 2)}
                min={1}
                className="mt-1"
              />
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="skip-empty"
                checked={settings.skipEmptyRows}
                onCheckedChange={(checked) => updateSetting('skipEmptyRows', !!checked)}
              />
              <Label htmlFor="skip-empty">Skip empty rows</Label>
            </div>
          </div>

          {/* Model Settings */}
          <div className="space-y-4">
            <h4 className="font-semibold">Model Configuration</h4>
            
            <div>
              <Label>Model Name *</Label>
              <Input
                value={settings.modelName}
                onChange={(e) => updateSetting('modelName', e.target.value)}
                placeholder="Enter model name"
                className="mt-1"
              />
            </div>

            <div>
              <Label>Description</Label>
              <Textarea
                value={settings.modelDescription}
                onChange={(e) => updateSetting('modelDescription', e.target.value)}
                placeholder="Describe your model (optional)"
                className="mt-1"
                rows={2}
              />
            </div>

            <div>
              <Label>Output Type</Label>
              <Select 
                value={settings.outputType} 
                onValueChange={(value: OutputType) => updateSetting('outputType', value)}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="IncomeStatement">Income Statement</SelectItem>
                  <SelectItem value="BalanceSheet">Balance Sheet</SelectItem>
                  <SelectItem value="CashFlow">Cash Flow</SelectItem>
                  <SelectItem value="Custom">Custom Model</SelectItem>
                  <SelectItem value="Forecasting">Forecasting</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Time Period</Label>
              <Select 
                value={settings.timePeriod} 
                onValueChange={(value: TimePeriodType) => updateSetting('timePeriod', value)}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="YoY">Year over Year</SelectItem>
                  <SelectItem value="QoQ">Quarter over Quarter</SelectItem>
                  <SelectItem value="MoM">Month over Month</SelectItem>
                  <SelectItem value="WoW">Week over Week</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Default Data Type</Label>
              <Select 
                value={settings.defaultDataType} 
                onValueChange={(value: 'forecast' | 'actual') => updateSetting('defaultDataType', value)}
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
        </div>

        {/* File Preview */}
        <div>
          <h4 className="font-semibold mb-3">File Preview</h4>
          <div className="border rounded-lg overflow-hidden">
            <div className="bg-muted p-2 text-sm font-medium">
              {parsedData.fileName} - {parsedData.rows.length} rows, {parsedData.headers.length} columns
            </div>
            <div className="overflow-x-auto max-h-48">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    {parsedData.headers.map((header, index) => (
                      <th key={index} className="p-2 text-left border-r border-border">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {parsedData.rows.slice(0, 3).map((row, rowIndex) => (
                    <tr key={rowIndex} className="border-t border-border">
                      {row.map((cell, cellIndex) => (
                        <td key={cellIndex} className="p-2 border-r border-border">
                          {String(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="flex justify-between">
          <Button variant="outline" onClick={onBack}>
            Back
          </Button>
          <Button onClick={onNext} disabled={!settings.modelName.trim()}>
            Next: Map Columns
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

// Mapping Step Component
interface MappingStepProps {
  columnMappings: ColumnMapping[]
  onMappingChange: (index: number, updates: Partial<ColumnMapping>) => void
  validationErrors: string[]
  onNext: () => void
  onBack: () => void
}

function MappingStep({ columnMappings, onMappingChange, validationErrors, onNext, onBack }: MappingStepProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Map Columns to Fields</CardTitle>
        <CardDescription>
          Map your file columns to the appropriate financial model fields
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {validationErrors.length > 0 && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <span className="font-medium text-red-900">Validation Errors</span>
            </div>
            <ul className="text-red-800 text-sm space-y-1">
              {validationErrors.map((error, index) => (
                <li key={index}>• {error}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="space-y-3">
          {columnMappings.map((mapping, index) => (
            <div key={index} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center p-4 border rounded-lg">
              <div>
                <Label className="text-sm font-medium">Source Column</Label>
                <div className="font-mono text-sm bg-muted p-2 rounded mt-1">
                  {mapping.sourceColumn}
                </div>
              </div>
              
              <div>
                <Label className="text-sm font-medium">Map To</Label>
                <Select 
                  value={mapping.targetType} 
                  onValueChange={(value: ColumnMapping['targetType']) => 
                    onMappingChange(index, { targetType: value })
                  }
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lineItem">Line Item Name</SelectItem>
                    <SelectItem value="period">Period/Value</SelectItem>
                    <SelectItem value="category">Category</SelectItem>
                    <SelectItem value="notes">Notes</SelectItem>
                    <SelectItem value="skip">Skip Column</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-sm font-medium">Data Type</Label>
                <Select 
                  value={mapping.dataType} 
                  onValueChange={(value: ColumnMapping['dataType']) => 
                    onMappingChange(index, { dataType: value })
                  }
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text">Text</SelectItem>
                    <SelectItem value="number">Number</SelectItem>
                    <SelectItem value="currency">Currency</SelectItem>
                    <SelectItem value="date">Date</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-sm font-medium">Status</Label>
                <div className="mt-1">
                  <Badge 
                    variant={mapping.targetType === 'skip' ? 'secondary' : 'default'}
                    className="text-xs"
                  >
                    {mapping.targetType === 'skip' ? 'Skipped' : 'Mapped'}
                  </Badge>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-blue-600 mt-0.5" />
            <div className="text-blue-900">
              <h4 className="font-medium mb-1">Mapping Guidelines</h4>
              <ul className="text-sm space-y-1">
                <li>• At least one column must be mapped to "Line Item Name"</li>
                <li>• Period columns will create time periods in your model</li>
                <li>• Category mapping helps organize your line items</li>
                <li>• Skip columns that aren't needed for your model</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex justify-between">
          <Button variant="outline" onClick={onBack}>
            Back
          </Button>
          <Button onClick={onNext} disabled={validationErrors.length > 0}>
            Next: Preview Import
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

// Preview Step Component
interface PreviewStepProps {
  previewData: any[]
  settings: ImportSettings
  onImport: () => void
  onBack: () => void
  isProcessing: boolean
}

function PreviewStep({ previewData, settings, onImport, onBack, isProcessing }: PreviewStepProps) {
  const estimatedLineItems = new Set(previewData.map(row => row.lineItem).filter(Boolean)).size
  const estimatedDataPoints = previewData.filter(row => row.value !== undefined).length

  return (
    <Card>
      <CardHeader>
        <CardTitle>Preview Import</CardTitle>
        <CardDescription>
          Review how your data will be imported (showing first 5 rows)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Import Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{estimatedLineItems}</div>
            <div className="text-sm text-blue-800">Line Items</div>
          </div>
          <div className="text-center p-3 bg-green-50 border border-green-200 rounded-lg">
            <div className="text-2xl font-bold text-green-600">{estimatedDataPoints}</div>
            <div className="text-sm text-green-800">Data Points</div>
          </div>
          <div className="text-center p-3 bg-purple-50 border border-purple-200 rounded-lg">
            <div className="text-2xl font-bold text-purple-600">{settings.outputType}</div>
            <div className="text-sm text-purple-800">Model Type</div>
          </div>
          <div className="text-center p-3 bg-orange-50 border border-orange-200 rounded-lg">
            <div className="text-2xl font-bold text-orange-600">{settings.timePeriod}</div>
            <div className="text-sm text-orange-800">Time Period</div>
          </div>
        </div>

        {/* Model Info */}
        <div className="p-4 bg-muted rounded-lg">
          <h4 className="font-semibold mb-2">Model Configuration</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Name:</span>
              <div className="font-medium">{settings.modelName}</div>
            </div>
            <div>
              <span className="text-muted-foreground">Default Data Type:</span>
              <div className="font-medium capitalize">{settings.defaultDataType}</div>
            </div>
            {settings.modelDescription && (
              <div className="md:col-span-2">
                <span className="text-muted-foreground">Description:</span>
                <div className="font-medium">{settings.modelDescription}</div>
              </div>
            )}
          </div>
        </div>

        {/* Data Preview */}
        <div>
          <h4 className="font-semibold mb-3">Data Preview</h4>
          <div className="overflow-x-auto border rounded-lg">
            <table className="w-full text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="p-3 text-left border-r border-border">Row</th>
                  <th className="p-3 text-left border-r border-border">Line Item</th>
                  <th className="p-3 text-left border-r border-border">Category</th>
                  <th className="p-3 text-left border-r border-border">Period</th>
                  <th className="p-3 text-left border-r border-border">Value</th>
                  <th className="p-3 text-left">Notes</th>
                </tr>
              </thead>
              <tbody>
                {previewData.map((row, index) => (
                  <tr key={index} className="border-t border-border">
                    <td className="p-3 border-r border-border">{row._rowIndex}</td>
                    <td className="p-3 border-r border-border font-medium">{row.lineItem || '-'}</td>
                    <td className="p-3 border-r border-border">{row.category || '-'}</td>
                    <td className="p-3 border-r border-border">
                      {row.periodLabel && (
                        <div>
                          <div className="font-medium">{row.periodLabel}</div>
                          <Badge variant="outline" className="text-xs mt-1">
                            {row.periodType || settings.defaultDataType}
                          </Badge>
                        </div>
                      )}
                    </td>
                    <td className="p-3 border-r border-border">
                      {row.value !== undefined ? (
                        <span className="font-mono">
                          {typeof row.value === 'number' ? row.value.toLocaleString() : row.value}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="p-3">{row.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex justify-between">
          <Button variant="outline" onClick={onBack}>
            Back to Mapping
          </Button>
          <Button onClick={onImport} disabled={isProcessing}>
            {isProcessing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2" />
                Importing...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Complete Import
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}