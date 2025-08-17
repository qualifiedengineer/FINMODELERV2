import React, { useState, useRef } from 'react'
import { 
  Upload, 
  Download, 
  FileSpreadsheet, 
  FileText, 
  FileJson, 
  AlertCircle, 
  CheckCircle, 
  Info,
  X,
  Settings,
  Eye,
  ArrowRight
} from 'lucide-react'
import { 
  ImportValidationResult, 
  ImportedData, 
  ExportOptions,
  TemplateDefinition 
} from '../types/import-export'
import { importExcelFile } from '../utils/excelImport'
import { importCSVFile } from '../utils/csvImport'
import { exportToExcel, exportToCSV, exportToJSON, exportCSVWithDialect, exportCSVBatch, exportCSVWithMetadata, downloadFile } from '../utils/dataExport'
import { exportToPDF, downloadPDF } from '../utils/pdfExport'
import { 
  FINANCIAL_TEMPLATES, 
  downloadExcelTemplate, 
  downloadCSVTemplate,
  validateAgainstTemplate 
} from '../utils/templateSystem'
import { getFieldCategories } from '../utils/fieldCategorization'

interface ImportExportPanelProps {
  isOpen: boolean
  onClose: () => void
  currentData: { columns: string[], rows: any[] }
  onDataImported: (data: { columns: string[], rows: any[] }) => void
  statementType: 'income-statement' | 'balance-sheet' | 'cash-flow-statement' | 'saas-business-model'
  config?: {
    industry?: string
    timeScale?: string
    companySize?: string
  }
}

type TabType = 'import' | 'export' | 'templates'

