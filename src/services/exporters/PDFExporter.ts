import jsPDF from 'jspdf'
import 'jspdf-autotable'
import { ExportData, ExportResult, PDFExportOptions } from '../../types/export'

// Extend jsPDF type to include autoTable
declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF
  }
}

export class PDFExporter {
  async export(data: ExportData, options: PDFExportOptions): Promise<ExportResult> {
    try {
      // Create PDF document
      const pdf = new jsPDF({
        orientation: options.orientation || 'landscape',
        unit: 'mm',
        format: options.pageSize || 'a4'
      })
      
      // Set margins
      const margins = options.margins || { top: 20, right: 20, bottom: 20, left: 20 }
      
      // Add header
      this.addHeader(pdf, data, options)
      
      // Add executive summary if requested
      if (options.includeExecutiveSummary) {
        this.addExecutiveSummary(pdf, data, options)
      }
      
      // Add main data table
      this.addDataTable(pdf, data, options, margins)
      
      // Add formulas page if requested
      if (options.includeFormulas) {
        this.addFormulasPage(pdf, data, options, margins)
      }
      
      // Add footer
      if (options.headerFooter) {
        this.addFooter(pdf, data, options)
      }
      
      // Generate PDF blob
      const pdfBlob = pdf.output('blob')
      
      return {
        success: true,
        filename: options.filename,
        data: pdfBlob,
        downloadUrl: URL.createObjectURL(pdfBlob)
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'PDF export failed'
      }
    }
  }
  
  private addHeader(pdf: jsPDF, data: ExportData, options: PDFExportOptions): void {
    const pageWidth = pdf.internal.pageSize.getWidth()
    let yPosition = 20
    
    // Company info
    if (options.companyInfo) {
      pdf.setFontSize(20)
      pdf.setFont('helvetica', 'bold')
      pdf.text(options.companyInfo.name, pageWidth / 2, yPosition, { align: 'center' })
      yPosition += 10
      
      if (options.companyInfo.address) {
        pdf.setFontSize(10)
        pdf.setFont('helvetica', 'normal')
        pdf.text(options.companyInfo.address, pageWidth / 2, yPosition, { align: 'center' })
        yPosition += 8
      }
    }
    
    // Statement title
    pdf.setFontSize(16)
    pdf.setFont('helvetica', 'bold')
    pdf.text(this.getStatementTitle(data.statementType), pageWidth / 2, yPosition, { align: 'center' })
    yPosition += 8
    
    // Generation info
    pdf.setFontSize(10)
    pdf.setFont('helvetica', 'normal')
    const generatedText = `Generated: ${new Date().toLocaleDateString()} | Time Scale: ${data.metadata.timeScale} | Industry: ${data.metadata.industry}`
    pdf.text(generatedText, pageWidth / 2, yPosition, { align: 'center' })
  }
  
  private addExecutiveSummary(pdf: jsPDF, data: ExportData, options: PDFExportOptions): void {
    pdf.addPage()
    
    const pageWidth = pdf.internal.pageSize.getWidth()
    const margins = options.margins || { top: 20, right: 20, bottom: 20, left: 20 }
    let yPosition = margins.top
    
    // Title
    pdf.setFontSize(16)
    pdf.setFont('helvetica', 'bold')
    pdf.text('Executive Summary', margins.left, yPosition)
    yPosition += 15
    
    // Key metrics based on statement type
    const keyMetrics = this.extractKeyMetrics(data)
    
    pdf.setFontSize(12)
    pdf.setFont('helvetica', 'normal')
    
    keyMetrics.forEach(metric => {
      pdf.text(`${metric.label}: ${metric.value}`, margins.left, yPosition)
      yPosition += 8
      
      if (yPosition > pdf.internal.pageSize.getHeight() - margins.bottom) {
        pdf.addPage()
        yPosition = margins.top
      }
    })
  }
  
