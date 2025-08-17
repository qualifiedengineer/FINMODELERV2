import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog'
import { Button } from './ui/button'
import { Label } from './ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Checkbox } from './ui/checkbox'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'
import { FileText, Download, Settings, Eye, Palette, Layout } from 'lucide-react'
import { exportToPDF, downloadPDF, PDFExportOptions } from '../utils/pdfExport'
import { AppConfig } from './FinanceApp'
import { toast } from './ui/use-toast'

interface PDFExportDialogProps {
  data: { columns: string[], rows: any[] }
  config?: AppConfig
  trigger?: React.ReactNode
}

export function PDFExportDialog({ data, config, trigger }: PDFExportDialogProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [options, setOptions] = useState<PDFExportOptions>({
    orientation: 'landscape',
    pageSize: 'a4',
    includeCharts: true,
    includeFormulas: true,
    includeExecutiveSummary: true,
    companyName: 'Financial Model',
    companyLogo: '',
    headerText: '',
    footerText: '',
    showPageNumbers: true,
    includeMetadata: true,
    professionalLayout: true,
    colorScheme: 'corporate',
    fontSize: 'medium',
    margins: {
      top: 20,
      right: 15,
      bottom: 20,
      left: 15
    }
  })

  const handleExport = async () => {
    setIsExporting(true)
    
    try {
      const result = await exportToPDF(data, config, options)
      
      if (result.success) {
        downloadPDF(result)
        toast({
          title: "PDF Export Successful",
          description: `Generated ${result.fileName} (${(result.fileSize / 1024 / 1024).toFixed(1)} MB)`,
        })
        setIsOpen(false)
      } else {
        toast({
          title: "PDF Export Failed",
          description: result.error || "Unknown error occurred",
          variant: "destructive"
        })
      }
    } catch (error) {
      toast({
        title: "PDF Export Error",
        description: error instanceof Error ? error.message : "Failed to generate PDF",
        variant: "destructive"
      })
    } finally {
      setIsExporting(false)
    }
  }

  const updateOptions = (key: keyof PDFExportOptions, value: any) => {
    setOptions(prev => ({ ...prev, [key]: value }))
  }

  const updateMargins = (side: keyof typeof options.margins, value: number) => {
    setOptions(prev => ({
      ...prev,
      margins: {
        ...prev.margins!,
        [side]: value
      }
    }))
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" className="flex items-center space-x-2">
            <FileText className="w-4 h-4" />
            <span>Export PDF</span>
          </Button>
        )}
      </DialogTrigger>
      
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <FileText className="w-5 h-5" />
            <span>Professional PDF Export</span>
          </DialogTitle>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column - Basic Settings */}
          <div className="space-y-6">
            {/* Page Layout */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Layout className="w-4 h-4" />
                <h3 className="font-semibold">Page Layout</h3>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="orientation">Orientation</Label>
                  <Select 
                    value={options.orientation} 
                    onValueChange={(value: 'portrait' | 'landscape') => updateOptions('orientation', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="portrait">Portrait</SelectItem>
                      <SelectItem value="landscape">Landscape</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="pageSize">Page Size</Label>
                  <Select 
                    value={options.pageSize} 
                    onValueChange={(value: 'a4' | 'letter' | 'legal') => updateOptions('pageSize', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="a4">A4</SelectItem>
                      <SelectItem value="letter">Letter</SelectItem>
                      <SelectItem value="legal">Legal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Content Options */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Eye className="w-4 h-4" />
                <h3 className="font-semibold">Content Options</h3>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="executiveSummary"
                    checked={options.includeExecutiveSummary}
                    onCheckedChange={(checked) => updateOptions('includeExecutiveSummary', checked)}
                  />
                  <Label htmlFor="executiveSummary">Include Executive Summary</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="charts"
                    checked={options.includeCharts}
                    onCheckedChange={(checked) => updateOptions('includeCharts', checked)}
                  />
                  <Label htmlFor="charts">Include Charts & Visualizations</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="formulas"
                    checked={options.includeFormulas}
                    onCheckedChange={(checked) => updateOptions('includeFormulas', checked)}
                  />
                  <Label htmlFor="formulas">Include Formula Documentation</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="metadata"
                    checked={options.includeMetadata}
                    onCheckedChange={(checked) => updateOptions('includeMetadata', checked)}
                  />
                  <Label htmlFor="metadata">Include Model Metadata</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="pageNumbers"
                    checked={options.showPageNumbers}
                    onCheckedChange={(checked) => updateOptions('showPageNumbers', checked)}
                  />
                  <Label htmlFor="pageNumbers">Show Page Numbers</Label>
                </div>
              </div>
            </div>

            {/* Margins */}
            <div className="space-y-4">
              <h3 className="font-semibold">Page Margins (mm)</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="marginTop">Top</Label>
                  <Input
                    id="marginTop"
                    type="number"
                    value={options.margins?.top || 20}
                    onChange={(e) => updateMargins('top', parseInt(e.target.value) || 20)}
                    min="10"
                    max="50"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="marginRight">Right</Label>
                  <Input
                    id="marginRight"
                    type="number"
                    value={options.margins?.right || 15}
                    onChange={(e) => updateMargins('right', parseInt(e.target.value) || 15)}
                    min="10"
                    max="50"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="marginBottom">Bottom</Label>
                  <Input
                    id="marginBottom"
                    type="number"
                    value={options.margins?.bottom || 20}
                    onChange={(e) => updateMargins('bottom', parseInt(e.target.value) || 20)}
                    min="10"
                    max="50"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="marginLeft">Left</Label>
                  <Input
                    id="marginLeft"
                    type="number"
                    value={options.margins?.left || 15}
                    onChange={(e) => updateMargins('left', parseInt(e.target.value) || 15)}
                    min="10"
                    max="50"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Branding & Styling */}
          <div className="space-y-6">
            {/* Company Branding */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Settings className="w-4 h-4" />
                <h3 className="font-semibold">Company Branding</h3>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="companyName">Company Name</Label>
                  <Input
                    id="companyName"
                    value={options.companyName}
                    onChange={(e) => updateOptions('companyName', e.target.value)}
                    placeholder="Enter company name"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="headerText">Header Text</Label>
                  <Input
                    id="headerText"
                    value={options.headerText}
                    onChange={(e) => updateOptions('headerText', e.target.value)}
                    placeholder="Optional header text"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="footerText">Footer Text</Label>
                  <Input
                    id="footerText"
                    value={options.footerText}
                    onChange={(e) => updateOptions('footerText', e.target.value)}
                    placeholder="Optional footer text"
                  />
                </div>
              </div>
            </div>

            {/* Styling Options */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <Palette className="w-4 h-4" />
                <h3 className="font-semibold">Styling Options</h3>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="colorScheme">Color Scheme</Label>
                  <Select 
                    value={options.colorScheme} 
                    onValueChange={(value: 'default' | 'corporate' | 'modern') => updateOptions('colorScheme', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="default">Default</SelectItem>
                      <SelectItem value="corporate">Corporate Blue</SelectItem>
                      <SelectItem value="modern">Modern Purple</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="fontSize">Font Size</Label>
                  <Select 
                    value={options.fontSize} 
                    onValueChange={(value: 'small' | 'medium' | 'large') => updateOptions('fontSize', value)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="small">Small</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="large">Large</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Preview Information */}
            <div className="space-y-4">
              <h3 className="font-semibold">Export Preview</h3>
              <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Statement Type:</span>
                  <span className="font-medium">{getStatementTitle(config?.statementType)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Time Periods:</span>
                  <span className="font-medium">{data.columns.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Line Items:</span>
                  <span className="font-medium">{data.rows.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Calculated Fields:</span>
                  <span className="font-medium">{data.rows.filter(row => row.isCalculated).length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Page Layout:</span>
                  <span className="font-medium">{options.orientation} {options.pageSize?.toUpperCase()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end space-x-3 pt-6 border-t">
          <Button variant="outline" onClick={() => setIsOpen(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleExport} 
            disabled={isExporting}
            className="flex items-center space-x-2"
          >
            {isExporting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Generating PDF...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Export PDF</span>
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function getStatementTitle(statementType?: string): string {
  switch (statementType) {
    case 'income-statement':
      return 'Income Statement'
    case 'balance-sheet':
      return 'Balance Sheet'
    case 'cash-flow-statement':
      return 'Cash Flow Statement'
    case 'saas-business-model':
      return 'SaaS Business Model'
    default:
      return 'Financial Statement'
  }
}