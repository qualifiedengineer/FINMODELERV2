import jsPDF from 'jspdf'
import 'jspdf-autotable'
import html2canvas from 'html2canvas'
import { AppConfig } from '../components/FinanceApp'
import { ExportResult } from '../types/import-export'

// Extend jsPDF type to include autoTable
declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF
  }
}

export interface PDFExportOptions {
  format?: 'pdf'
  orientation?: 'portrait' | 'landscape'
  pageSize?: 'a4' | 'letter' | 'legal'
  includeCharts?: boolean
  includeFormulas?: boolean
  includeExecutiveSummary?: boolean
  companyName?: string
  companyLogo?: string
  headerText?: string
  footerText?: string
  showPageNumbers?: boolean
  includeMetadata?: boolean
  professionalLayout?: boolean
  colorScheme?: 'default' | 'corporate' | 'modern'
  fontSize?: 'small' | 'medium' | 'large'
  margins?: {
    top: number
    right: number
    bottom: number
    left: number
  }
}

interface PDFColors {
  primary: string
  secondary: string
  accent: string
  text: string
  background: string
  border: string
}

interface PDFMetrics {
  totalRevenue?: number
  netIncome?: number
  grossMargin?: number
  operatingMargin?: number
  customers?: number
  mrr?: number
  arr?: number
  churnRate?: number
}

/**
 * Professional PDF export with formatted tables, charts, and executive summary
 * Supports all 4 financial statement templates with customizable branding
 */
export function exportToPDF(
  data: { columns: string[], rows: any[] },
  config?: AppConfig,
  options: PDFExportOptions = {}
): Promise<ExportResult> {
  return new Promise((resolve) => {
    try {
      const finalOptions: Required<PDFExportOptions> = {
        format: 'pdf',
        orientation: options.orientation ?? 'landscape',
        pageSize: options.pageSize ?? 'a4',
        includeCharts: options.includeCharts ?? true,
        includeFormulas: options.includeFormulas ?? true,
        includeExecutiveSummary: options.includeExecutiveSummary ?? true,
        companyName: options.companyName ?? 'Financial Model',
        companyLogo: options.companyLogo ?? '',
        headerText: options.headerText ?? '',
        footerText: options.footerText ?? '',
        showPageNumbers: options.showPageNumbers ?? true,
        includeMetadata: options.includeMetadata ?? true,
        professionalLayout: options.professionalLayout ?? true,
        colorScheme: options.colorScheme ?? 'corporate',
        fontSize: options.fontSize ?? 'medium',
        margins: options.margins ?? {
          top: 20,
          right: 15,
          bottom: 20,
          left: 15
        }
      }

      // Initialize PDF with proper dimensions
      const pdf = new jsPDF({
        orientation: finalOptions.orientation,
        unit: 'mm',
        format: finalOptions.pageSize
      })

      // Get page dimensions
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      
      // Set up color scheme
      const colors = getColorScheme(finalOptions.colorScheme)
      
      // Set up fonts and sizes
      const fontSizes = getFontSizes(finalOptions.fontSize)
      
      let currentY = finalOptions.margins.top

      // Add company branding and header
      currentY = addPDFHeader(pdf, finalOptions, colors, fontSizes, pageWidth, currentY)

      // Add executive summary if requested
      if (finalOptions.includeExecutiveSummary) {
        currentY = addExecutiveSummary(pdf, data, config, finalOptions, colors, fontSizes, pageWidth, pageHeight, currentY)
      }

      // Add main financial statement table
      currentY = addFinancialStatementTable(pdf, data, config, finalOptions, colors, fontSizes, pageWidth, pageHeight, currentY)

      // Add charts if requested
      if (finalOptions.includeCharts) {
        currentY = addChartsSection(pdf, data, config, finalOptions, colors, fontSizes, pageWidth, pageHeight, currentY)
      }

      // Add formula documentation if requested
      if (finalOptions.includeFormulas) {
        currentY = addFormulasSection(pdf, data, finalOptions, colors, fontSizes, pageWidth, pageHeight, currentY)
      }

      // Add metadata if requested
      if (finalOptions.includeMetadata) {
        currentY = addMetadataSection(pdf, data, config, finalOptions, colors, fontSizes, pageWidth, pageHeight, currentY)
      }

      // Add page numbers and footers
      addPageNumbersAndFooters(pdf, finalOptions, colors, fontSizes)

      // Generate filename
      const fileName = generatePDFFileName(config, finalOptions)

      // Create blob and download URL
      const pdfBlob = pdf.output('blob')
      const downloadUrl = typeof URL !== 'undefined' && URL.createObjectURL 
        ? URL.createObjectURL(pdfBlob) 
        : undefined

      resolve({
        success: true,
        fileName,
        fileSize: pdfBlob.size,
        downloadUrl
      })

    } catch (error) {
      console.error('PDF export error:', error)
      resolve({
        success: false,
        fileName: '',
        fileSize: 0,
        error: error instanceof Error ? error.message : 'Unknown error occurred during PDF export'
      })
    }
  })
}

