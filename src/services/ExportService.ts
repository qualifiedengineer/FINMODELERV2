import { ExportOptions, ExportData, ExportResult, ExcelExportOptions, CSVExportOptions, PDFExportOptions, JSONExportOptions } from '../types/export'
import { ExcelExporter } from './exporters/ExcelExporter'
import { CSVExporter } from './exporters/CSVExporter'
import { PDFExporter } from './exporters/PDFExporter'
import { JSONExporter } from './exporters/JSONExporter'

export class ExportService {
  private excelExporter: ExcelExporter
  private csvExporter: CSVExporter
  private pdfExporter: PDFExporter
  private jsonExporter: JSONExporter

  constructor() {
    this.excelExporter = new ExcelExporter()
    this.csvExporter = new CSVExporter()
    this.pdfExporter = new PDFExporter()
    this.jsonExporter = new JSONExporter()
  }

  async export(data: ExportData, options: ExportOptions): Promise<ExportResult> {
    try {
      // Validate input data
      this.validateExportData(data)
      
      // Generate filename if not provided
      if (!options.filename) {
        options.filename = this.generateFilename(data.statementType, options.format)
      }

      // Route to appropriate exporter
      switch (options.format) {
        case 'excel':
          return await this.excelExporter.export(data, options as ExcelExportOptions)
        case 'csv':
          return await this.csvExporter.export(data, options as CSVExportOptions)
        case 'pdf':
          return await this.pdfExporter.export(data, options as PDFExportOptions)
        case 'json':
          return await this.jsonExporter.export(data, options as JSONExportOptions)
        default:
          throw new Error(`Unsupported export format: ${options.format}`)
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown export error'
      }
    }
  }

  async exportMultiple(data: ExportData, formats: ExportOptions[]): Promise<ExportResult[]> {
    const results: ExportResult[] = []
    
    for (const options of formats) {
      const result = await this.export(data, options)
      results.push(result)
    }
    
    return results
  }

  getSupportedFormats(): string[] {
    return ['excel', 'csv', 'pdf', 'json']
  }

  getDefaultOptions(format: string): Partial<ExportOptions> {
    const baseOptions = {
      includeFormulas: true,
      includeMetadata: true,
      dateFormat: 'YYYY-MM-DD',
      numberFormat: '#,##0.00'
    }

    switch (format) {
      case 'excel':
        return {
          ...baseOptions,
          includeCharts: true,
          orientation: 'landscape' as const
        }
      case 'csv':
        return {
          ...baseOptions,
          delimiter: ',' as const,
          encoding: 'utf-8' as const
        }
      case 'pdf':
        return {
          ...baseOptions,
          orientation: 'landscape' as const,
          includeCharts: true
        }
      case 'json':
        return {
          ...baseOptions,
          includeMetadata: true
        }
      default:
        return baseOptions
    }
  }

  private validateExportData(data: ExportData): void {
    if (!data) {
      throw new Error('Export data is required')
    }
    
    if (!data.columns || data.columns.length === 0) {
      throw new Error('Export data must have columns')
    }
    
    if (!data.rows || data.rows.length === 0) {
      throw new Error('Export data must have rows')
    }
    
    if (!data.statementType) {
      throw new Error('Statement type is required')
    }
  }

  private generateFilename(statementType: string, format: string): string {
    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:.]/g, '-')
    const cleanStatementType = statementType.replace(/[^a-zA-Z0-9]/g, '_')
    return `${cleanStatementType}_${timestamp}.${this.getFileExtension(format)}`
  }

  private getFileExtension(format: string): string {
    switch (format) {
      case 'excel': return 'xlsx'
      case 'csv': return 'csv'
      case 'pdf': return 'pdf'
      case 'json': return 'json'
      default: return 'txt'
    }
  }

  // Utility method to prepare data from the application state
  static prepareExportData(
    statementType: string,
    columns: string[],
    rows: any[],
    config: any
  ): ExportData {
    return {
      statementType,
      columns,
      rows: rows.map(row => ({
        name: row.name || '',
        values: row.values || [],
        isCalculated: row.isCalculated || false,
        isTotal: row.isTotal || false,
        category: row.category || '',
        formula: row.formula,
        description: row.description,
        indent: row.indent,
        hasChildren: row.hasChildren
      })),
      metadata: {
        generatedAt: new Date().toISOString(),
        generatedBy: 'Financial Modeling Tool',
        version: '1.0.0',
        statementType,
        timeScale: config.timeScale || 'Monthly',
        industry: config.industry || 'General',
        companySize: config.companySize || 'Unknown',
        periodCount: columns.length,
        currency: 'USD'
      },
      config
    }
  }
}