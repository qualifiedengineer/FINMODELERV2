import { ExportData, ExportResult, CSVExportOptions } from '../../types/export'

export class CSVExporter {
  async export(data: ExportData, options: CSVExportOptions): Promise<ExportResult> {
    try {
      let csvContent = ''
      
      // Add metadata header if requested
      if (options.includeMetadata) {
        csvContent += this.createMetadataHeader(data, options)
        csvContent += '\n\n' // Empty lines to separate metadata from data
      }
      
      // Add column headers if requested
      if (options.includeHeaders !== false) {
        const headers = ['Line Item', ...data.columns]
        csvContent += this.formatCSVRow(headers, options)
        csvContent += '\n'
      }
      
      // Add data rows
      data.rows.forEach(row => {
        const rowData = [row.name, ...row.values.map(val => this.formatValue(val, options))]
        csvContent += this.formatCSVRow(rowData, options)
        csvContent += '\n'
      })
      
      // Add formulas section if requested
      if (options.includeFormulas) {
        csvContent += '\n\n' // Empty lines
        csvContent += this.createFormulasSection(data, options)
      }
      
      // Create blob with proper encoding
      const encoder = new TextEncoder()
      const encodedContent = encoder.encode(csvContent)
      
      const blob = new Blob([encodedContent], {
        type: 'text/csv;charset=utf-8'
      })
      
      return {
        success: true,
        filename: options.filename,
        data: blob,
        downloadUrl: URL.createObjectURL(blob)
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'CSV export failed'
      }
    }
  }
  
  private createMetadataHeader(data: ExportData, options: CSVExportOptions): string {
    const delimiter = options.delimiter
    let header = ''
    
    // Company info if provided
    if (options.companyInfo) {
      header += `Company${delimiter}${this.escapeCSVValue(options.companyInfo.name, options)}\n`
      if (options.companyInfo.address) {
        header += `Address${delimiter}${this.escapeCSVValue(options.companyInfo.address, options)}\n`
      }
    }
    
    // Metadata
    header += `Statement Type${delimiter}${this.escapeCSVValue(data.metadata.statementType, options)}\n`
    header += `Generated At${delimiter}${this.escapeCSVValue(data.metadata.generatedAt, options)}\n`
    header += `Time Scale${delimiter}${this.escapeCSVValue(data.metadata.timeScale, options)}\n`
    header += `Industry${delimiter}${this.escapeCSVValue(data.metadata.industry, options)}\n`
    header += `Company Size${delimiter}${this.escapeCSVValue(data.metadata.companySize, options)}\n`
    header += `Currency${delimiter}${this.escapeCSVValue(data.metadata.currency, options)}\n`
    
    return header
  }
  
  private createFormulasSection(data: ExportData, options: CSVExportOptions): string {
    const delimiter = options.delimiter
    let formulasSection = ''
    
    // Header for formulas section
    formulasSection += `Formulas and Calculations\n`
    formulasSection += `Line Item${delimiter}Formula${delimiter}Description\n`
    
    // Add formulas
    data.rows.forEach(row => {
      if (row.formula) {
        const rowData = [
          row.name,
          row.formula,
          row.description || ''
        ]
        formulasSection += this.formatCSVRow(rowData, options) + '\n'
      }
    })
    
    return formulasSection
  }
  
  private formatCSVRow(values: any[], options: CSVExportOptions): string {
    return values
      .map(value => this.escapeCSVValue(value, options))
      .join(options.delimiter)
  }
  
  private escapeCSVValue(value: any, options: CSVExportOptions): string {
    if (value === null || value === undefined) {
      return ''
    }
    
    let stringValue = value.toString()
    
    // Escape formulas if requested
    if (options.escapeFormulas && stringValue.startsWith('=')) {
      stringValue = "'" + stringValue
    }
    
    // Quote strings if they contain delimiter, quotes, or newlines
    const needsQuoting = options.quoteStrings !== false && (
      stringValue.includes(options.delimiter) ||
      stringValue.includes('"') ||
      stringValue.includes('\n') ||
      stringValue.includes('\r')
    )
    
    if (needsQuoting) {
      // Escape existing quotes by doubling them
      stringValue = stringValue.replace(/"/g, '""')
      stringValue = `"${stringValue}"`
    }
    
    return stringValue
  }
  
  private formatValue(value: any, options: CSVExportOptions): string {
    if (typeof value === 'number') {
      // Format numbers according to options
      if (options.numberFormat) {
        return this.formatNumber(value, options.numberFormat)
      }
      return value.toString()
    }
    
    if (value instanceof Date) {
      // Format dates according to options
      if (options.dateFormat) {
        return this.formatDate(value, options.dateFormat)
      }
      return value.toISOString().split('T')[0] // Default to YYYY-MM-DD
    }
    
    return value?.toString() || ''
  }
  
  private formatNumber(value: number, format: string): string {
    // Simple number formatting - in a real implementation, you might use a library like numeral.js
    if (format === '#,##0.00') {
      return value.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })
    }
    
    if (format === '#,##0') {
      return value.toLocaleString('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      })
    }
    
    return value.toString()
  }
  
  private formatDate(date: Date, format: string): string {
    // Simple date formatting - in a real implementation, you might use a library like date-fns
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    
    switch (format) {
      case 'YYYY-MM-DD':
        return `${year}-${month}-${day}`
      case 'MM/DD/YYYY':
        return `${month}/${day}/${year}`
      case 'DD/MM/YYYY':
        return `${day}/${month}/${year}`
      default:
        return `${year}-${month}-${day}`
    }
  }
}