/**
 * Adds professional header with company branding
 */
function addPDFHeader(
  pdf: jsPDF,
  options: Required<PDFExportOptions>,
  colors: PDFColors,
  fontSizes: any,
  pageWidth: number,
  startY: number
): number {
  let currentY = startY

  // Add company logo if provided
  if (options.companyLogo) {
    try {
      pdf.addImage(options.companyLogo, 'PNG', options.margins.left, currentY, 30, 15)
      currentY += 20
    } catch (error) {
      console.warn('Could not add company logo:', error)
    }
  }

  // Company name
  pdf.setFontSize(fontSizes.title)
  pdf.setTextColor(colors.primary)
  pdf.setFont('helvetica', 'bold')
  pdf.text(options.companyName, options.margins.left, currentY)
  currentY += 10

  // Header text or statement title
  pdf.setFontSize(fontSizes.subtitle)
  pdf.setTextColor(colors.text)
  pdf.setFont('helvetica', 'normal')
  const headerText = options.headerText || getStatementTitle(undefined)
  pdf.text(headerText, options.margins.left, currentY)
  currentY += 8

  // Export date
  pdf.setFontSize(fontSizes.small)
  pdf.setTextColor(colors.secondary)
  pdf.text(`Generated on ${new Date().toLocaleDateString()}`, options.margins.left, currentY)
  currentY += 15

  // Add horizontal line
  pdf.setDrawColor(colors.border)
  pdf.setLineWidth(0.5)
  pdf.line(options.margins.left, currentY, pageWidth - options.margins.right, currentY)
  currentY += 10

  return currentY
}

/**
 * Adds executive summary with key metrics
 */
function addExecutiveSummary(
  pdf: jsPDF,
  data: { columns: string[], rows: any[] },
  config: AppConfig | undefined,
  options: Required<PDFExportOptions>,
  colors: PDFColors,
  fontSizes: any,
  pageWidth: number,
  pageHeight: number,
  startY: number
): number {
  let currentY = startY

  // Check if we need a new page
  if (currentY > pageHeight - 100) {
    pdf.addPage()
    currentY = options.margins.top
  }

  // Section title
  pdf.setFontSize(fontSizes.heading)
  pdf.setTextColor(colors.primary)
  pdf.setFont('helvetica', 'bold')
  pdf.text('Executive Summary', options.margins.left, currentY)
  currentY += 12

  // Extract key metrics
  const metrics = extractKeyMetrics(data, config)

  // Create summary content
  const summaryData = []
  
  if (config?.statementType === 'saas-business-model') {
    summaryData.push(['Key SaaS Metrics', ''])
    if (metrics.customers) summaryData.push(['Total Customers', formatNumber(metrics.customers)])
    if (metrics.mrr) summaryData.push(['Monthly Recurring Revenue', `$${formatNumber(metrics.mrr)}K`])
    if (metrics.arr) summaryData.push(['Annual Recurring Revenue', `$${formatNumber(metrics.arr)}K`])
    if (metrics.churnRate) summaryData.push(['Churn Rate', `${(metrics.churnRate * 100).toFixed(1)}%`])
  } else {
    summaryData.push(['Financial Highlights', ''])
    if (metrics.totalRevenue) summaryData.push(['Total Revenue', `$${formatNumber(metrics.totalRevenue)}K`])
    if (metrics.netIncome) summaryData.push(['Net Income', `$${formatNumber(metrics.netIncome)}K`])
    if (metrics.grossMargin) summaryData.push(['Gross Margin', `${(metrics.grossMargin * 100).toFixed(1)}%`])
    if (metrics.operatingMargin) summaryData.push(['Operating Margin', `${(metrics.operatingMargin * 100).toFixed(1)}%`])
  }

  // Add model information
  summaryData.push(['', ''])
  summaryData.push(['Model Information', ''])
  summaryData.push(['Industry', config?.industry || 'N/A'])
  summaryData.push(['Time Scale', config?.timeScale || 'N/A'])
  summaryData.push(['Company Size', config?.companySize || 'N/A'])
  summaryData.push(['Periods Covered', data.columns.length.toString()])

  // Create table for summary
  pdf.autoTable({
    startY: currentY,
    head: [],
    body: summaryData,
    theme: 'plain',
    styles: {
      fontSize: fontSizes.normal,
      cellPadding: 3,
      textColor: colors.text
    },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 60 },
      1: { cellWidth: 40 }
    },
    margin: { left: options.margins.left, right: options.margins.right },
    didParseCell: function(data) {
      if (data.row.index === 0 || data.row.index === 6) {
        data.cell.styles.fillColor = colors.background
        data.cell.styles.fontStyle = 'bold'
        data.cell.styles.textColor = colors.primary
      }
    }
  })

  return (pdf as any).lastAutoTable.finalY + 15
}

