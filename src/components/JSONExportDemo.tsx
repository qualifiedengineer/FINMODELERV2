import React, { useState } from 'react'
import { Download, FileJson, CheckCircle, AlertCircle } from 'lucide-react'
import { exportToJSON, importFromJSON, validateJSONCompatibility } from '../utils/dataExport'

export function JSONExportDemo() {
  const [exportResult, setExportResult] = useState<any>(null)
  const [importResult, setImportResult] = useState<any>(null)
  const [validationResult, setValidationResult] = useState<any>(null)

  // Sample financial data for testing
  const sampleData = {
    columns: ['TTM', '2024', '2025', '2026'],
    rows: [
      {
        name: 'Total Revenue',
        values: [1000, 1200, 1440, 1728],
        isCalculated: false,
        isTotal: true,
        category: 'revenue',
        description: 'Total company revenue'
      },
      {
        name: 'Cost of Goods Sold',
        values: [400, 480, 576, 691],
        isCalculated: false,
        isTotal: false,
        category: 'cogs',
        description: 'Direct costs of producing goods'
      },
      {
        name: 'Gross Profit',
        values: [600, 720, 864, 1037],
        isCalculated: true,
        isTotal: false,
        category: 'gross_profit',
        formula: 'Total Revenue - Cost of Goods Sold',
        description: 'Revenue minus cost of goods sold'
      },
      {
        name: 'Operating Expenses',
        values: [300, 360, 432, 518],
        isCalculated: false,
        isTotal: false,
        category: 'operating_expenses',
        description: 'Total operating expenses'
      },
      {
        name: 'Operating Income',
        values: [300, 360, 432, 519],
        isCalculated: true,
        isTotal: false,
        category: 'operating_income',
        formula: 'Gross Profit - Operating Expenses',
        description: 'Income from operations'
      }
    ]
  }

  const sampleConfig = {
    statementType: 'income-statement' as const,
    industry: 'Technology',
    timeScale: '3-Year Projection',
    companySize: 'Mid-Market'
  }

  const handleExport = () => {
    const result = exportToJSON(sampleData, sampleConfig, {
      includeFormulas: true,
      includeMetadata: true,
      includeConfiguration: true,
      includeValidation: true,
      includeRelationships: true,
      includeCalculationChain: true,
      apiCompatible: true,
      schemaVersion: '2.0',
      companyName: 'Demo Company'
    })

    setExportResult(result)

    if (result.success && result.downloadUrl) {
      // Trigger download
      const link = document.createElement('a')
      link.href = result.downloadUrl
      link.download = result.fileName
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }
  }

  const handleTestImport = async () => {
    if (!exportResult?.downloadUrl) return

    try {
      // Fetch the blob and convert to text
      const response = await fetch(exportResult.downloadUrl)
      const jsonString = await response.text()
      
      const result = importFromJSON(jsonString)
      setImportResult(result)

      // Test validation if import was successful
      if (result.success) {
        const jsonData = JSON.parse(jsonString)
        const validation = validateJSONCompatibility(jsonData)
        setValidationResult(validation)
      }
    } catch (error) {
      setImportResult({
        success: false,
        error: error instanceof Error ? error.message : 'Import failed'
      })
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold mb-2">JSON Export Implementation Demo</h1>
        <p className="text-gray-600">
          Test the enhanced JSON export functionality with comprehensive structure and validation.
        </p>
      </div>

      {/* Sample Data Preview */}
      <div className="mb-6 p-4 bg-gray-50 rounded-lg">
        <h3 className="font-medium mb-2">Sample Data Preview</h3>
        <div className="text-sm">
          <p><strong>Statement Type:</strong> {sampleConfig.statementType}</p>
          <p><strong>Industry:</strong> {sampleConfig.industry}</p>
          <p><strong>Time Scale:</strong> {sampleConfig.timeScale}</p>
          <p><strong>Rows:</strong> {sampleData.rows.length}</p>
          <p><strong>Columns:</strong> {sampleData.columns.length}</p>
          <p><strong>Calculated Fields:</strong> {sampleData.rows.filter(r => r.isCalculated).length}</p>
        </div>
      </div>

      {/* Export Section */}
      <div className="mb-6">
        <button
          onClick={handleExport}
          className="flex items-center gap-2 bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors"
        >
          <FileJson className="w-5 h-5" />
          Export to Enhanced JSON
        </button>

        {exportResult && (
          <div className="mt-4 p-4 border rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              {exportResult.success ? (
                <CheckCircle className="w-5 h-5 text-green-600" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-600" />
              )}
              <h4 className="font-medium">
                Export {exportResult.success ? 'Successful' : 'Failed'}
              </h4>
            </div>

            {exportResult.success ? (
              <div className="space-y-2 text-sm">
                <p><strong>File:</strong> {exportResult.fileName}</p>
                <p><strong>Size:</strong> {exportResult.fileSize.toLocaleString()} bytes</p>
                <p><strong>Records:</strong> {exportResult.metadata?.recordCount}</p>
                <p><strong>Columns:</strong> {exportResult.metadata?.columnCount}</p>
                <p><strong>Calculated Fields:</strong> {exportResult.metadata?.calculatedFields}</p>
                <p><strong>Schema Version:</strong> {exportResult.metadata?.schemaVersion}</p>
                
                <button
                  onClick={handleTestImport}
                  className="mt-2 bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 text-sm"
                >
                  Test Import & Validation
                </button>
              </div>
            ) : (
              <p className="text-red-600 text-sm">{exportResult.error}</p>
            )}
          </div>
        )}
      </div>

      {/* Import Results */}
      {importResult && (
        <div className="mb-6">
          <div className="p-4 border rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              {importResult.success ? (
                <CheckCircle className="w-5 h-5 text-green-600" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-600" />
              )}
              <h4 className="font-medium">
                Import {importResult.success ? 'Successful' : 'Failed'}
              </h4>
            </div>

            {importResult.success ? (
              <div className="space-y-2 text-sm">
                <p><strong>Imported Rows:</strong> {importResult.data?.rows?.length || 0}</p>
                <p><strong>Imported Columns:</strong> {importResult.data?.columns?.length || 0}</p>
                <p><strong>Validation Available:</strong> {importResult.validation ? 'Yes' : 'No'}</p>
              </div>
            ) : (
              <p className="text-red-600 text-sm">{importResult.error}</p>
            )}
          </div>
        </div>
      )}

      {/* Validation Results */}
      {validationResult && (
        <div className="mb-6">
          <div className="p-4 border rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              {validationResult.isCompatible ? (
                <CheckCircle className="w-5 h-5 text-green-600" />
              ) : (
                <AlertCircle className="w-5 h-5 text-yellow-600" />
              )}
              <h4 className="font-medium">
                Compatibility {validationResult.isCompatible ? 'Validated' : 'Issues Found'}
              </h4>
            </div>

            <div className="space-y-2 text-sm">
              {validationResult.issues.length > 0 && (
                <div>
                  <p className="font-medium text-red-600">Issues:</p>
                  <ul className="list-disc list-inside ml-2">
                    {validationResult.issues.map((issue: string, index: number) => (
                      <li key={index} className="text-red-600">{issue}</li>
                    ))}
                  </ul>
                </div>
              )}

              {validationResult.recommendations.length > 0 && (
                <div>
                  <p className="font-medium text-blue-600">Recommendations:</p>
                  <ul className="list-disc list-inside ml-2">
                    {validationResult.recommendations.map((rec: string, index: number) => (
                      <li key={index} className="text-blue-600">{rec}</li>
                    ))}
                  </ul>
                </div>
              )}

              {validationResult.isCompatible && (
                <p className="text-green-600">✅ All compatibility checks passed!</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Features Implemented */}
      <div className="mt-8 p-4 bg-blue-50 rounded-lg">
        <h3 className="font-medium mb-3">✅ JSON Export Features Implemented</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <span>Structured JSON export with complete model data</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <span>Schema validation for exported JSON</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <span>API-friendly format with metadata inclusion</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <span>Formula and calculation preservation</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <span>Configuration and settings export</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <span>Versioning information in JSON format</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <span>Import/export compatibility validation</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-600" />
            <span>Nested data structures and relationships</span>
          </div>
        </div>
      </div>
    </div>
  )
}