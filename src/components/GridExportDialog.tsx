import React, { useState } from 'react'
import { X, Download, FileText, Table, BarChart3, FileSpreadsheet } from 'lucide-react'
import { FinancialGrid } from '../types/grid'

interface GridExportDialogProps {
  grid: FinancialGrid
  onExport: (format: string, options: any) => void
  onClose: () => void
}

/**
 * Dialog for exporting grids in various formats with customizable options
 */
export function GridExportDialog({ grid, onExport, onClose }: GridExportDialogProps) {
  const [selectedFormat, setSelectedFormat] = useState<'excel' | 'csv' | 'json' | 'pdf'>('excel')
  const [exportOptions, setExportOptions] = useState({
    includeMetadata: true,
    includeFormulas: true,
    includeValidation: false,
    includeFormatting: true,
    companyName: '',
    reportTitle: grid.title,
    includeCharts: false,
    pageOrientation: 'landscape' as 'portrait' | 'landscape'
  })

  const formatOptions = [
    {
      id: 'excel' as const,
      name: 'Excel (.xlsx)',
      description: 'Full-featured spreadsheet with formulas and formatting',
      icon: FileSpreadsheet,
      features: ['Formulas', 'Formatting', 'Multiple sheets', 'Charts']
    },
    {
      id: 'csv' as const,
      name: 'CSV (.csv)',
      description: 'Simple comma-separated values for data import',
      icon: Table,
      features: ['Data only', 'Universal compatibility', 'Small file size']
    },
    {
      id: 'json' as const,
      name: 'JSON (.json)',
      description: 'Structured data format for API integration',
      icon: FileText,
      features: ['Complete structure', 'API friendly', 'Metadata included']
    },
    {
      id: 'pdf' as const,
      name: 'PDF (.pdf)',
      description: 'Professional report format for presentations',
      icon: BarChart3,
      features: ['Print ready', 'Professional layout', 'Charts & visuals']
    }
  ]

  const handleExport = () => {
    onExport(selectedFormat, exportOptions)
    onClose()
  }

  const updateOption = (key: string, value: any) => {
    setExportOptions(prev => ({ ...prev, [key]: value }))
  }

  const selectedFormatInfo = formatOptions.find(f => f.id === selectedFormat)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black bg-opacity-50" onClick={onClose} />
      
      {/* Dialog */}
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Export Grid</h2>
            <p className="text-sm text-gray-600 mt-1">
              Export "{grid.name}" in your preferred format
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          {/* Format Selection */}
          <div className="mb-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Choose Format</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {formatOptions.map((format) => {
                const Icon = format.icon
                return (
                  <div
                    key={format.id}
                    className={`
                      p-4 border-2 rounded-lg cursor-pointer transition-colors
                      ${selectedFormat === format.id 
                        ? 'border-blue-500 bg-blue-50' 
                        : 'border-gray-200 hover:border-gray-300'
                      }
                    `}
                    onClick={() => setSelectedFormat(format.id)}
                  >
                    <div className="flex items-start gap-3">
                      <Icon className={`w-6 h-6 mt-1 ${
                        selectedFormat === format.id ? 'text-blue-600' : 'text-gray-400'
                      }`} />
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">{format.name}</h4>
                        <p className="text-sm text-gray-600 mt-1">{format.description}</p>
                        <div className="flex flex-wrap gap-1 mt-2">
                          {format.features.map((feature) => (
                            <span
                              key={feature}
                              className={`
                                px-2 py-1 text-xs rounded
                                ${selectedFormat === format.id 
                                  ? 'bg-blue-100 text-blue-700' 
                                  : 'bg-gray-100 text-gray-600'
                                }
                              `}
                            >
                              {feature}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Export Options */}
          <div className="mb-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Export Options</h3>
            
            {/* General Options */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={exportOptions.includeMetadata}
                    onChange={(e) => updateOption('includeMetadata', e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">Include metadata</span>
                </label>

                {selectedFormat !== 'csv' && (
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={exportOptions.includeFormulas}
                      onChange={(e) => updateOption('includeFormulas', e.target.checked)}
                      className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">Include formulas</span>
                  </label>
                )}

                <label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={exportOptions.includeValidation}
                    onChange={(e) => updateOption('includeValidation', e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">Include validation rules</span>
                </label>

                {(selectedFormat === 'excel' || selectedFormat === 'pdf') && (
                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={exportOptions.includeFormatting}
                      onChange={(e) => updateOption('includeFormatting', e.target.checked)}
                      className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">Include formatting</span>
                  </label>
                )}
              </div>

              {/* Report Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Company Name (optional)
                  </label>
                  <input
                    type="text"
                    value={exportOptions.companyName}
                    onChange={(e) => updateOption('companyName', e.target.value)}
                    placeholder="Enter company name"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Report Title
                  </label>
                  <input
                    type="text"
                    value={exportOptions.reportTitle}
                    onChange={(e) => updateOption('reportTitle', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              {/* PDF-specific options */}
              {selectedFormat === 'pdf' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Page Orientation
                    </label>
                    <select
                      value={exportOptions.pageOrientation}
                      onChange={(e) => updateOption('pageOrientation', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="landscape">Landscape</option>
                      <option value="portrait">Portrait</option>
                    </select>
                  </div>

                  <label className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={exportOptions.includeCharts}
                      onChange={(e) => updateOption('includeCharts', e.target.checked)}
                      className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                    />
                    <span className="text-sm text-gray-700">Include charts</span>
                  </label>
                </div>
              )}
            </div>
          </div>

          {/* Preview */}
          {selectedFormatInfo && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-2">Export Preview</h4>
              <div className="text-sm text-gray-600 space-y-1">
                <p><strong>Format:</strong> {selectedFormatInfo.name}</p>
                <p><strong>File name:</strong> {exportOptions.reportTitle.replace(/\s+/g, '_')}.{selectedFormat}</p>
                <p><strong>Estimated size:</strong> {
                  selectedFormat === 'pdf' ? '2-5 MB' :
                  selectedFormat === 'excel' ? '500KB - 2MB' :
                  selectedFormat === 'json' ? '100-500KB' :
                  '50-200KB'
                }</p>
                <p><strong>Features included:</strong> {
                  [
                    exportOptions.includeMetadata && 'Metadata',
                    exportOptions.includeFormulas && 'Formulas',
                    exportOptions.includeValidation && 'Validation',
                    exportOptions.includeFormatting && 'Formatting',
                    exportOptions.includeCharts && 'Charts'
                  ].filter(Boolean).join(', ') || 'Data only'
                }</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t bg-gray-50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors"
          >
            <Download className="w-4 h-4" />
            Export {selectedFormatInfo?.name.split(' ')[0]}
          </button>
        </div>
      </div>
    </div>
  )
}

export default GridExportDialog