/**
 * Adds the main financial statement table with professional formatting
 */
function addFinancialStatementTable(
  pdf: jsPDF,
  data: { columns: string[], rows: any[] },
  config: AppConfig | undefined,
  options: Required<PDFExportOptions>,
  colors: PDFColors,
  fontSizes: any,
  pageWidth: number,
  pageHeight: number,
  startY: number
): number {
  let currentY = startY

  // Check if we need a new page
  if (currentY > pageHeight - 150) {
    pdf.addPage()
    currentY = options.margins.top
  }

  // Section title
  pdf.setFontSize(fontSizes.heading)
  pdf.setTextColor(colors.primary)
  pdf.setFont('helvetica', 'bold')
  const statementTitle = getStatementTitle(config?.statementType)
  pdf.text(statementTitle, options.margins.left, currentY)
  currentY += 12

  // Prepare table data
  const tableData = data.rows.map(row => {
    if (row.category === 'section_header') {
      return [row.name, ...Array(data.columns.length).fill('')]
    } else {
      return [
        row.name,
        ...row.values.map((value: any) => 
          typeof value === 'number' ? formatNumber(value) : (value || '0')
        )
      ]
    }
  })

  // Calculate column widths based on orientation
  const availableWidth = pageWidth - options.margins.left - options.margins.right
  const firstColumnWidth = Math.min(availableWidth * 0.4, 80)
  const dataColumnWidth = (availableWidth - firstColumnWidth) / data.columns.length

  // Create column styles
  const columnStyles: any = {
    0: { 
      cellWidth: firstColumnWidth,
      fontStyle: 'normal',
      halign: 'left'
    }
  }

  for (let i = 1; i <= data.columns.length; i++) {
    columnStyles[i] = {
      cellWidth: dataColumnWidth,
      halign: 'right',
      fontStyle: 'normal'
    }
  }

  // Create the main table
  pdf.autoTable({
    startY: currentY,
    head: [['Line Item', ...data.columns]],
    body: tableData,
    theme: 'striped',
    styles: {
      fontSize: fontSizes.small,
      cellPadding: 2,
      textColor: colors.text,
      lineColor: colors.border,
      lineWidth: 0.1
    },
    headStyles: {
      fillColor: colors.primary,
      textColor: '#FFFFFF',
      fontStyle: 'bold',
      fontSize: fontSizes.normal
    },
    columnStyles,
    margin: { left: options.margins.left, right: options.margins.right },
    didParseCell: function(data) {
      const row = data.row.raw
      
      // Section header styling
      if (row && row[0] && data.section === 'body') {
        const rowData = data.row.raw
        const originalRow = data.rows.find((r: any) => r.name === rowData[0])
        
        if (originalRow?.category === 'section_header') {
          data.cell.styles.fillColor = colors.background
          data.cell.styles.fontStyle = 'bold'
          data.cell.styles.textColor = colors.primary
        } else if (originalRow?.isTotal) {
          data.cell.styles.fillColor = colors.accent
          data.cell.styles.fontStyle = 'bold'
        } else if (originalRow?.isCalculated) {
          data.cell.styles.fillColor = '#F8F9FA'
          data.cell.styles.fontStyle = 'italic'
        }
      }
    },
    didDrawPage: function(data) {
      // Add page header for continuation pages
      if (data.pageNumber > 1) {
        pdf.setFontSize(fontSizes.small)
        pdf.setTextColor(colors.secondary)
        pdf.text(`${statementTitle} (continued)`, options.margins.left, 15)
      }
    }
  })

  return (pdf as any).lastAutoTable.finalY + 15
}

