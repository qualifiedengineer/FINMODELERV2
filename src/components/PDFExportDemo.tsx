import React, { useState } from 'react'
import { exportToPDF, downloadPDF } from '../utils/pdfExport'
import { Button } from './ui/button'
import { FileText, Download, CheckCircle, AlertCircle } from 'lucide-react'

export function PDFExportDemo() {
  const [isExporting, setIsExporting] = useState(false)
  const [exportResult, setExportResult] = useState<any>(null)

  // Sample financial data for demo
  const sampleData = {
    columns: ['TTM', '2024', '2025', '2026', '2027'],
    rows: [
      {
        name: 'REVENUE',
        values: [0, 0, 0, 0, 0],
        isCalculated: false,
        isTotal: false,
        category: 'section_header'
      },
      {
        name: 'Product Revenue',
        values: [8500, 10000, 12000, 14500, 17000],
        isCalculated: false,
        isTotal: false,
        category: 'revenue'
      },
      {
        name: 'Service Revenue',
        values: [1500, 2000, 2500, 3000, 3500],
        isCalculated: false,
        isTotal: false,
        category: 'revenue'
      },
      {
        name: 'Total Revenue',
        values: [10000, 12000, 14500, 17500, 20500],
        isCalculated: true,
        isTotal: true,
        category: 'revenue',
        formula: 'Product Revenue + Service Revenue',
        description: 'Sum of all revenue streams'
      },
      {
        name: 'COST OF GOODS SOLD',
        values: [0, 0, 0, 0, 0],
        isCalculated: false,
        isTotal: false,
        category: 'section_header'
      },
      {
        name: 'Direct Materials',
        values: [2000, 2400, 2900, 3500, 4100],
        isCalculated: false,
        isTotal: false,
        category: 'cogs'
      },
      {
        name: 'Direct Labor',
        values: [1500, 1800, 2175, 2625, 3075],
        isCalculated: false,
        isTotal: false,
        category: 'cogs'
      },
      {
        name: 'Total COGS',
        values: [3500, 4200, 5075, 6125, 7175],
        isCalculated: true,
        isTotal: true,
        category: 'cogs',
        formula: 'Direct Materials + Direct Labor',
        description: 'Total cost of goods sold'
      },
      {
        name: 'Gross Profit',
        values: [6500, 7800, 9425, 11375, 13325],
        isCalculated: true,
        isTotal: true,
        category: 'gross_profit',
        formula: 'Total Revenue - Total COGS',
        description: 'Revenue minus cost of goods sold'
      },
      {
        name: 'OPERATING EXPENSES',
        values: [0, 0, 0, 0, 0],
        isCalculated: false,
        isTotal: false,
        category: 'section_header'
      },
      {
        name: 'Sales & Marketing',
        values: [2000, 2400, 2900, 3500, 4100],
        isCalculated: false,
        isTotal: false,
        category: 'operating_expense'
      },
      {
        name: 'Research & Development',
        values: [1000, 1200, 1450, 1750, 2050],
        isCalculated: false,
        isTotal: false,
        category: 'operating_expense'
      },
      {
        name: 'General & Administrative',
        values: [800, 960, 1160, 1400, 1640],
        isCalculated: false,
        isTotal: false,
        category: 'operating_expense'
      },
      {
        name: 'Total Operating Expenses',
        values: [3800, 4560, 5510, 6650, 7790],
        isCalculated: true,
        isTotal: true,
        category: 'operating_expense',
        formula: 'Sales & Marketing + Research & Development + General & Administrative',
        description: 'Sum of all operating expenses'
      },
      {
        name: 'Operating Income',
        values: [2700, 3240, 3915, 4725, 5535],
        isCalculated: true,
        isTotal: true,
        category: 'operating_income',
        formula: 'Gross Profit - Total Operating Expenses',
        description: 'Earnings before interest and taxes (EBIT)'
      },
      {
        name: 'Interest Expense',
        values: [200, 180, 160, 140, 120],
        isCalculated: false,
        isTotal: false,
        category: 'non_operating'
      },
      {
        name: 'Tax Provision',
        values: [625, 765, 938, 1146, 1354],
        isCalculated: true,
        isTotal: false,
        category: 'tax',
        formula: '(Operating Income - Interest Expense) * 0.25',
        description: '25% tax rate on pre-tax income'
      },
      {
        name: 'Net Income',
        values: [1875, 2295, 2817, 3439, 4061],
        isCalculated: true,
        isTotal: true,
        category: 'net_income',
        formula: 'Operating Income - Interest Expense - Tax Provision',
        description: 'Bottom line profit after all expenses and taxes'
      }
    ]
  }

  const sampleConfig = {
    statementType: 'income-statement' as const,
    industry: 'Technology',
    timeScale: 'Annual',
    companySize: 'Mid-Market'
  }

  const handleExportDemo = async (options: any = {}) => {
    setIsExporting(true)
    setExportResult(null)

    try {
      const result = await exportToPDF(sampleData, sampleConfig, {
        orientation: 'landscape',
        pageSize: 'a4',
        includeCharts: true,
        includeFormulas: true,
        includeExecutiveSummary: true,
        companyName: 'Demo Technology Company',
        headerText: 'Annual Financial Statement',
        footerText: 'Generated by Financial Modeling Tool',
        showPageNumbers: true,
        includeMetadata: true,
        professionalLayout: true,
        colorScheme: 'corporate',
        fontSize: 'medium',
        ...options
      })

      setExportResult(result)

      if (result.success) {
        downloadPDF(result)
      }
    } catch (error) {
      setExportResult({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      })
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow-lg max-w-4xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">PDF Export Demo</h2>
        <p className="text-gray-600">
          Test the professional PDF export functionality with sample financial data.
        </p>
      </div>

      {/* Sample Data Preview */}
      <div className="mb-6 p-4 bg-gray-50 rounded-lg">
        <h3 className="font-semibold text-gray-800 mb-2">Sample Data Overview</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-gray-600">Statement Type:</span>
            <div className="font-medium">Income Statement</div>
          </div>
          <div>
            <span className="text-gray-600">Time Periods:</span>
            <div className="font-medium">{sampleData.columns.length} periods</div>
          </div>
          <div>
            <span className="text-gray-600">Line Items:</span>
            <div className="font-medium">{sampleData.rows.length} items</div>
          </div>
          <div>
            <span className="text-gray-600">Calculated Fields:</span>
            <div className="font-medium">{sampleData.rows.filter(r => r.isCalculated).length} fields</div>
          </div>
        </div>
      </div>

      {/* Export Options */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <Button
          onClick={() => handleExportDemo()}
          disabled={isExporting}
          className="flex items-center justify-center space-x-2 h-12"
        >
          <FileText className="w-4 h-4" />
          <span>Standard PDF Export</span>
        </Button>

        <Button
          onClick={() => handleExportDemo({
            orientation: 'portrait',
            colorScheme: 'modern',
            fontSize: 'large'
          })}
          disabled={isExporting}
          variant="outline"
          className="flex items-center justify-center space-x-2 h-12"
        >
          <FileText className="w-4 h-4" />
          <span>Portrait Modern Style</span>
        </Button>

        <Button
          onClick={() => handleExportDemo({
            includeCharts: false,
            includeFormulas: false,
            includeExecutiveSummary: false,
            colorScheme: 'default',
            fontSize: 'small'
          })}
          disabled={isExporting}
          variant="outline"
          className="flex items-center justify-center space-x-2 h-12"
        >
          <FileText className="w-4 h-4" />
          <span>Minimal Export</span>
        </Button>
      </div>

      {/* Export Status */}
      {isExporting && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-blue-800">Generating PDF export...</span>
          </div>
        </div>
      )}

      {/* Export Result */}
      {exportResult && (
        <div className={`p-4 rounded-lg border ${
          exportResult.success 
            ? 'bg-green-50 border-green-200' 
            : 'bg-red-50 border-red-200'
        }`}>
          <div className="flex items-center space-x-2 mb-2">
            {exportResult.success ? (
              <CheckCircle className="w-5 h-5 text-green-600" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600" />
            )}
            <span className={`font-medium ${
              exportResult.success ? 'text-green-800' : 'text-red-800'
            }`}>
              {exportResult.success ? 'PDF Export Successful!' : 'PDF Export Failed'}
            </span>
          </div>
          
          {exportResult.success ? (
            <div className="text-sm text-green-700">
              <p>File: {exportResult.fileName}</p>
              <p>Size: {(exportResult.fileSize / 1024 / 1024).toFixed(2)} MB</p>
              <p>The PDF should have downloaded automatically.</p>
            </div>
          ) : (
            <div className="text-sm text-red-700">
              <p>Error: {exportResult.error}</p>
            </div>
          )}
        </div>
      )}

      {/* Features List */}
      <div className="mt-8 p-4 bg-gray-50 rounded-lg">
        <h3 className="font-semibold text-gray-800 mb-3">PDF Export Features</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-600">
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span>Professional formatting with company branding</span>
          </div>
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span>Executive summary with key metrics</span>
          </div>
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span>Financial data tables with proper styling</span>
          </div>
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span>Chart visualizations and trend analysis</span>
          </div>
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span>Formula documentation and explanations</span>
          </div>
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span>Model metadata and generation details</span>
          </div>
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span>Multiple page orientations and sizes</span>
          </div>
          <div className="flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <span>Customizable color schemes and fonts</span>
          </div>
        </div>
      </div>
    </div>
  )
}