  private addDataTable(pdf: jsPDF, data: ExportData, options: PDFExportOptions, margins: any): void {
    pdf.addPage()
    
    // Prepare table data
    const headers = ['Line Item', ...data.columns]
    const tableData = data.rows.map(row => {
      return [row.name, ...row.values.map(val => this.formatValue(val))]
    })
    
    // Configure table options
    const tableOptions = {
      head: [headers],
      body: tableData,
      startY: margins.top + 10,
      margin: margins,
      styles: {
        fontSize: 8,
        cellPadding: 2
      },
      headStyles: {
        fillColor: [230, 230, 250],
        textColor: [0, 0, 0],
        fontStyle: 'bold'
      },
      columnStyles: {
        0: { cellWidth: 40 } // First column (line items) wider
      }
    }
    
    pdf.autoTable(tableOptions)
  }
  
  private addFormulasPage(pdf: jsPDF, data: ExportData, options: PDFExportOptions, margins: any): void {
    pdf.addPage()
    
    // Title
    pdf.setFontSize(16)
    pdf.setFont('helvetica', 'bold')
    pdf.text('Formulas and Calculations', margins.left, margins.top)
    
    // Prepare formulas data
    const formulasData = data.rows
      .filter(row => row.formula)
      .map(row => [row.name, row.formula || '', row.description || ''])
    
    if (formulasData.length > 0) {
      const formulasOptions = {
        head: [['Line Item', 'Formula', 'Description']],
        body: formulasData,
        startY: margins.top + 15,
        margin: margins,
        styles: {
          fontSize: 9,
          cellPadding: 3
        },
        headStyles: {
          fillColor: [230, 230, 250],
          textColor: [0, 0, 0],
          fontStyle: 'bold'
        },
        columnStyles: {
          0: { cellWidth: 50 },
          1: { cellWidth: 60 },
          2: { cellWidth: 70 }
        }
      }
      
      pdf.autoTable(formulasOptions)
    }
  }
  
  private addFooter(pdf: jsPDF, data: ExportData, options: PDFExportOptions): void {
    const pageCount = pdf.getNumberOfPages()
    
    for (let i = 1; i <= pageCount; i++) {
      pdf.setPage(i)
      
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      
      // Footer text
      pdf.setFontSize(8)
      pdf.setFont('helvetica', 'normal')
      
      // Left side - generation info
      pdf.text(`Generated by Financial Modeling Tool`, 20, pageHeight - 10)
      
      // Right side - page number
      pdf.text(`Page ${i} of ${pageCount}`, pageWidth - 20, pageHeight - 10, { align: 'right' })
    }
  }
  
  private extractKeyMetrics(data: ExportData): Array<{ label: string; value: string }> {
    const metrics: Array<{ label: string; value: string }> = []
    
    // Extract key metrics based on statement type
    switch (data.statementType) {
      case 'income-statement':
        this.extractIncomeStatementMetrics(data, metrics)
        break
      case 'balance-sheet':
        this.extractBalanceSheetMetrics(data, metrics)
        break
      case 'cash-flow-statement':
        this.extractCashFlowMetrics(data, metrics)
        break
      case 'saas-business-model':
        this.extractSaasMetrics(data, metrics)
        break
    }
    
    return metrics
  }
  
  private extractIncomeStatementMetrics(data: ExportData, metrics: Array<{ label: string; value: string }>): void {
    const totalRevenueRow = data.rows.find(row => row.name.toLowerCase().includes('total revenue'))
    const netIncomeRow = data.rows.find(row => row.name.toLowerCase().includes('net income'))
    const grossProfitRow = data.rows.find(row => row.name.toLowerCase().includes('gross profit'))
    
    if (totalRevenueRow && totalRevenueRow.values.length > 0) {
      metrics.push({ label: 'Total Revenue', value: this.formatCurrency(totalRevenueRow.values[totalRevenueRow.values.length - 1]) })
    }
    
    if (grossProfitRow && grossProfitRow.values.length > 0) {
      metrics.push({ label: 'Gross Profit', value: this.formatCurrency(grossProfitRow.values[grossProfitRow.values.length - 1]) })
    }
    
    if (netIncomeRow && netIncomeRow.values.length > 0) {
      metrics.push({ label: 'Net Income', value: this.formatCurrency(netIncomeRow.values[netIncomeRow.values.length - 1]) })
    }
  }
  