/**
 * Adds charts section with financial visualizations
 */
function addChartsSection(
  pdf: jsPDF,
  data: { columns: string[], rows: any[] },
  config: AppConfig | undefined,
  options: Required<PDFExportOptions>,
  colors: PDFColors,
  fontSizes: any,
  pageWidth: number,
  pageHeight: number,
  startY: number
): number {
  let currentY = startY

  // Check if we need a new page
  if (currentY > pageHeight - 200) {
    pdf.addPage()
    currentY = options.margins.top
  }

  // Section title
  pdf.setFontSize(fontSizes.heading)
  pdf.setTextColor(colors.primary)
  pdf.setFont('helvetica', 'bold')
  pdf.text('Financial Visualizations', options.margins.left, currentY)
  currentY += 12

  // Create visual chart representations
  const chartHeight = 80
  const chartWidth = (pageWidth - options.margins.left - options.margins.right - 10) / 2

  // Revenue trend visualization
  pdf.setDrawColor(colors.border)
  pdf.setFillColor(colors.background)
  pdf.rect(options.margins.left, currentY, chartWidth, chartHeight, 'FD')
  
  pdf.setFontSize(fontSizes.normal)
  pdf.setTextColor(colors.text)
  pdf.text('Revenue Trend', options.margins.left + 5, currentY + 10)
  
  // Draw simple line chart representation
  drawSimpleLineChart(pdf, data, options.margins.left + 5, currentY + 15, chartWidth - 10, 50, colors, 'revenue')

  // Profitability visualization
  pdf.rect(options.margins.left + chartWidth + 10, currentY, chartWidth, chartHeight, 'FD')
  pdf.setFontSize(fontSizes.normal)
  pdf.text('Profitability Analysis', options.margins.left + chartWidth + 15, currentY + 10)
  
  // Draw simple bar chart representation
  drawSimpleBarChart(pdf, data, options.margins.left + chartWidth + 15, currentY + 15, chartWidth - 10, 50, colors, 'netIncome')

  currentY += chartHeight + 20

  // Add chart data table
  const chartData = extractChartData(data, config)
  if (chartData.length > 0) {
    pdf.autoTable({
      startY: currentY,
      head: [['Period', 'Revenue', 'Net Income', 'Margin %']],
      body: chartData,
      theme: 'grid',
      styles: {
        fontSize: fontSizes.small,
        cellPadding: 2,
        textColor: colors.text
      },
      headStyles: {
        fillColor: colors.secondary,
        textColor: '#FFFFFF'
      },
      margin: { left: options.margins.left, right: options.margins.right }
    })
    
    currentY = (pdf as any).lastAutoTable.finalY + 15
  }

  return currentY
}

/**
 * Draws a simple line chart representation in PDF
 */