export function ImportExportPanel({ 
  isOpen, 
  onClose, 
  currentData, 
  onDataImported,
  statementType,
  config 
}: ImportExportPanelProps) {
  const [activeTab, setActiveTab] = useState<TabType>('import')
  const [importResult, setImportResult] = useState<ImportValidationResult | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [fieldMappings, setFieldMappings] = useState<Record<string, string>>({})
  const fileInputRef = useRef<HTMLInputElement>(null)

  if (!isOpen) return null

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setIsProcessing(true)
    setImportResult(null)

    try {
      let result: ImportValidationResult

      if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
        result = await importExcelFile(file)
      } else if (file.name.endsWith('.csv')) {
        result = await importCSVFile(file)
      } else {
        result = {
          isValid: false,
          errors: [{
            type: 'format',
            message: 'Unsupported file format. Please use Excel (.xlsx) or CSV (.csv) files.',
            severity: 'error'
          }],
          warnings: [],
          suggestions: []
        }
      }

      setImportResult(result)
      
      // Initialize field mappings if data was successfully processed
      if (result.processedData) {
        const initialMappings: Record<string, string> = {}
        result.processedData.rows.forEach(row => {
          initialMappings[row.name] = row.name // Default to same name
        })
        setFieldMappings(initialMappings)
      }

    } catch (error) {
      setImportResult({
        isValid: false,
        errors: [{
          type: 'format',
          message: `Failed to process file: ${error instanceof Error ? error.message : 'Unknown error'}`,
          severity: 'error'
        }],
        warnings: [],
        suggestions: []
      })
    } finally {
      setIsProcessing(false)
    }
  }

  const handleImportData = () => {
    if (!importResult?.processedData) return

    // Convert imported data to financial model format
    const convertedData = {
      columns: importResult.processedData.columns,
      rows: importResult.processedData.rows.map(row => ({
        name: fieldMappings[row.name] || row.name,
        values: row.values.map(val => typeof val === 'number' ? val : 0),
        isCalculated: false,
        isTotal: row.name.toLowerCase().includes('total'),
        category: row.recommendedCategory,
        description: `Imported from ${importResult.processedData!.metadata.fileName}`,
        formula: undefined
      }))
    }

    onDataImported(convertedData)
    onClose()
  }

  const handleExport = async (format: 'excel' | 'csv' | 'json' | 'pdf') => {
    const exportConfig = {
      statementType,
      industry: config?.industry || 'Technology',
      timeScale: config?.timeScale || 'Annual',
      companySize: config?.companySize || 'Mid-Market'
    }

    let result
    switch (format) {
      case 'excel':
        const options: ExportOptions = {
          format,
          includeFormulas: true,
          includeMetadata: true,
          decimalPlaces: 0
        }
        result = exportToExcel(currentData, exportConfig, {
          ...options,
          companyName: 'Financial Model',
          multiSheet: true,
          preserveFormulas: true,
          autoSizeColumns: true,
          highlightCalculatedFields: true,
          includeCharts: false
        })
        break
      case 'csv':
        // Use enhanced CSV export with comprehensive options
        result = exportToCSV(currentData, exportConfig, {
          format: 'csv',
          includeFormulas: true,
          includeMetadata: true,
          decimalPlaces: 0,
          delimiter: ',',
          encoding: 'utf-8',
          includeHeaders: true,
          includeCompanyInfo: true,
          includeTimestamp: true,
          sanitizeData: true,
          numberFormat: 'accounting',
          companyName: 'Financial Model'
        })
        break
      case 'json':
        const jsonOptions = {
          format,
          includeFormulas: true,
          includeMetadata: true,
          decimalPlaces: 0,
          includeConfiguration: true,
          includeValidation: true,
          includeRelationships: true,
          includeCalculationChain: true,
          apiCompatible: true,
          schemaVersion: '2.0',
          companyName: 'Financial Model'
        }
        result = exportToJSON(currentData, exportConfig, jsonOptions)
        break
      case 'pdf':
        result = await exportToPDF(currentData, exportConfig, {
          orientation: 'landscape',
          pageSize: 'a4',
          includeCharts: true,
          includeFormulas: true,
          includeExecutiveSummary: true,
          companyName: 'Financial Model',
          showPageNumbers: true,
          includeMetadata: true,
          professionalLayout: true,
          colorScheme: 'corporate'
        })
        break
    }

    if (result.success) {
      if (format === 'pdf') {
        downloadPDF(result)
      } else {
        downloadFile(result)
      }
    } else {
      alert(`Export failed: ${result.error}`)
    }
  }

  const relevantTemplates = FINANCIAL_TEMPLATES.filter(t => t.statementType === statementType)
  const fieldCategories = getFieldCategories()

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold">Import/Export Data</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b">
          {[
            { id: 'import', label: 'Import Data', icon: Upload },
            { id: 'export', label: 'Export Data', icon: Download },
            { id: 'templates', label: 'Templates', icon: FileSpreadsheet }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`flex items-center gap-2 px-6 py-3 font-medium transition-colors ${
                activeTab === tab.id
                  ? 'border-b-2 border-blue-500 text-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          {/* Import Tab */}
          {activeTab === 'import' && (
            <div className="space-y-6">
              {/* File Upload */}
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <FileSpreadsheet className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">Upload Financial Data</h3>
                <p className="text-gray-600 mb-4">
                  Support for Excel (.xlsx) and CSV (.csv) files
                </p>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isProcessing}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {isProcessing ? 'Processing...' : 'Choose File'}
                </button>
              </div>

              {/* Import Results */}
              {importResult && (
                <div className="space-y-4">
                  {/* Validation Status */}
                  <div className={`p-4 rounded-lg border ${
                    importResult.isValid 
                      ? 'bg-green-50 border-green-200' 
                      : 'bg-red-50 border-red-200'
                  }`}>
                    <div className="flex items-center gap-2 mb-2">
                      {importResult.isValid ? (
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-red-600" />
                      )}
                      <h4 className="font-medium">
                        {importResult.isValid ? 'Import Ready' : 'Import Issues Found'}
                      </h4>
                    </div>

                    {/* Errors */}
                    {importResult.errors.length > 0 && (
                      <div className="space-y-1">
                        {importResult.errors.map((error, index) => (
                          <p key={index} className="text-red-700 text-sm">
                            • {error.message}
                          </p>
                        ))}
                      </div>
                    )}

                    {/* Warnings */}
                    {importResult.warnings.length > 0 && (
                      <div className="space-y-1 mt-2">
                        <p className="font-medium text-yellow-700">Warnings:</p>
                        {importResult.warnings.map((warning, index) => (
                          <p key={index} className="text-yellow-700 text-sm">
                            • {warning.message}
                          </p>
                        ))}
                      </div>
                    )}

                    {/* Suggestions */}
                    {importResult.suggestions.length > 0 && (
                      <div className="space-y-1 mt-2">
                        <p className="font-medium text-blue-700">Suggestions:</p>
                        {importResult.suggestions.map((suggestion, index) => (
                          <p key={index} className="text-blue-700 text-sm">
                            • {suggestion.message}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Data Preview */}
                  {importResult.processedData && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">Data Preview</h4>
                        <button
                          onClick={() => setShowPreview(!showPreview)}
                          className="flex items-center gap-2 text-blue-600 hover:text-blue-700"
                        >
                          <Eye className="w-4 h-4" />
                          {showPreview ? 'Hide' : 'Show'} Preview
                        </button>
                      </div>

                      {showPreview && (
                        <div className="border rounded-lg overflow-hidden">
                          <div className="bg-gray-50 p-3 border-b">
                            <p className="text-sm text-gray-600">
                              {importResult.processedData.metadata.totalRows} rows, {' '}
                              {importResult.processedData.metadata.totalColumns} columns
                            </p>
                          </div>
                          <div className="overflow-x-auto max-h-64">
                            <table className="w-full text-sm">
                              <thead className="bg-gray-50">
                                <tr>
                                  <th className="px-3 py-2 text-left">Line Item</th>
                                  <th className="px-3 py-2 text-left">Type</th>
                                  <th className="px-3 py-2 text-left">Category</th>
                                  <th className="px-3 py-2 text-left">Sample Values</th>
                                </tr>
                              </thead>
                              <tbody>
                                {importResult.processedData.rows.slice(0, 10).map((row, index) => (
                                  <tr key={index} className="border-t">
                                    <td className="px-3 py-2 font-medium">{row.name}</td>
                                    <td className="px-3 py-2">
                                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                                        {row.detectedType}
                                      </span>
                                    </td>
                                    <td className="px-3 py-2">
                                      <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">
                                        {row.recommendedCategory}
                                      </span>
                                    </td>
                                    <td className="px-3 py-2 text-gray-600">
                                      {row.values.slice(0, 3).map(v => 
                                        typeof v === 'number' ? v.toLocaleString() : String(v)
                                      ).join(', ')}
                                      {row.values.length > 3 && '...'}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* Import Button */}
                      {importResult.isValid && (
                        <div className="flex justify-end">
                          <button
                            onClick={handleImportData}
                            className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 flex items-center gap-2"
                          >
                            <ArrowRight className="w-4 h-4" />
                            Import Data
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Export Tab */}
          {activeTab === 'export' && (
            <div className="space-y-6">
              <div className="text-center">
                <h3 className="text-lg font-medium mb-2">Export Current Model</h3>
                <p className="text-gray-600 mb-6">
                  Download your financial model in various formats
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Excel Export */}
                <div className="border rounded-lg p-6 text-center">
                  <FileSpreadsheet className="w-12 h-12 text-green-600 mx-auto mb-4" />
                  <h4 className="font-medium mb-2">Excel Format</h4>
                  <p className="text-sm text-gray-600 mb-4">
                    Professional multi-sheet export with formulas, formatting, and summary dashboard
                  </p>
                  <button
                    onClick={() => handleExport('excel')}
                    className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700"
                  >
                    Download Excel
                  </button>
                </div>

                {/* PDF Export */}
                <div className="border rounded-lg p-6 text-center">
                  <FileText className="w-12 h-12 text-red-600 mx-auto mb-4" />
                  <h4 className="font-medium mb-2">PDF Report</h4>
                  <p className="text-sm text-gray-600 mb-4">
                    Professional PDF with executive summary, charts, and formula documentation
                  </p>
                  <button
                    onClick={() => handleExport('pdf')}
                    className="w-full bg-red-600 text-white py-2 rounded-lg hover:bg-red-700"
                  >
                    Generate PDF
                  </button>
                </div>

                {/* Enhanced CSV Export */}
                <div className="border rounded-lg p-6">
                  <div className="text-center mb-4">
                    <FileText className="w-12 h-12 text-blue-600 mx-auto mb-4" />
                    <h4 className="font-medium mb-2">CSV Format</h4>
                    <p className="text-sm text-gray-600 mb-4">
                      Configurable CSV export with multiple dialect support
                    </p>
                  </div>
                  
                  <div className="space-y-3">
                    {/* Standard CSV */}
                    <button
                      onClick={() => handleExport('csv')}
                      className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 text-sm"
                    >
                      Standard CSV (Comma)
                    </button>
                    
                    {/* Excel-compatible CSV */}
                    <button
                      onClick={() => {
                        const result = exportCSVWithDialect(currentData, 'excel', {
                          statementType,
                          industry: config?.industry || 'Technology',
                          timeScale: config?.timeScale || 'Annual',
                          companySize: config?.companySize || 'Mid-Market'
                        }, {
                          companyName: 'Financial Model',
                          includeMetadata: true,
                          numberFormat: 'accounting'
                        })
                        if (result.success) {
                          downloadFile(result)
                        } else {
                          alert(`Export failed: ${result.error}`)
                        }
                      }}
                      className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 text-sm"
                    >
                      Excel CSV (UTF-8 BOM)
                    </button>
                    
                    {/* Tab-delimited */}
                    <button
                      onClick={() => {
                        const result = exportCSVWithDialect(currentData, 'excel-tab', {
                          statementType,
                          industry: config?.industry || 'Technology',
                          timeScale: config?.timeScale || 'Annual',
                          companySize: config?.companySize || 'Mid-Market'
                        }, {
                          companyName: 'Financial Model',
                          includeMetadata: true,
                          numberFormat: 'standard'
                        })
                        if (result.success) {
                          downloadFile(result)
                        } else {
                          alert(`Export failed: ${result.error}`)
                        }
                      }}
                      className="w-full bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 text-sm"
                    >
                      Tab-Delimited
                    </button>
                    
                    {/* Batch Export */}
                    <button
                      onClick={() => {
                        const results = exportCSVBatch(currentData, {
                          statementType,
                          industry: config?.industry || 'Technology',
                          timeScale: config?.timeScale || 'Annual',
                          companySize: config?.companySize || 'Mid-Market'
                        }, {
                          companyName: 'Financial Model',
                          includeMetadata: true,
                          numberFormat: 'accounting'
                        })
                        
                        results.forEach(result => {
                          if (result.success) {
                            downloadFile(result)
                          }
                        })
                        
                        const successCount = results.filter(r => r.success).length
                        alert(`Batch export completed: ${successCount}/${results.length} files exported successfully`)
                      }}
                      className="w-full bg-orange-600 text-white py-2 rounded-lg hover:bg-orange-700 text-sm"
                    >
                      Batch Export (3 files)
                    </button>
                  </div>
                </div>

                {/* JSON Export */}
                <div className="border rounded-lg p-6 text-center">
                  <FileJson className="w-12 h-12 text-purple-600 mx-auto mb-4" />
                  <h4 className="font-medium mb-2">JSON Format</h4>
                  <p className="text-sm text-gray-600 mb-4">
                    Structured data with metadata
                  </p>
                  <button
                    onClick={() => handleExport('json')}
                    className="w-full bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700"
                  >
                    Download JSON
                  </button>
                </div>
              </div>

              {/* Current Model Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-medium mb-2">Current Model Information</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Rows:</span> {currentData.rows.length}
                  </div>
                  <div>
                    <span className="text-gray-600">Columns:</span> {currentData.columns.length}
                  </div>
                  <div>
                    <span className="text-gray-600">Calculated Fields:</span>{' '}
                    {currentData.rows.filter(row => row.isCalculated).length}
                  </div>
                  <div>
                    <span className="text-gray-600">Categories:</span>{' '}
                    {new Set(currentData.rows.map(row => row.category)).size}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Templates Tab */}
          {activeTab === 'templates' && (
            <div className="space-y-6">
              <div className="text-center">
                <h3 className="text-lg font-medium mb-2">Financial Statement Templates</h3>
                <p className="text-gray-600 mb-6">
                  Download pre-formatted templates for easy data entry
                </p>
              </div>

              <div className="space-y-4">
                {relevantTemplates.map((template, index) => (
                  <div key={index} className="border rounded-lg p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium mb-2">{template.name}</h4>
                        <p className="text-gray-600 text-sm mb-4">{template.description}</p>
                        
                        <div className="flex flex-wrap gap-2 mb-4">
                          {template.columns.map((col, colIndex) => (
                            <span
                              key={colIndex}
                              className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs"
                            >
                              {col.name}
                            </span>
                          ))}
                        </div>
                      </div>
                      
                      <div className="flex gap-2 ml-4">
                        <button
                          onClick={() => downloadExcelTemplate(template)}
                          className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 text-sm"
                        >
                          Excel
                        </button>
                        <button
                          onClick={() => downloadCSVTemplate(template)}
                          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm"
                        >
                          CSV
                        </button>
                      </div>
                    </div>
                    
                    {/* Template Instructions */}
                    <details className="mt-4">
                      <summary className="cursor-pointer text-sm font-medium text-gray-700 hover:text-gray-900">
                        View Instructions
                      </summary>
                      <div className="mt-2 text-sm text-gray-600 whitespace-pre-line bg-gray-50 p-3 rounded">
                        {template.instructions}
                      </div>
                    </details>
                  </div>
                ))}
              </div>

              {relevantTemplates.length === 0 && (
                <div className="text-center py-8">
                  <Info className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No templates available for this statement type.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}