  private extractSaasMetrics(data: ExportData, metrics: Array<{ label: string; value: string }>): void {
    const mrrRow = data.rows.find(row => row.name.toLowerCase().includes('mrr'))
    const arrRow = data.rows.find(row => row.name.toLowerCase().includes('arr'))
    const endingCustomersRow = data.rows.find(row => row.name.toLowerCase().includes('ending customers'))
    
    if (endingCustomersRow && endingCustomersRow.values.length > 0) {
      metrics.push({ label: 'Ending Customers', value: endingCustomersRow.values[endingCustomersRow.values.length - 1].toString() })
    }
    
    if (mrrRow && mrrRow.values.length > 0) {
      metrics.push({ label: 'MRR', value: this.formatCurrency(mrrRow.values[mrrRow.values.length - 1]) })
    }
    
    if (arrRow && arrRow.values.length > 0) {
      metrics.push({ label: 'ARR', value: this.formatCurrency(arrRow.values[arrRow.values.length - 1]) })
    }
  }
  
  private extractBalanceSheetMetrics(data: ExportData, metrics: Array<{ label: string; value: string }>): void {
    const totalAssetsRow = data.rows.find(row => row.name.toLowerCase().includes('total assets'))
    const totalLiabilitiesRow = data.rows.find(row => row.name.toLowerCase().includes('total liabilities'))
    const totalEquityRow = data.rows.find(row => row.name.toLowerCase().includes('total equity'))
    
    if (totalAssetsRow && totalAssetsRow.values.length > 0) {
      metrics.push({ label: 'Total Assets', value: this.formatCurrency(totalAssetsRow.values[totalAssetsRow.values.length - 1]) })
    }
    
    if (totalLiabilitiesRow && totalLiabilitiesRow.values.length > 0) {
      metrics.push({ label: 'Total Liabilities', value: this.formatCurrency(totalLiabilitiesRow.values[totalLiabilitiesRow.values.length - 1]) })
    }
    
    if (totalEquityRow && totalEquityRow.values.length > 0) {
      metrics.push({ label: 'Total Equity', value: this.formatCurrency(totalEquityRow.values[totalEquityRow.values.length - 1]) })
    }
  }
  
  private extractCashFlowMetrics(data: ExportData, metrics: Array<{ label: string; value: string }>): void {
    const operatingCashFlowRow = data.rows.find(row => row.name.toLowerCase().includes('operating cash flow'))
    const endingCashRow = data.rows.find(row => row.name.toLowerCase().includes('ending cash'))
    
    if (operatingCashFlowRow && operatingCashFlowRow.values.length > 0) {
      metrics.push({ label: 'Operating Cash Flow', value: this.formatCurrency(operatingCashFlowRow.values[operatingCashFlowRow.values.length - 1]) })
    }
    
    if (endingCashRow && endingCashRow.values.length > 0) {
      metrics.push({ label: 'Ending Cash', value: this.formatCurrency(endingCashRow.values[endingCashRow.values.length - 1]) })
    }
  }
  
  private formatValue(value: any): string {
    if (typeof value === 'number') {
      return this.formatCurrency(value)
    }
    return value?.toString() || ''
  }
  
  private formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value)
  }
  
  private getStatementTitle(statementType: string): string {
    const titles: { [key: string]: string } = {
      'income-statement': 'Income Statement',
      'balance-sheet': 'Balance Sheet',
      'cash-flow-statement': 'Cash Flow Statement',
      'saas-business-model': 'SaaS Business Model'
    }
    
    return titles[statementType] || 'Financial Statement'
  }
}