function drawSimpleLineChart(
  pdf: jsPDF,
  data: { columns: string[], rows: any[] },
  x: number,
  y: number,
  width: number,
  height: number,
  colors: PDFColors,
  dataType: string
): void {
  // Find the data row
  const dataRow = data.rows.find(row => 
    row.name.toLowerCase().includes(dataType) || 
    row.name.toLowerCase().includes('revenue') ||
    row.name.toLowerCase().includes('total')
  )

  if (!dataRow || !dataRow.values) return

  // Get values (skip TTM if present)
  const values = dataRow.values.slice(1, 7) // Take up to 6 periods
  if (values.length < 2) return

  // Normalize values for chart
  const maxValue = Math.max(...values.filter(v => typeof v === 'number'))
  const minValue = Math.min(...values.filter(v => typeof v === 'number'))
  const range = maxValue - minValue || 1

  // Draw axes
  pdf.setDrawColor(colors.border)
  pdf.setLineWidth(0.5)
  pdf.line(x, y + height, x + width, y + height) // X-axis
  pdf.line(x, y, x, y + height) // Y-axis

  // Draw line
  pdf.setDrawColor(colors.primary)
  pdf.setLineWidth(1.5)
  
  let prevX = x
  let prevY = y + height
  
  values.forEach((value, index) => {
    if (typeof value === 'number') {
      const chartX = x + (index * width / (values.length - 1))
      const chartY = y + height - ((value - minValue) / range * height)
      
      if (index > 0) {
        pdf.line(prevX, prevY, chartX, chartY)
      }
      
      // Draw data point
      pdf.setFillColor(colors.primary)
      pdf.circle(chartX, chartY, 1, 'F')
      
      prevX = chartX
      prevY = chartY
    }
  })
}

/**
 * Draws a simple bar chart representation in PDF
 */
function drawSimpleBarChart(
  pdf: jsPDF,
  data: { columns: string[], rows: any[] },
  x: number,
  y: number,
  width: number,
  height: number,
  colors: PDFColors,
  dataType: string
): void {
  // Find the data row
  const dataRow = data.rows.find(row => 
    row.name.toLowerCase().includes(dataType) || 
    row.name.toLowerCase().includes('net income') ||
    row.name.toLowerCase().includes('ebitda')
  )

  if (!dataRow || !dataRow.values) return

  // Get values (skip TTM if present)
  const values = dataRow.values.slice(1, 7) // Take up to 6 periods
  if (values.length < 1) return

  // Normalize values for chart
  const maxValue = Math.max(...values.filter(v => typeof v === 'number'))
  const minValue = Math.min(...values.filter(v => typeof v === 'number'), 0)
  const range = maxValue - minValue || 1

  // Draw axes
  pdf.setDrawColor(colors.border)
  pdf.setLineWidth(0.5)
  pdf.line(x, y + height, x + width, y + height) // X-axis
  pdf.line(x, y, x, y + height) // Y-axis

  // Draw bars
  const barWidth = width / values.length * 0.8
  const barSpacing = width / values.length * 0.2

  values.forEach((value, index) => {
    if (typeof value === 'number') {
      const barX = x + (index * width / values.length) + barSpacing / 2
      const barHeight = Math.abs(value - minValue) / range * height
      const barY = value >= 0 ? y + height - barHeight : y + height
      
      // Set color based on positive/negative
      pdf.setFillColor(value >= 0 ? colors.primary : '#dc2626')
      pdf.rect(barX, barY, barWidth, barHeight, 'F')
      
      // Add border
      pdf.setDrawColor(colors.border)
      pdf.setLineWidth(0.3)
      pdf.rect(barX, barY, barWidth, barHeight, 'S')
    }
  })
}

/**
 * Adds formulas documentation section
 */
function addFormulasSection(
  pdf: jsPDF,
  data: { columns: string[], rows: any[] },
  options: Required<PDFExportOptions>,
  colors: PDFColors,
  fontSizes: any,
  pageWidth: number,
  pageHeight: number,
  startY: number
): number {
  let currentY = startY

  // Check if we need a new page
  if (currentY > pageHeight - 100) {
    pdf.addPage()
    currentY = options.margins.top
  }

  // Section title
  pdf.setFontSize(fontSizes.heading)
  pdf.setTextColor(colors.primary)
  pdf.setFont('helvetica', 'bold')
  pdf.text('Formula Documentation', options.margins.left, currentY)
  currentY += 12

  // Extract formulas
  const formulaData = data.rows
    .filter(row => row.formula)
    .map(row => [
      row.name,
      row.formula,
      row.description || 'Calculated field'
    ])

  if (formulaData.length > 0) {
    pdf.autoTable({
      startY: currentY,
      head: [['Line Item', 'Formula', 'Description']],
      body: formulaData,
      theme: 'grid',
      styles: {
        fontSize: fontSizes.small,
        cellPadding: 3,
        textColor: colors.text,
        overflow: 'linebreak'
      },
      headStyles: {
        fillColor: colors.secondary,
        textColor: '#FFFFFF',
        fontStyle: 'bold'
      },
      columnStyles: {
        0: { cellWidth: 40 },
        1: { cellWidth: 60, fontStyle: 'italic' },
        2: { cellWidth: 50 }
      },
      margin: { left: options.margins.left, right: options.margins.right }
    })
    
    currentY = (pdf as any).lastAutoTable.finalY + 15
  } else {
    pdf.setFontSize(fontSizes.normal)
    pdf.setTextColor(colors.text)
    pdf.text('No calculated fields with formulas found in this model.', options.margins.left, currentY)
    currentY += 15
  }

  return currentY
}

/**
 * Adds metadata section
 */
function addMetadataSection(
  pdf: jsPDF,
  data: { columns: string[], rows: any[] },
  config: AppConfig | undefined,
  options: Required<PDFExportOptions>,
  colors: PDFColors,
  fontSizes: any,
  pageWidth: number,
  pageHeight: number,
  startY: number
): number {
  let currentY = startY

  // Check if we need a new page
  if (currentY > pageHeight - 100) {
    pdf.addPage()
    currentY = options.margins.top
  }

  // Section title
  pdf.setFontSize(fontSizes.heading)
  pdf.setTextColor(colors.primary)
  pdf.setFont('helvetica', 'bold')
  pdf.text('Model Information', options.margins.left, currentY)
  currentY += 12

  // Prepare metadata
  const metadataRows = [
    ['Export Date', new Date().toLocaleDateString()],
    ['Export Time', new Date().toLocaleTimeString()],
    ['Statement Type', getStatementTitle(config?.statementType)],
    ['Industry', config?.industry || 'N/A'],
    ['Time Scale', config?.timeScale || 'N/A'],
    ['Company Size', config?.companySize || 'N/A'],
    ['Total Line Items', data.rows.length.toString()],
    ['Time Periods', data.columns.length.toString()],
    ['Calculated Fields', data.rows.filter(row => row.isCalculated).length.toString()],
    ['Total Fields', data.rows.filter(row => row.isTotal).length.toString()],
    ['PDF Orientation', options.orientation],
    ['Page Size', options.pageSize.toUpperCase()]
  ]

  pdf.autoTable({
    startY: currentY,
    head: [],
    body: metadataRows,
    theme: 'plain',
    styles: {
      fontSize: fontSizes.normal,
      cellPadding: 3,
      textColor: colors.text
    },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 60 },
      1: { cellWidth: 60 }
    },
    margin: { left: options.margins.left, right: options.margins.right }
  })

  return (pdf as any).lastAutoTable.finalY + 15
}

/**
 * Adds page numbers and footers to all pages
 */
function addPageNumbersAndFooters(
  pdf: jsPDF,
  options: Required<PDFExportOptions>,
  colors: PDFColors,
  fontSizes: any
): void {
  const pageCount = pdf.getNumberOfPages()
  
  for (let i = 1; i <= pageCount; i++) {
    pdf.setPage(i)
    
    // Add page numbers if requested
    if (options.showPageNumbers) {
      pdf.setFontSize(fontSizes.small)
      pdf.setTextColor(colors.secondary)
      const pageText = `Page ${i} of ${pageCount}`
      const pageWidth = pdf.internal.pageSize.getWidth()
      const textWidth = pdf.getTextWidth(pageText)
      pdf.text(pageText, pageWidth - options.margins.right - textWidth, 
               pdf.internal.pageSize.getHeight() - 10)
    }
    
    // Add footer text if provided
    if (options.footerText) {
      pdf.setFontSize(fontSizes.small)
      pdf.setTextColor(colors.secondary)
      pdf.text(options.footerText, options.margins.left, 
               pdf.internal.pageSize.getHeight() - 10)
    }
  }
}

/**
 * Helper functions
 */
function getColorScheme(scheme: string): PDFColors {
  switch (scheme) {
    case 'corporate':
      return {
        primary: '#1F4E79',
        secondary: '#2C5282',
        accent: '#FFF5B7',
        text: '#2D3748',
        background: '#F8F9FA',
        border: '#E2E8F0'
      }
    case 'modern':
      return {
        primary: '#6366F1',
        secondary: '#8B5CF6',
        accent: '#F3E8FF',
        text: '#1F2937',
        background: '#F9FAFB',
        border: '#D1D5DB'
      }
    default:
      return {
        primary: '#374151',
        secondary: '#6B7280',
        accent: '#F3F4F6',
        text: '#111827',
        background: '#FFFFFF',
        border: '#E5E7EB'
      }
  }
}

function getFontSizes(size: string) {
  const base = size === 'small' ? 8 : size === 'large' ? 12 : 10
  return {
    title: base + 8,
    subtitle: base + 4,
    heading: base + 2,
    normal: base,
    small: base - 1
  }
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

function extractKeyMetrics(data: { columns: string[], rows: any[] }, config?: AppConfig): PDFMetrics {
  const metrics: PDFMetrics = {}
  
  // Find key metrics based on statement type
  data.rows.forEach(row => {
    const name = row.name.toLowerCase()
    const latestValue = row.values[row.values.length - 1]
    
    if (name.includes('total revenue') || name.includes('revenue')) {
      metrics.totalRevenue = latestValue
    } else if (name.includes('net income')) {
      metrics.netIncome = latestValue
    } else if (name.includes('customers') && name.includes('ending')) {
      metrics.customers = latestValue
    } else if (name.includes('mrr') || name.includes('monthly recurring')) {
      metrics.mrr = latestValue
    } else if (name.includes('arr') || name.includes('annual recurring')) {
      metrics.arr = latestValue
    }
  })
  
  // Calculate margins if possible
  if (metrics.totalRevenue && metrics.netIncome) {
    metrics.operatingMargin = metrics.netIncome / metrics.totalRevenue
  }
  
  return metrics
}

function extractChartData(data: { columns: string[], rows: any[] }, config?: AppConfig): any[][] {
  const chartData: any[][] = []
  
  // Find revenue and net income rows
  const revenueRow = data.rows.find(row => 
    row.name.toLowerCase().includes('total revenue') || 
    row.name.toLowerCase().includes('revenue')
  )
  const netIncomeRow = data.rows.find(row => 
    row.name.toLowerCase().includes('net income')
  )
  
  if (revenueRow && netIncomeRow) {
    data.columns.forEach((period, index) => {
      const revenue = revenueRow.values[index] || 0
      const netIncome = netIncomeRow.values[index] || 0
      const margin = revenue !== 0 ? ((netIncome / revenue) * 100).toFixed(1) : '0.0'
      
      chartData.push([
        period,
        formatNumber(revenue),
        formatNumber(netIncome),
        `${margin}%`
      ])
    })
  }
  
  return chartData
}

function formatNumber(value: number): string {
  if (value === 0 || value === null || value === undefined) return '0'
  
  const absValue = Math.abs(value)
  const formatted = absValue.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  })
  
  return value < 0 ? `(${formatted})` : formatted
}

function generatePDFFileName(config?: AppConfig, options?: Required<PDFExportOptions>): string {
  const statementType = getStatementTitle(config?.statementType)
  const timestamp = new Date().toISOString().split('T')[0]
  const companySlug = (options?.companyName || 'Financial_Model').replace(/[^a-zA-Z0-9]/g, '_')
  
  return `${companySlug}_${statementType.replace(/\s+/g, '_')}_${config?.timeScale?.replace(/\s+/g, '_') || 'Model'}_${timestamp}.pdf`
}

/**
 * Downloads the generated PDF file
 */
export function downloadPDF(result: ExportResult): void {
  if (result.success && result.downloadUrl) {
    const link = document.createElement('a')
    link.href = result.downloadUrl
    link.download = result.fileName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    // Clean up the URL
    if (typeof URL !== 'undefined' && URL.revokeObjectURL) {
      URL.revokeObjectURL(result.downloadUrl)
    }
  }
}