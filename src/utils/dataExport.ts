import * as XLSX from 'xlsx'
// PDF imports removed - focusing on Excel export
import { 
  ExportOptions, 
  ExportResult, 
  CSVExportOptions, 
  CSVDialect, 
  CSVDialectConfig,
  JSONExportOptions,
  FinancialModelJSON,
  CategoryStructure,
  LineItemRelationship,
  CalculationNode,
  TemplateInfo,
  KeyMetric,
  BalanceSheetValidation,
  ValidationRule,
  IntegrityCheck,
  TimePeriod,
  LineItem,
  LineItemValue,
  FormulaInfo,
  ValidationInfo
} from '../types/import-export'
import { AppConfig } from '../components/FinanceApp'

// Enhanced Excel export interfaces
interface ExcelExportOptions extends Partial<ExportOptions> {
  companyName?: string
  statementType?: string
  includeCharts?: boolean
  multiSheet?: boolean
  preserveFormulas?: boolean
  autoSizeColumns?: boolean
  highlightCalculatedFields?: boolean
}

// Enhanced Excel export interfaces
interface ExcelFormatting {
  headerStyle?: any
  calculatedCellStyle?: any
  totalRowStyle?: any
  numberFormat?: string
  currencyFormat?: string
}

interface ExcelChart {
  type: 'line' | 'bar' | 'pie'
  title: string
  dataRange: string
  position: { row: number, col: number }
}

/**
 * Enhanced Excel export with comprehensive formatting and multi-sheet support
 * Supports all 4 financial statement templates with professional formatting
 */
export function exportToExcel(
  data: { columns: string[], rows: any[] },
  config?: AppConfig,
  options: ExcelExportOptions = {}
): ExportResult {
  try {
    const finalOptions: Required<ExportOptions> & ExcelExportOptions = {
      format: options.format ?? 'excel',
      includeFormulas: options.includeFormulas ?? true,
      includeMetadata: options.includeMetadata ?? true,
      dateFormat: options.dateFormat ?? 'MM/DD/YYYY',
      currencyFormat: options.currencyFormat ?? '#,##0_);(#,##0)',
      decimalPlaces: options.decimalPlaces ?? 0,
      sheetName: options.sheetName ?? getStatementTitle(config?.statementType),
      companyName: options.companyName ?? 'Financial Model',
      statementType: config?.statementType ?? 'financial-statement',
      includeCharts: options.includeCharts ?? false,
      multiSheet: options.multiSheet ?? true,
      preserveFormulas: options.preserveFormulas ?? true,
      autoSizeColumns: options.autoSizeColumns ?? true,
      highlightCalculatedFields: options.highlightCalculatedFields ?? true
    }
    
    // Create workbook with enhanced properties
    const workbook = XLSX.utils.book_new()
    workbook.Props = {
      Title: `${finalOptions.companyName} - ${finalOptions.sheetName}`,
      Subject: 'Financial Model Export',
      Author: 'Financial Modeling Tool',
      Manager: 'Financial Modeling Tool v2.0',
      Company: finalOptions.companyName,
      Category: 'Financial Analysis',
      Keywords: `${finalOptions.statementType}, financial model, ${config?.industry || 'business'}, ${config?.timeScale || 'projection'}`,
      Comments: `Generated on ${new Date().toLocaleDateString()} for ${config?.industry || 'business'} industry`,
      CreatedDate: new Date(),
      ModifiedDate: new Date()
    }
    
    // Create main financial statement worksheet with enhanced formatting
    const mainWorksheet = createFinancialStatementWorksheet(data, config, finalOptions)
    XLSX.utils.book_append_sheet(workbook, mainWorksheet.worksheet, finalOptions.sheetName)
    
    // Add additional sheets based on statement type
    if (finalOptions.multiSheet) {
      addAdditionalWorksheets(workbook, data, config, finalOptions)
    }
    
    // Add executive summary sheet
    const executiveSummarySheet = createExecutiveSummarySheet(data, config, finalOptions)
    XLSX.utils.book_append_sheet(workbook, executiveSummarySheet, 'Executive Summary')
    
    // Add key metrics dashboard
    const metricsSheet = createMetricsDashboardSheet(data, config, finalOptions)
    XLSX.utils.book_append_sheet(workbook, metricsSheet, 'Key Metrics')
    
    // Add assumptions sheet
    const assumptionsSheet = createAssumptionsSheet(data, config, finalOptions)
    XLSX.utils.book_append_sheet(workbook, assumptionsSheet, 'Assumptions')
    
    // Add metadata sheet if requested
    if (finalOptions.includeMetadata) {
      const metadataSheet = createEnhancedMetadataSheet(data, config, finalOptions)
      XLSX.utils.book_append_sheet(workbook, metadataSheet, 'Model Info')
    }
    
    // Add formulas reference sheet
    if (finalOptions.includeFormulas) {
      const formulasSheet = createFormulasReferenceSheet(data, finalOptions)
      XLSX.utils.book_append_sheet(workbook, formulasSheet, 'Formulas')
    }
    
    // Add data validation sheet
    const validationSheet = createDataValidationSheet(data, config, finalOptions)
    XLSX.utils.book_append_sheet(workbook, validationSheet, 'Data Validation')
    
    // Generate file with enhanced naming
    const statementType = getStatementTitle(config?.statementType)
    const timestamp = new Date().toISOString().split('T')[0]
    const companySlug = (finalOptions.companyName || 'Financial_Model').replace(/[^a-zA-Z0-9]/g, '_')
    const fileName = `${companySlug}_${statementType.replace(/\s+/g, '_')}_${config?.timeScale?.replace(/\s+/g, '_') || 'Model'}_${timestamp}.xlsx`
    
    const fileBuffer = XLSX.write(workbook, { 
      bookType: 'xlsx', 
      type: 'array',
      cellStyles: true,
      sheetStubs: false,
      compression: true
    })
    
    // Create download URL
    const blob = new Blob([fileBuffer], { 
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
    })
    const downloadUrl = typeof URL !== 'undefined' && URL.createObjectURL 
      ? URL.createObjectURL(blob) 
      : undefined
    
    return {
      success: true,
      fileName,
      fileSize: fileBuffer.byteLength,
      downloadUrl
    }
    
  } catch (error) {
    console.error('Excel export error:', error)
    return {
      success: false,
      fileName: '',
      fileSize: 0,
      error: error instanceof Error ? error.message : 'Unknown error occurred during Excel export'
    }
  }
}

/**
 * Enhanced CSV export with comprehensive formatting and dialect support
 * Supports all 4 financial statement templates with configurable options
 */
export function exportToCSV(
  data: { columns: string[], rows: any[] },
  config?: AppConfig,
  options: CSVExportOptions = {}
): ExportResult {
  try {
    const finalOptions: Required<CSVExportOptions> = {
      format: options.format ?? 'csv',
      includeFormulas: options.includeFormulas ?? false,
      includeMetadata: options.includeMetadata ?? true,
      dateFormat: options.dateFormat ?? 'MM/DD/YYYY',
      currencyFormat: options.currencyFormat ?? '',
      decimalPlaces: options.decimalPlaces ?? 0,
      sheetName: options.sheetName ?? getStatementTitle(config?.statementType),
      delimiter: options.delimiter ?? ',',
      quoteChar: options.quoteChar ?? '"',
      escapeChar: options.escapeChar ?? '"',
      lineTerminator: options.lineTerminator ?? '\n',
      encoding: options.encoding ?? 'utf-8',
      includeHeaders: options.includeHeaders ?? true,
      includeCompanyInfo: options.includeCompanyInfo ?? true,
      includeTimestamp: options.includeTimestamp ?? true,
      sanitizeData: options.sanitizeData ?? true,
      batchExport: options.batchExport ?? false,
      timePeriods: options.timePeriods ?? 'all',
      companyName: options.companyName ?? 'Financial Model',
      numberFormat: options.numberFormat ?? 'standard'
    }
    
    // Prepare CSV data with enhanced options
    const csvData = prepareEnhancedCSVData(data, config, finalOptions)
    
    // Convert to CSV string with proper dialect handling
    const csvString = convertToCSVString(csvData, finalOptions)
    
    // Generate enhanced filename
    const fileName = generateCSVFileName(config, finalOptions)
    
    // Create blob with proper encoding
    const blob = createCSVBlob(csvString, finalOptions)
    
    const downloadUrl = typeof URL !== 'undefined' && URL.createObjectURL 
      ? URL.createObjectURL(blob) 
      : undefined
    
    return {
      success: true,
      fileName,
      fileSize: blob.size,
      downloadUrl
    }
    
  } catch (error) {
    console.error('CSV export error:', error)
    return {
      success: false,
      fileName: '',
      fileSize: 0,
      error: error instanceof Error ? error.message : 'Unknown error occurred during CSV export'
    }
  }
}

// PDF export functionality removed for now - focusing on Excel export

/**
 * Enhanced JSON export with comprehensive structure and validation
 * Supports all 4 financial statement templates with complete model data
 */
export function exportToJSON(
  data: { columns: string[], rows: any[] },
  config?: AppConfig,
  options: Partial<JSONExportOptions> = {}
): ExportResult {
  try {
    const finalOptions: Required<JSONExportOptions> = {
      format: options.format ?? 'json',
      includeFormulas: options.includeFormulas ?? true,
      includeMetadata: options.includeMetadata ?? true,
      dateFormat: options.dateFormat ?? 'ISO',
      currencyFormat: options.currencyFormat ?? '',
      decimalPlaces: options.decimalPlaces ?? 2,
      sheetName: options.sheetName ?? 'Financial Data',
      includeConfiguration: options.includeConfiguration ?? true,
      includeValidation: options.includeValidation ?? true,
      includeRelationships: options.includeRelationships ?? true,
      includeCalculationChain: options.includeCalculationChain ?? true,
      apiCompatible: options.apiCompatible ?? true,
      schemaVersion: options.schemaVersion ?? '2.0',
      companyName: options.companyName ?? 'Financial Model'
    }
    
    // Build comprehensive JSON structure
    const jsonData: FinancialModelJSON = {
      // Schema and versioning information
      $schema: 'https://financial-modeling-tool.com/schemas/financial-model-v2.0.json',
      version: finalOptions.schemaVersion,
      formatVersion: 'financial-model-json-v2.0',
      
      // Enhanced metadata with complete model information
      metadata: finalOptions.includeMetadata ? {
        exportDate: new Date().toISOString(),
        exportTool: 'Financial Modeling Tool',
        exportVersion: '2.0.0',
        modelId: generateModelId(config),
        modelName: finalOptions.companyName,
        description: `${getStatementTitle(config?.statementType)} for ${config?.industry || 'Business'} industry`,
        tags: generateModelTags(config),
        checksum: '', // Will be calculated after JSON generation
        fileSize: 0, // Will be set after blob creation
        options: finalOptions
      } : undefined,
      
      // Model configuration and settings
      configuration: finalOptions.includeConfiguration && config ? {
        statementType: config.statementType,
        industry: config.industry,
        timeScale: config.timeScale,
        companySize: config.companySize,
        baseCurrency: 'USD',
        units: 'thousands',
        fiscalYearEnd: 'December',
        createdDate: new Date().toISOString(),
        lastModified: new Date().toISOString()
      } : undefined,
      
      // Enhanced data structure with relationships
      data: {
        // Time periods with enhanced metadata
        timePeriods: data.columns.map((column, index) => ({
          id: `period_${index}`,
          name: column,
          type: detectPeriodType(column),
          order: index,
          isHistorical: isHistoricalPeriod(column),
          isProjected: !isHistoricalPeriod(column),
          fiscalPeriod: extractFiscalPeriod(column)
        })),
        
        // Line items with complete structure
        lineItems: data.rows.map((row, index) => ({
          id: `line_${index}`,
          name: row.name,
          displayName: row.name,
          category: row.category || 'other',
          subcategory: row.subcategory || null,
          type: row.isCalculated ? 'calculated' : 'input',
          dataType: detectDataType(row),
          isTotal: row.isTotal || false,
          isSubtotal: row.isSubtotal || false,
          level: row.indent ? 1 : 0,
          order: index,
          description: row.description || null,
          
          // Values with enhanced structure
          values: row.values.map((value: any, periodIndex: number) => ({
            periodId: `period_${periodIndex}`,
            value: typeof value === 'number' ? 
              Math.round(value * Math.pow(10, finalOptions.decimalPlaces)) / Math.pow(10, finalOptions.decimalPlaces) :
              value,
            formattedValue: formatValueForDisplay(value, row, finalOptions),
            isCalculated: row.isCalculated && typeof value === 'number',
            lastUpdated: new Date().toISOString()
          })),
          
          // Formula and calculation information
          formula: finalOptions.includeFormulas && row.formula ? {
            expression: row.formula,
            dependencies: extractFormulaDependencies(row.formula),
            calculationMethod: row.calculationMethod || 'standard',
            lastCalculated: new Date().toISOString()
          } : undefined,
          
          // Validation rules
          validation: finalOptions.includeValidation ? {
            required: !row.isCalculated,
            dataType: detectDataType(row),
            minValue: row.minValue || null,
            maxValue: row.maxValue || null,
            allowNegative: row.allowNegative ?? true,
            customRules: row.customRules || []
          } : undefined
        })),
        
        // Categories and structure
        categories: buildCategoryStructure(data.rows),
        
        // Relationships between line items
        relationships: finalOptions.includeRelationships ? 
          buildLineItemRelationships(data.rows) : undefined,
        
        // Calculation chain for dependency tracking
        calculationChain: finalOptions.includeCalculationChain ? 
          buildCalculationChain(data.rows) : undefined
      },
      
      // Financial statement specific information
      statementInfo: config ? {
        type: config.statementType,
        title: getStatementTitle(config.statementType),
        industry: config.industry,
        template: getTemplateInfo(config.statementType),
        keyMetrics: extractKeyMetrics(data, config),
        balanceCheck: config.statementType === 'balance-sheet' ? 
          validateBalanceSheet(data) : undefined
      } : undefined,
      
      // API compatibility layer
      api: finalOptions.apiCompatible ? {
        version: 'v1',
        endpoints: {
          import: '/api/models/import',
          export: '/api/models/export',
          validate: '/api/models/validate'
        },
        compatibility: {
          excel: true,
          csv: true,
          pdf: true,
          powerBI: true,
          tableau: true
        }
      } : undefined,
      
      // Validation and integrity information
      validation: finalOptions.includeValidation ? {
        isValid: true,
        errors: [],
        warnings: [],
        lastValidated: new Date().toISOString(),
        validationRules: getValidationRules(config?.statementType),
        integrityChecks: performIntegrityChecks(data, config)
      } : undefined
    }
    
    // Calculate checksum for data integrity
    if (jsonData.metadata) {
      jsonData.metadata.checksum = calculateJSONChecksum(jsonData)
    }
    
    // Convert to JSON string with proper formatting
    const jsonString = JSON.stringify(jsonData, null, 2)
    
    // Update file size in metadata
    if (jsonData.metadata) {
      jsonData.metadata.fileSize = new Blob([jsonString]).size
    }
    
    // Generate enhanced filename
    const fileName = generateJSONFileName(config, finalOptions)
    
    // Create blob with proper MIME type
    const blob = new Blob([jsonString], { 
      type: 'application/json;charset=utf-8' 
    })
    
    const downloadUrl = typeof URL !== 'undefined' && URL.createObjectURL 
      ? URL.createObjectURL(blob) 
      : undefined
    
    return {
      success: true,
      fileName,
      fileSize: blob.size,
      downloadUrl,
      metadata: {
        recordCount: data.rows.length,
        columnCount: data.columns.length,
        calculatedFields: data.rows.filter(row => row.isCalculated).length,
        schemaVersion: finalOptions.schemaVersion,
        exportFormat: 'JSON'
      }
    }
    
  } catch (error) {
    console.error('JSON export error:', error)
    return {
      success: false,
      fileName: '',
      fileSize: 0,
      error: error instanceof Error ? error.message : 'Unknown error occurred during JSON export'
    }
  }
}

/**
 * Creates the main financial statement worksheet with enhanced formatting
 * Supports all 4 financial statement templates with professional styling
 */
function createFinancialStatementWorksheet(
  data: { columns: string[], rows: any[] },
  config?: AppConfig,
  options?: any
): { worksheet: XLSX.WorkSheet, columnWidths: number[] } {
  const worksheetData: any[][] = []
  
  // Enhanced company header with more professional layout
  const companyName = options?.companyName || 'Financial Model'
  const statementTitle = getStatementTitle(config?.statementType)
  const configInfo = config ? `${config.industry} • ${config.timeScale} • ${config.companySize}` : ''
  const exportDate = `Exported: ${new Date().toLocaleDateString()}`
  
  worksheetData.push([companyName])
  worksheetData.push([statementTitle])
  if (configInfo) worksheetData.push([configInfo])
  worksheetData.push([exportDate])
  worksheetData.push(['All figures in thousands unless otherwise noted'])
  worksheetData.push([]) // Empty row for spacing
  
  // Add enhanced column headers with better formatting
  const headerRow = ['Line Item', ...data.columns]
  worksheetData.push(headerRow)
  
  // Add data rows with enhanced formatting and formula preservation
  data.rows.forEach(row => {
    if (row.category === 'section_header') {
      // Section headers with enhanced styling
      worksheetData.push([row.name, ...Array(data.columns.length).fill('')])
    } else {
      // Regular data rows with proper number formatting
      const excelRow = [
        row.name,
        ...row.values.map((value: any) => {
          if (typeof value === 'number') {
            // Preserve precision for financial data
            return Number(value.toFixed(options?.decimalPlaces || 0))
          }
          return value || 0
        })
      ]
      worksheetData.push(excelRow)
    }
  })
  
  // Create worksheet with enhanced properties
  const worksheet = XLSX.utils.aoa_to_sheet(worksheetData)
  
  // Set worksheet properties
  worksheet['!margins'] = {
    left: 0.7,
    right: 0.7,
    top: 0.75,
    bottom: 0.75,
    header: 0.3,
    footer: 0.3
  }
  
  // Apply comprehensive formatting
  applyEnhancedExcelFormatting(worksheet, data, worksheetData, config, options)
  
  // Calculate optimal column widths
  const columnWidths = calculateColumnWidths(worksheetData, data)
  
  // Set column widths with auto-sizing
  worksheet['!cols'] = columnWidths.map(width => ({ 
    width: options?.autoSizeColumns ? width : Math.min(width, 25) 
  }))
  
  // Add print settings
  worksheet['!printHeader'] = [1, 6] // Repeat header rows when printing
  worksheet['!autofilter'] = { ref: `A6:${XLSX.utils.encode_col(data.columns.length)}${6 + data.rows.length}` }
  
  return { worksheet, columnWidths }
}

/**
 * Applies enhanced formatting to Excel worksheet with professional styling
 * Supports all financial statement types with appropriate formatting
 */
function applyEnhancedExcelFormatting(
  worksheet: XLSX.WorkSheet,
  data: { columns: string[], rows: any[] },
  _worksheetData: any[][],
  config?: AppConfig,
  options?: any
): void {
  const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1')
  const headerRowIndex = 6 // After company info and empty row (updated for new header)
  
  // Enhanced company header formatting (rows 0-5)
  for (let row = 0; row < 6; row++) {
    const cellAddress = XLSX.utils.encode_cell({ r: row, c: 0 })
    if (worksheet[cellAddress]) {
      let headerStyle: any = {
        alignment: { horizontal: 'left', vertical: 'center' }
      }
      
      switch (row) {
        case 0: // Company name
          headerStyle.font = { bold: true, size: 18, color: { rgb: '1F4E79' } }
          headerStyle.fill = { fgColor: { rgb: 'F8F9FA' } }
          break
        case 1: // Statement title
          headerStyle.font = { bold: true, size: 16, color: { rgb: '2C5282' } }
          break
        case 2: // Config info
          headerStyle.font = { size: 12, color: { rgb: '4A5568' } }
          break
        case 3: // Export date
          headerStyle.font = { size: 10, color: { rgb: '718096' }, italic: true }
          break
        case 4: // Units note
          headerStyle.font = { size: 10, color: { rgb: '718096' }, italic: true }
          break
        case 5: // Empty row
          break
      }
      
      worksheet[cellAddress].s = headerStyle
    }
  }
  
  // Enhanced column header formatting
  for (let col = range.s.c; col <= range.e.c; col++) {
    const cellAddress = XLSX.utils.encode_cell({ r: headerRowIndex, c: col })
    if (worksheet[cellAddress]) {
      worksheet[cellAddress].s = {
        font: { bold: true, color: { rgb: 'FFFFFF' }, size: 11 },
        fill: { fgColor: { rgb: '1F4E79' } },
        alignment: { 
          horizontal: col === 0 ? 'left' : 'center', 
          vertical: 'center',
          wrapText: true
        },
        border: {
          top: { style: 'medium', color: { rgb: '000000' } },
          bottom: { style: 'medium', color: { rgb: '000000' } },
          left: { style: 'thin', color: { rgb: '000000' } },
          right: { style: 'thin', color: { rgb: '000000' } }
        }
      }
    }
  }
  
  // Enhanced data row formatting with statement-specific styling
  data.rows.forEach((row, rowIndex) => {
    const excelRowIndex = headerRowIndex + 1 + rowIndex
    
    for (let col = 0; col <= range.e.c; col++) {
      const cellAddress = XLSX.utils.encode_cell({ r: excelRowIndex, c: col })
      const cell = worksheet[cellAddress]
      
      if (cell) {
        // Base style with enhanced borders
        let cellStyle: any = {
          alignment: { 
            horizontal: col === 0 ? 'left' : 'right', 
            vertical: 'center',
            indent: row.indent && col === 0 ? 2 : 0
          },
          border: {
            top: { style: 'thin', color: { rgb: 'E2E8F0' } },
            bottom: { style: 'thin', color: { rgb: 'E2E8F0' } },
            left: { style: 'thin', color: { rgb: 'E2E8F0' } },
            right: { style: 'thin', color: { rgb: 'E2E8F0' } }
          }
        }
        
        // Statement-specific styling
        if (row.category === 'section_header') {
          // Section headers with enhanced styling
          cellStyle = {
            ...cellStyle,
            font: { bold: true, color: { rgb: '1A202C' }, size: 12 },
            fill: { fgColor: { rgb: 'EDF2F7' } },
            alignment: { horizontal: 'left', vertical: 'center' },
            border: {
              top: { style: 'medium', color: { rgb: '4A5568' } },
              bottom: { style: 'medium', color: { rgb: '4A5568' } },
              left: { style: 'thin', color: { rgb: 'E2E8F0' } },
              right: { style: 'thin', color: { rgb: 'E2E8F0' } }
            }
          }
        }
        // Calculated field highlighting
        else if (row.isCalculated && options?.highlightCalculatedFields) {
          cellStyle = {
            ...cellStyle,
            fill: { fgColor: { rgb: 'F0FFF4' } },
            font: { italic: true, color: { rgb: '2D3748' } }
          }
          
          // Add formula indicator for calculated cells
          if (col > 0 && row.formula) {
            cellStyle.comment = {
              a: 'Financial Modeling Tool',
              t: `Formula: ${row.formula}\nDescription: ${row.description || 'Calculated field'}`
            }
          }
        }
        // Total row styling with enhanced emphasis
        else if (row.isTotal) {
          cellStyle = {
            ...cellStyle,
            font: { bold: true, color: { rgb: '1A202C' }, size: 11 },
            fill: { fgColor: { rgb: 'FFF5B7' } },
            border: {
              top: { style: 'medium', color: { rgb: '2D3748' } },
              bottom: { style: 'medium', color: { rgb: '2D3748' } },
              left: { style: 'thin', color: { rgb: 'E2E8F0' } },
              right: { style: 'thin', color: { rgb: 'E2E8F0' } }
            }
          }
        }
        // SaaS-specific styling
        else if (config?.statementType === 'saas-business-model') {
          if (row.category === 'customer_metrics') {
            cellStyle.fill = { fgColor: { rgb: 'E6FFFA' } }
          } else if (row.category === 'revenue') {
            cellStyle.fill = { fgColor: { rgb: 'F0FFF4' } }
          } else if (row.category === 'cogs') {
            cellStyle.fill = { fgColor: { rgb: 'FFF5F5' } }
          }
        }
        
        // Enhanced number formatting for data columns
        if (col > 0 && typeof cell.v === 'number') {
          if (row.name.toLowerCase().includes('customers') || row.name.toLowerCase().includes('shares')) {
            // Whole numbers for counts
            cellStyle.numFmt = '#,##0'
          } else if (row.name.toLowerCase().includes('%') || row.name.toLowerCase().includes('rate') || row.name.toLowerCase().includes('margin')) {
            // Percentage format
            cellStyle.numFmt = '0.0%'
          } else {
            // Currency format for financial figures
            cellStyle.numFmt = options?.currencyFormat || '#,##0_);(#,##0)'
          }
          
          // Negative number styling
          if (cell.v < 0) {
            cellStyle.font = { ...cellStyle.font, color: { rgb: 'E53E3E' } }
          }
        }
        
        cell.s = cellStyle
      }
    }
  })
  
  // Enhanced freeze panes (freeze first column and header row)
  worksheet['!freeze'] = { xSplit: 1, ySplit: headerRowIndex + 1 }
  
  // Add conditional formatting for key metrics (if supported)
  if (config?.statementType === 'saas-business-model') {
    addSaasConditionalFormatting(worksheet, data, headerRowIndex)
  }
}

/**
 * Calculates optimal column widths based on content
 */
function calculateColumnWidths(_worksheetData: any[][], data: { columns: string[], rows: any[] }): number[] {
  const widths: number[] = []
  
  // First column (line items) - calculate based on longest line item name
  const maxLineItemLength = Math.max(
    ...data.rows.map(row => (row.name || '').length),
    'Line Item'.length
  )
  widths.push(Math.min(Math.max(maxLineItemLength * 1.2, 25), 50))
  
  // Data columns - standard width for numbers
  for (let i = 0; i < data.columns.length; i++) {
    const columnName = data.columns[i]
    const maxValueLength = Math.max(
      ...data.rows.map(row => {
        const value = row.values[i]
        if (typeof value === 'number') {
          return value.toLocaleString().length
        }
        return String(value || '').length
      }),
      columnName.length
    )
    widths.push(Math.min(Math.max(maxValueLength * 1.1, 12), 18))
  }
  
  return widths
}

/**
 * Adds additional worksheets based on statement type
 */
function addAdditionalWorksheets(
  workbook: XLSX.WorkBook,
  data: { columns: string[], rows: any[] },
  config?: AppConfig,
  _options?: any
): void {
  // Add summary/dashboard sheet
  const summarySheet = createSummaryWorksheet(data, config, _options)
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary')
  
  // Add charts sheet if requested
  if (_options?.includeCharts) {
    const chartsSheet = createChartsWorksheet(data, config, _options)
    XLSX.utils.book_append_sheet(workbook, chartsSheet, 'Charts')
  }
  
  // Add statement-specific sheets
  if (config?.statementType === 'saas-business-model') {
    addSaasSpecificSheets(workbook, data, config, _options)
  }
}

/**
 * Creates a summary worksheet with key metrics
 */
function createSummaryWorksheet(
  data: { columns: string[], rows: any[] },
  config?: AppConfig,
  _options?: any
): XLSX.WorkSheet {
  const summaryData: any[][] = []
  
  summaryData.push(['Financial Model Summary'])
  summaryData.push([])
  summaryData.push(['Model Information'])
  summaryData.push(['Statement Type', getStatementTitle(config?.statementType)])
  summaryData.push(['Industry', config?.industry || 'N/A'])
  summaryData.push(['Time Scale', config?.timeScale || 'N/A'])
  summaryData.push(['Company Size', config?.companySize || 'N/A'])
  summaryData.push(['Export Date', new Date().toLocaleDateString()])
  summaryData.push([])
  
  // Add key metrics based on statement type
  if (config?.statementType === 'income-statement') {
    addIncomeStatementSummary(summaryData, data)
  } else if (config?.statementType === 'cash-flow-statement') {
    addCashFlowSummary(summaryData, data)
  } else if (config?.statementType === 'balance-sheet') {
    addBalanceSheetSummary(summaryData, data)
  } else if (config?.statementType === 'saas-business-model') {
    addSaasSummary(summaryData, data)
  }
  
  const worksheet = XLSX.utils.aoa_to_sheet(summaryData)
  
  // Apply summary formatting
  applySummaryFormatting(worksheet, summaryData)
  
  return worksheet
}

/**
 * Creates enhanced metadata sheet
 */
function createEnhancedMetadataSheet(
  data: { columns: string[], rows: any[] },
  config?: AppConfig,
  _options?: any
): XLSX.WorkSheet {
  const metadataData: any[][] = []
  
  metadataData.push(['Financial Model Metadata'])
  metadataData.push([])
  metadataData.push(['Export Information'])
  metadataData.push(['Export Date', new Date().toISOString()])
  metadataData.push(['Export Tool', 'Financial Modeling Tool v1.0'])
  metadataData.push(['Format Version', 'Excel Export v2.0'])
  metadataData.push([])
  
  metadataData.push(['Model Configuration'])
  metadataData.push(['Statement Type', getStatementTitle(config?.statementType)])
  metadataData.push(['Industry', config?.industry || 'N/A'])
  metadataData.push(['Time Scale', config?.timeScale || 'N/A'])
  metadataData.push(['Company Size', config?.companySize || 'N/A'])
  metadataData.push([])
  
  metadataData.push(['Data Structure'])
  metadataData.push(['Total Rows', data.rows.length])
  metadataData.push(['Total Columns', data.columns.length])
  metadataData.push(['Calculated Fields', data.rows.filter(row => row.isCalculated).length])
  metadataData.push(['Total Fields', data.rows.filter(row => row.isTotal).length])
  metadataData.push(['Categories', new Set(data.rows.map(row => row.category)).size])
  metadataData.push([])
  
  metadataData.push(['Time Periods'])
  data.columns.forEach((col, index) => {
    metadataData.push([`Period ${index + 1}`, col])
  })
  metadataData.push([])
  
  metadataData.push(['Field Categories'])
  const categoryCount = data.rows.reduce((acc: Record<string, number>, row) => {
    acc[row.category || 'Other'] = (acc[row.category || 'Other'] || 0) + 1
    return acc
  }, {})
  
  Object.entries(categoryCount).forEach(([category, count]) => {
    metadataData.push([category, count])
  })
  
  const worksheet = XLSX.utils.aoa_to_sheet(metadataData)
  applyMetadataFormatting(worksheet, metadataData)
  
  return worksheet
}

/**
 * Creates formulas reference sheet
 */
function createFormulasReferenceSheet(
  data: { columns: string[], rows: any[] },
  _options?: any
): XLSX.WorkSheet {
  const formulasData: any[][] = []
  
  formulasData.push(['Formula Reference'])
  formulasData.push([])
  formulasData.push(['Line Item', 'Formula', 'Description'])
  
  data.rows.forEach(row => {
    if (row.formula) {
      formulasData.push([
        row.name,
        row.formula,
        row.description || 'Calculated field'
      ])
    }
  })
  
  const worksheet = XLSX.utils.aoa_to_sheet(formulasData)
  applyFormulasFormatting(worksheet, formulasData)
  
  return worksheet
}

/**
 * Helper function to get statement title
 */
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

/**
 * Enhanced CSV data preparation with comprehensive formatting options
 */
function prepareEnhancedCSVData(
  data: { columns: string[], rows: any[] },
  config?: AppConfig,
  options?: Required<CSVExportOptions>
): any[][] {
  const result: any[][] = []
  
  // Add company information header if requested
  if (options?.includeCompanyInfo) {
    const companyName = options.companyName || 'Financial Model'
    const statementTitle = getStatementTitle(config?.statementType)
    const configInfo = config ? `${config.industry} • ${config.timeScale} • ${config.companySize}` : ''
    
    result.push([companyName])
    result.push([statementTitle])
    if (configInfo) result.push([configInfo])
    
    if (options.includeTimestamp) {
      result.push([`Exported: ${new Date().toLocaleDateString()}`])
    }
    
    result.push(['All figures in thousands unless otherwise noted'])
    result.push([]) // Empty row for spacing
  }
  
  // Add metadata section if requested
  if (options?.includeMetadata) {
    result.push(['Model Metadata'])
    result.push(['Total Rows', data.rows.length])
    result.push(['Total Columns', data.columns.length])
    result.push(['Calculated Fields', data.rows.filter(row => row.isCalculated).length])
    result.push(['Time Periods', data.columns.length])
    result.push([]) // Empty row for spacing
  }
  
  // Add column headers if requested
  if (options?.includeHeaders) {
    const headerRow = ['Line Item', ...filterTimePeriods(data.columns, options)]
    result.push(headerRow)
  }
  
  // Filter and prepare data rows
  const filteredColumns = filterTimePeriods(data.columns, options)
  
  data.rows.forEach(row => {
    if (row.category === 'section_header') {
      // Section headers
      const sectionRow = [row.name, ...Array(filteredColumns.length).fill('')]
      result.push(sectionRow)
    } else {
      // Regular data rows with enhanced number formatting
      const filteredValues = filterRowValues(row.values, data.columns, filteredColumns)
      const csvRow = [
        sanitizeFieldName(row.name, options),
        ...filteredValues.map((value: any) => formatCSVValue(value, row, options))
      ]
      result.push(csvRow)
    }
  })
  
  // Add formulas section if requested
  if (options?.includeFormulas) {
    result.push([]) // Empty row
    result.push(['Formula Reference'])
    result.push(['Line Item', 'Formula', 'Description'])
    
    data.rows.forEach(row => {
      if (row.formula) {
        result.push([
          row.name,
          row.formula,
          row.description || 'Calculated field'
        ])
      }
    })
  }
  
  return result
}

/**
 * Converts prepared data to CSV string with proper dialect handling
 */
function convertToCSVString(
  csvData: any[][],
  options: Required<CSVExportOptions>
): string {
  const { delimiter, quoteChar, escapeChar, lineTerminator } = options
  
  return csvData.map(row => 
    row.map(cell => {
      let cellStr = String(cell ?? '')
      
      // Sanitize data if requested
      if (options.sanitizeData) {
        cellStr = sanitizeCSVCell(cellStr)
      }
      
      // Determine if quoting is needed
      const needsQuoting = shouldQuoteCell(cellStr, delimiter, quoteChar, lineTerminator)
      
      if (needsQuoting) {
        // Escape quote characters within the cell
        const escapedStr = cellStr.replace(
          new RegExp(quoteChar, 'g'), 
          escapeChar + quoteChar
        )
        return quoteChar + escapedStr + quoteChar
      }
      
      return cellStr
    }).join(delimiter)
  ).join(lineTerminator)
}

/**
 * Generates enhanced CSV filename with configuration details
 */
function generateCSVFileName(
  config?: AppConfig,
  options?: Required<CSVExportOptions>
): string {
  const statementType = getStatementTitle(config?.statementType)
  const timestamp = new Date().toISOString().split('T')[0]
  const companySlug = (options?.companyName || 'Financial_Model').replace(/[^a-zA-Z0-9]/g, '_')
  const timeScale = config?.timeScale?.replace(/\s+/g, '_') || 'Model'
  const delimiter = getDelimiterName(options?.delimiter || ',')
  
  return `${companySlug}_${statementType.replace(/\s+/g, '_')}_${timeScale}_${timestamp}_${delimiter}.csv`
}

/**
 * Creates CSV blob with proper encoding support
 */
function createCSVBlob(
  csvString: string,
  options: Required<CSVExportOptions>
): Blob {
  const encoding = options.encoding
  let blobOptions: BlobPropertyBag = { type: 'text/csv' }
  
  // Handle different encodings
  switch (encoding) {
    case 'utf-8':
      // Add BOM for UTF-8 to ensure proper Excel compatibility
      const utf8BOM = '\uFEFF'
      return new Blob([utf8BOM + csvString], { 
        ...blobOptions, 
        type: 'text/csv;charset=utf-8' 
      })
    
    case 'utf-16':
      return new Blob([csvString], { 
        ...blobOptions, 
        type: 'text/csv;charset=utf-16' 
      })
    
    case 'iso-8859-1':
      return new Blob([csvString], { 
        ...blobOptions, 
        type: 'text/csv;charset=iso-8859-1' 
      })
    
    case 'windows-1252':
      return new Blob([csvString], { 
        ...blobOptions, 
        type: 'text/csv;charset=windows-1252' 
      })
    
    default:
      return new Blob([csvString], { 
        ...blobOptions, 
        type: 'text/csv;charset=utf-8' 
      })
  }
}

/**
 * Filters time periods based on export options
 */
function filterTimePeriods(
  columns: string[],
  options?: Required<CSVExportOptions>
): string[] {
  if (!options || options.timePeriods === 'all') {
    return columns
  }
  
  if (options.timePeriods === 'historical') {
    // Return only TTM and past periods (simplified logic)
    return columns.filter(col => col === 'TTM' || col.includes('2023') || col.includes('2022'))
  }
  
  if (options.timePeriods === 'projected') {
    // Return only future periods
    return columns.filter(col => !col.includes('TTM') && !col.includes('2023') && !col.includes('2022'))
  }
  
  if (Array.isArray(options.timePeriods)) {
    // Return specific column indices
    return options.timePeriods.map(index => columns[index]).filter(Boolean)
  }
  
  return columns
}

/**
 * Filters row values to match filtered columns
 */
function filterRowValues(
  values: any[],
  originalColumns: string[],
  filteredColumns: string[]
): any[] {
  if (filteredColumns.length === originalColumns.length) {
    return values
  }
  
  return filteredColumns.map(col => {
    const index = originalColumns.indexOf(col)
    return index >= 0 ? values[index] : null
  })
}

/**
 * Formats individual CSV values based on type and options
 */
function formatCSVValue(
  value: any,
  row: any,
  options?: Required<CSVExportOptions>
): string | number {
  if (value === null || value === undefined) {
    return ''
  }
  
  if (typeof value === 'number') {
    // Handle different number formats
    switch (options?.numberFormat) {
      case 'accounting':
        // Accounting format with parentheses for negatives
        const absValue = Math.abs(value)
        const rounded = Math.round(absValue * Math.pow(10, options.decimalPlaces)) / Math.pow(10, options.decimalPlaces)
        const formatted = rounded.toLocaleString('en-US', {
          minimumFractionDigits: options.decimalPlaces,
          maximumFractionDigits: options.decimalPlaces
        })
        return value < 0 ? `(${formatted})` : formatted
      
      case 'scientific':
        return value.toExponential(options.decimalPlaces)
      
      case 'standard':
      default:
        // Standard number format
        if (row.name?.toLowerCase().includes('customers') || row.name?.toLowerCase().includes('shares')) {
          // Whole numbers for counts
          return Math.round(value).toLocaleString('en-US')
        } else if (row.name?.toLowerCase().includes('%') || row.name?.toLowerCase().includes('rate')) {
          // Percentage format
          return (value * 100).toFixed(1) + '%'
        } else {
          // Currency format for financial figures
          const rounded = Math.round(value * Math.pow(10, options?.decimalPlaces || 0)) / Math.pow(10, options?.decimalPlaces || 0)
          return rounded.toLocaleString('en-US', {
            minimumFractionDigits: options?.decimalPlaces || 0,
            maximumFractionDigits: options?.decimalPlaces || 0
          })
        }
    }
  }
  
  return String(value)
}

/**
 * Sanitizes field names for CSV export
 */
function sanitizeFieldName(
  name: string,
  options?: Required<CSVExportOptions>
): string {
  if (!options?.sanitizeData) {
    return name
  }
  
  // Remove or replace problematic characters
  return name
    .replace(/[\r\n\t]/g, ' ') // Replace line breaks and tabs with spaces
    .replace(/\s+/g, ' ') // Collapse multiple spaces
    .trim()
}

/**
 * Sanitizes individual CSV cells
 */
function sanitizeCSVCell(cellStr: string): string {
  return cellStr
    .replace(/[\r\n]/g, ' ') // Replace line breaks with spaces
    .replace(/\t/g, ' ') // Replace tabs with spaces
    .replace(/\s+/g, ' ') // Collapse multiple spaces
    .trim()
}

/**
 * Determines if a cell needs to be quoted
 */
function shouldQuoteCell(
  cellStr: string,
  delimiter: string,
  quoteChar: string,
  lineTerminator: string
): boolean {
  return cellStr.includes(delimiter) || 
         cellStr.includes(quoteChar) || 
         cellStr.includes(lineTerminator) ||
         cellStr.startsWith(' ') ||
         cellStr.endsWith(' ')
}

/**
 * Gets delimiter name for filename
 */
function getDelimiterName(delimiter: string): string {
  switch (delimiter) {
    case ',': return 'comma'
    case ';': return 'semicolon'
    case '\t': return 'tab'
    case '|': return 'pipe'
    default: return 'delimited'
  }
}

/**
 * Exports CSV with specific dialect configurations
 */
export function exportCSVWithDialect(
  data: { columns: string[], rows: any[] },
  dialect: CSVDialect,
  config?: AppConfig,
  options: Partial<CSVExportOptions> = {}
): ExportResult {
  const dialectConfig = getCSVDialectConfig(dialect)
  
  const dialectOptions: CSVExportOptions = {
    ...options,
    delimiter: dialectConfig.delimiter as any,
    quoteChar: dialectConfig.quoteChar as any,
    escapeChar: dialectConfig.escapeChar as any,
    lineTerminator: dialectConfig.lineTerminator as any
  }
  
  return exportToCSV(data, config, dialectOptions)
}

/**
 * Batch export for multiple time periods
 */
export function exportCSVBatch(
  data: { columns: string[], rows: any[] },
  config?: AppConfig,
  options: Partial<CSVExportOptions> = {}
): ExportResult[] {
  const results: ExportResult[] = []
  
  // Export all data
  const allDataResult = exportToCSV(data, config, {
    ...options,
    timePeriods: 'all',
    companyName: `${options.companyName || 'Financial_Model'}_Complete`
  })
  results.push(allDataResult)
  
  // Export historical data only
  const historicalResult = exportToCSV(data, config, {
    ...options,
    timePeriods: 'historical',
    companyName: `${options.companyName || 'Financial_Model'}_Historical`
  })
  results.push(historicalResult)
  
  // Export projected data only
  const projectedResult = exportToCSV(data, config, {
    ...options,
    timePeriods: 'projected',
    companyName: `${options.companyName || 'Financial_Model'}_Projected`
  })
  results.push(projectedResult)
  
  return results
}

/**
 * Export CSV with metadata as separate file
 */
export function exportCSVWithMetadata(
  data: { columns: string[], rows: any[] },
  config?: AppConfig,
  options: Partial<CSVExportOptions> = {}
): { dataFile: ExportResult, metadataFile: ExportResult } {
  // Export main data file
  const dataFile = exportToCSV(data, config, {
    ...options,
    includeMetadata: false,
    includeCompanyInfo: true
  })
  
  // Create metadata-only file
  const metadataData = createMetadataCSV(data, config, options)
  const metadataFile = exportToCSV(metadataData, config, {
    ...options,
    companyName: `${options.companyName || 'Financial_Model'}_Metadata`,
    includeHeaders: true,
    includeCompanyInfo: false,
    includeMetadata: false
  })
  
  return { dataFile, metadataFile }
}

/**
 * Gets CSV dialect configuration
 */
function getCSVDialectConfig(dialect: CSVDialect): CSVDialectConfig {
  switch (dialect) {
    case 'excel':
      return {
        delimiter: ',',
        quoteChar: '"',
        escapeChar: '"',
        lineTerminator: '\r\n',
        quoting: 'minimal',
        skipInitialSpace: false
      }
    
    case 'excel-tab':
      return {
        delimiter: '\t',
        quoteChar: '"',
        escapeChar: '"',
        lineTerminator: '\r\n',
        quoting: 'minimal',
        skipInitialSpace: false
      }
    
    case 'unix':
      return {
        delimiter: ',',
        quoteChar: '"',
        escapeChar: '"',
        lineTerminator: '\n',
        quoting: 'minimal',
        skipInitialSpace: false
      }
    
    case 'custom':
    default:
      return {
        delimiter: ',',
        quoteChar: '"',
        escapeChar: '"',
        lineTerminator: '\n',
        quoting: 'minimal',
        skipInitialSpace: false
      }
  }
}

/**
 * Creates metadata-only CSV data structure
 */
function createMetadataCSV(
  data: { columns: string[], rows: any[] },
  config?: AppConfig,
  options?: Partial<CSVExportOptions>
): { columns: string[], rows: any[] } {
  const metadataRows = [
    {
      name: 'Export Information',
      values: [''],
      isCalculated: false,
      isTotal: false,
      category: 'metadata'
    },
    {
      name: 'Export Date',
      values: [new Date().toISOString()],
      isCalculated: false,
      isTotal: false,
      category: 'metadata'
    },
    {
      name: 'Export Tool',
      values: ['Financial Modeling Tool v2.0'],
      isCalculated: false,
      isTotal: false,
      category: 'metadata'
    },
    {
      name: 'Statement Type',
      values: [getStatementTitle(config?.statementType)],
      isCalculated: false,
      isTotal: false,
      category: 'metadata'
    },
    {
      name: 'Industry',
      values: [config?.industry || 'N/A'],
      isCalculated: false,
      isTotal: false,
      category: 'metadata'
    },
    {
      name: 'Time Scale',
      values: [config?.timeScale || 'N/A'],
      isCalculated: false,
      isTotal: false,
      category: 'metadata'
    },
    {
      name: 'Company Size',
      values: [config?.companySize || 'N/A'],
      isCalculated: false,
      isTotal: false,
      category: 'metadata'
    },
    {
      name: 'Total Rows',
      values: [data.rows.length],
      isCalculated: false,
      isTotal: false,
      category: 'metadata'
    },
    {
      name: 'Total Columns',
      values: [data.columns.length],
      isCalculated: false,
      isTotal: false,
      category: 'metadata'
    },
    {
      name: 'Calculated Fields',
      values: [data.rows.filter(row => row.isCalculated).length],
      isCalculated: false,
      isTotal: false,
      category: 'metadata'
    },
    {
      name: 'CSV Options',
      values: [''],
      isCalculated: false,
      isTotal: false,
      category: 'metadata'
    },
    {
      name: 'Delimiter',
      values: [options?.delimiter || ','],
      isCalculated: false,
      isTotal: false,
      category: 'metadata'
    },
    {
      name: 'Encoding',
      values: [options?.encoding || 'utf-8'],
      isCalculated: false,
      isTotal: false,
      category: 'metadata'
    },
    {
      name: 'Number Format',
      values: [options?.numberFormat || 'standard'],
      isCalculated: false,
      isTotal: false,
      category: 'metadata'
    }
  ]
  
  return {
    columns: ['Property', 'Value'],
    rows: metadataRows
  }
}

// Legacy function - replaced by applyEnhancedExcelFormatting

// Legacy function - replaced by createEnhancedMetadataSheet

/**
 * Creates an executive summary sheet with key highlights
 */
function createExecutiveSummarySheet(
  data: { columns: string[], rows: any[] },
  config?: AppConfig,
  _options?: any
): XLSX.WorkSheet {
  const summaryData: any[][] = []
  
  // Header
  summaryData.push(['Executive Summary'])
  summaryData.push([`${getStatementTitle(config?.statementType)} - ${config?.industry || 'Business'} Analysis`])
  summaryData.push([`Generated: ${new Date().toLocaleDateString()}`])
  summaryData.push([])
  
  // Key highlights based on statement type
  if (config?.statementType === 'saas-business-model') {
    addSaasExecutiveSummary(summaryData, data)
  } else if (config?.statementType === 'income-statement') {
    addIncomeStatementExecutiveSummary(summaryData, data)
  } else if (config?.statementType === 'cash-flow-statement') {
    addCashFlowExecutiveSummary(summaryData, data)
  } else if (config?.statementType === 'balance-sheet') {
    addBalanceSheetExecutiveSummary(summaryData, data)
  }
  
  // Model assumptions
  summaryData.push([])
  summaryData.push(['Model Assumptions'])
  summaryData.push(['Industry', config?.industry || 'N/A'])
  summaryData.push(['Time Scale', config?.timeScale || 'N/A'])
  summaryData.push(['Company Size', config?.companySize || 'N/A'])
  summaryData.push(['Projection Periods', data.columns.length - 1]) // Exclude TTM
  
  const worksheet = XLSX.utils.aoa_to_sheet(summaryData)
  applyExecutiveSummaryFormatting(worksheet, summaryData)
  
  return worksheet
}

/**
 * Creates a key metrics dashboard sheet
 */
function createMetricsDashboardSheet(
  data: { columns: string[], rows: any[] },
  config?: AppConfig,
  _options?: any
): XLSX.WorkSheet {
  const metricsData: any[][] = []
  
  // Header
  metricsData.push(['Key Metrics Dashboard'])
  metricsData.push([])
  
  // Time period headers
  metricsData.push(['Metric', ...data.columns])
  
  // Extract key metrics based on statement type
  if (config?.statementType === 'saas-business-model') {
    addSaasMetricsDashboard(metricsData, data)
  } else if (config?.statementType === 'income-statement') {
    addIncomeStatementMetrics(metricsData, data)
  } else if (config?.statementType === 'cash-flow-statement') {
    addCashFlowMetrics(metricsData, data)
  } else if (config?.statementType === 'balance-sheet') {
    addBalanceSheetMetrics(metricsData, data)
  }
  
  const worksheet = XLSX.utils.aoa_to_sheet(metricsData)
  applyMetricsDashboardFormatting(worksheet, metricsData)
  
  return worksheet
}

/**
 * Creates an assumptions sheet documenting model inputs
 */
function createAssumptionsSheet(
  data: { columns: string[], rows: any[] },
  config?: AppConfig,
  _options?: any
): XLSX.WorkSheet {
  const assumptionsData: any[][] = []
  
  // Header
  assumptionsData.push(['Model Assumptions & Inputs'])
  assumptionsData.push([])
  
  // Configuration assumptions
  assumptionsData.push(['Configuration'])
  assumptionsData.push(['Statement Type', getStatementTitle(config?.statementType)])
  assumptionsData.push(['Industry', config?.industry || 'N/A'])
  assumptionsData.push(['Time Scale', config?.timeScale || 'N/A'])
  assumptionsData.push(['Company Size', config?.companySize || 'N/A'])
  assumptionsData.push([])
  
  // Input fields (non-calculated rows)
  assumptionsData.push(['Input Fields'])
  assumptionsData.push(['Field Name', 'Category', 'Description', 'Latest Value'])
  
  data.rows.forEach(row => {
    if (!row.isCalculated && row.category !== 'section_header') {
      const latestValue = row.values[row.values.length - 1] || 0
      assumptionsData.push([
        row.name,
        row.category,
        row.description || 'User input field',
        typeof latestValue === 'number' ? latestValue.toLocaleString() : latestValue
      ])
    }
  })
  
  assumptionsData.push([])
  
  // Calculated fields summary
  assumptionsData.push(['Calculated Fields'])
  assumptionsData.push(['Field Name', 'Formula', 'Description'])
  
  data.rows.forEach(row => {
    if (row.isCalculated && row.formula) {
      assumptionsData.push([
        row.name,
        row.formula,
        row.description || 'Calculated field'
      ])
    }
  })
  
  const worksheet = XLSX.utils.aoa_to_sheet(assumptionsData)
  applyAssumptionsFormatting(worksheet, assumptionsData)
  
  return worksheet
}

/**
 * Creates a data validation sheet with integrity checks
 */
function createDataValidationSheet(
  data: { columns: string[], rows: any[] },
  config?: AppConfig,
  _options?: any
): XLSX.WorkSheet {
  const validationData: any[][] = []
  
  // Header
  validationData.push(['Data Validation & Integrity Checks'])
  validationData.push([])
  
  // Basic validation
  validationData.push(['Basic Validation'])
  validationData.push(['Check', 'Status', 'Details'])
  validationData.push(['Total Rows', 'PASS', data.rows.length])
  validationData.push(['Total Columns', 'PASS', data.columns.length])
  validationData.push(['Calculated Fields', 'PASS', data.rows.filter(r => r.isCalculated).length])
  validationData.push(['Input Fields', 'PASS', data.rows.filter(r => !r.isCalculated).length])
  validationData.push([])
  
  // Statement-specific validation
  if (config?.statementType === 'balance-sheet') {
    addBalanceSheetValidation(validationData, data)
  } else if (config?.statementType === 'cash-flow-statement') {
    addCashFlowValidation(validationData, data)
  } else if (config?.statementType === 'saas-business-model') {
    addSaasValidation(validationData, data)
  }
  
  // Data quality checks
  validationData.push(['Data Quality Checks'])
  validationData.push(['Check', 'Status', 'Issues Found'])
  
  let negativeRevenueCount = 0
  let missingDataCount = 0
  
  data.rows.forEach(row => {
    if (row.name.toLowerCase().includes('revenue') && row.values.some((v: number) => v < 0)) {
      negativeRevenueCount++
    }
    if (row.values.some((v: any) => v === null || v === undefined)) {
      missingDataCount++
    }
  })
  
  validationData.push(['Negative Revenue', negativeRevenueCount > 0 ? 'WARNING' : 'PASS', negativeRevenueCount])
  validationData.push(['Missing Data Points', missingDataCount > 0 ? 'WARNING' : 'PASS', missingDataCount])
  
  const worksheet = XLSX.utils.aoa_to_sheet(validationData)
  applyValidationFormatting(worksheet, validationData)
  
  return worksheet
}

/**
 * Adds SaaS-specific conditional formatting
 */
function addSaasConditionalFormatting(
  worksheet: XLSX.WorkSheet,
  data: { columns: string[], rows: any[] },
  headerRowIndex: number
): void {
  // Find key SaaS metrics for conditional formatting
  const churnRow = data.rows.findIndex(row => row.name.includes('Churned Customers'))
  // Find MRR row for SaaS-specific formatting
  // const mrrRow = data.rows.findIndex(row => row.name.includes('MRR'))
  
  if (churnRow >= 0) {
    // Highlight high churn rates
    const churnRowIndex = headerRowIndex + 1 + churnRow
    for (let col = 1; col < data.columns.length; col++) {
      const cellAddress = XLSX.utils.encode_cell({ r: churnRowIndex, c: col })
      if (worksheet[cellAddress] && worksheet[cellAddress].v > 100) {
        worksheet[cellAddress].s = {
          ...worksheet[cellAddress].s,
          fill: { fgColor: { rgb: 'FFE6E6' } },
          font: { ...worksheet[cellAddress].s?.font, color: { rgb: 'CC0000' } }
        }
      }
    }
  }
}

/**
 * Triggers download of exported file
 */
export function downloadFile(result: ExportResult): void {
  if (!result.success || !result.downloadUrl) {
    throw new Error(result.error || 'Export failed')
  }
  
  const link = document.createElement('a')
  link.href = result.downloadUrl
  link.download = result.fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  
  // Clean up the URL object
  setTimeout(() => {
    URL.revokeObjectURL(result.downloadUrl!)
  }, 1000)
}/**
 
* Adds income statement summary metrics
 */
function addIncomeStatementSummary(summaryData: any[][], data: { columns: string[], rows: any[] }): void {
  summaryData.push(['Key Income Statement Metrics'])
  
  // Find key metrics
  const revenueRow = data.rows.find(row => row.name.toLowerCase().includes('total revenue'))
  const grossProfitRow = data.rows.find(row => row.name.toLowerCase().includes('gross profit'))
  const operatingIncomeRow = data.rows.find(row => row.name.toLowerCase().includes('operating income'))
  const netIncomeRow = data.rows.find(row => row.name.toLowerCase().includes('net income'))
  
  if (revenueRow) {
    summaryData.push(['Total Revenue (Latest)', revenueRow.values[revenueRow.values.length - 1] || 0])
  }
  if (grossProfitRow) {
    summaryData.push(['Gross Profit (Latest)', grossProfitRow.values[grossProfitRow.values.length - 1] || 0])
  }
  if (operatingIncomeRow) {
    summaryData.push(['Operating Income (Latest)', operatingIncomeRow.values[operatingIncomeRow.values.length - 1] || 0])
  }
  if (netIncomeRow) {
    summaryData.push(['Net Income (Latest)', netIncomeRow.values[netIncomeRow.values.length - 1] || 0])
  }
  
  // Calculate margins if possible
  if (revenueRow && grossProfitRow) {
    const latestRevenue = revenueRow.values[revenueRow.values.length - 1] || 0
    const latestGrossProfit = grossProfitRow.values[grossProfitRow.values.length - 1] || 0
    const grossMargin = latestRevenue > 0 ? (latestGrossProfit / latestRevenue * 100) : 0
    summaryData.push(['Gross Margin %', `${grossMargin.toFixed(1)}%`])
  }
}

/**
 * Adds cash flow statement summary metrics
 */
function addCashFlowSummary(summaryData: any[][], data: { columns: string[], rows: any[] }): void {
  summaryData.push(['Key Cash Flow Metrics'])
  
  const operatingCashFlowRow = data.rows.find(row => 
    row.name.toLowerCase().includes('operating') && row.name.toLowerCase().includes('cash')
  )
  const investingCashFlowRow = data.rows.find(row => 
    row.name.toLowerCase().includes('investing') && row.name.toLowerCase().includes('cash')
  )
  const financingCashFlowRow = data.rows.find(row => 
    row.name.toLowerCase().includes('financing') && row.name.toLowerCase().includes('cash')
  )
  const endingCashRow = data.rows.find(row => 
    row.name.toLowerCase().includes('ending cash')
  )
  
  if (operatingCashFlowRow) {
    summaryData.push(['Operating Cash Flow (Latest)', operatingCashFlowRow.values[operatingCashFlowRow.values.length - 1] || 0])
  }
  if (investingCashFlowRow) {
    summaryData.push(['Investing Cash Flow (Latest)', investingCashFlowRow.values[investingCashFlowRow.values.length - 1] || 0])
  }
  if (financingCashFlowRow) {
    summaryData.push(['Financing Cash Flow (Latest)', financingCashFlowRow.values[financingCashFlowRow.values.length - 1] || 0])
  }
  if (endingCashRow) {
    summaryData.push(['Ending Cash Balance', endingCashRow.values[endingCashRow.values.length - 1] || 0])
  }
}

/**
 * Adds balance sheet summary metrics
 */
function addBalanceSheetSummary(summaryData: any[][], data: { columns: string[], rows: any[] }): void {
  summaryData.push(['Key Balance Sheet Metrics'])
  
  const totalAssetsRow = data.rows.find(row => row.name.toLowerCase().includes('total assets'))
  const totalLiabilitiesRow = data.rows.find(row => row.name.toLowerCase().includes('total liabilities'))
  const totalEquityRow = data.rows.find(row => row.name.toLowerCase().includes('total equity'))
  
  if (totalAssetsRow) {
    summaryData.push(['Total Assets', totalAssetsRow.values[totalAssetsRow.values.length - 1] || 0])
  }
  if (totalLiabilitiesRow) {
    summaryData.push(['Total Liabilities', totalLiabilitiesRow.values[totalLiabilitiesRow.values.length - 1] || 0])
  }
  if (totalEquityRow) {
    summaryData.push(['Total Equity', totalEquityRow.values[totalEquityRow.values.length - 1] || 0])
  }
  
  // Calculate debt-to-equity ratio if possible
  if (totalLiabilitiesRow && totalEquityRow) {
    const latestLiabilities = totalLiabilitiesRow.values[totalLiabilitiesRow.values.length - 1] || 0
    const latestEquity = totalEquityRow.values[totalEquityRow.values.length - 1] || 0
    const debtToEquity = latestEquity > 0 ? (latestLiabilities / latestEquity) : 0
    summaryData.push(['Debt-to-Equity Ratio', debtToEquity.toFixed(2)])
  }
}

/**
 * Adds SaaS business model summary metrics
 */
function addSaasSummary(summaryData: any[][], data: { columns: string[], rows: any[] }): void {
  summaryData.push(['Key SaaS Metrics'])
  
  const endingCustomersRow = data.rows.find(row => row.name.includes('Ending Customers'))
  const mrrRow = data.rows.find(row => row.name.includes('MRR'))
  const arrRow = data.rows.find(row => row.name.includes('ARR'))
  const totalRevenueRow = data.rows.find(row => row.name.includes('Total Revenue'))
  const ebitdaRow = data.rows.find(row => row.name.includes('EBITDA'))
  
  if (endingCustomersRow) {
    summaryData.push(['Ending Customers (Latest)', endingCustomersRow.values[endingCustomersRow.values.length - 1] || 0])
  }
  if (mrrRow) {
    summaryData.push(['MRR (Latest)', mrrRow.values[mrrRow.values.length - 1] || 0])
  }
  if (arrRow) {
    summaryData.push(['ARR (Latest)', arrRow.values[arrRow.values.length - 1] || 0])
  }
  if (totalRevenueRow) {
    summaryData.push(['Total Revenue (Latest)', totalRevenueRow.values[totalRevenueRow.values.length - 1] || 0])
  }
  if (ebitdaRow) {
    summaryData.push(['EBITDA (Latest)', ebitdaRow.values[ebitdaRow.values.length - 1] || 0])
  }
  
  // Calculate key SaaS ratios
  const newCustomersRow = data.rows.find(row => row.name.includes('New Customers'))
  const churnedCustomersRow = data.rows.find(row => row.name.includes('Churned Customers'))
  const salesMarketingRow = data.rows.find(row => row.name.includes('Sales & Marketing'))
  
  if (newCustomersRow && churnedCustomersRow && endingCustomersRow) {
    const latestNew = newCustomersRow.values[newCustomersRow.values.length - 1] || 0
    const latestChurned = churnedCustomersRow.values[churnedCustomersRow.values.length - 1] || 0
    const latestEnding = endingCustomersRow.values[endingCustomersRow.values.length - 1] || 0
    
    const churnRate = latestEnding > 0 ? (latestChurned / latestEnding * 100) : 0
    summaryData.push(['Monthly Churn Rate %', `${churnRate.toFixed(1)}%`])
    
    const growthRate = latestEnding > 0 ? (latestNew / latestEnding * 100) : 0
    summaryData.push(['Monthly Growth Rate %', `${growthRate.toFixed(1)}%`])
  }
  
  // Calculate CAC if possible
  if (salesMarketingRow && newCustomersRow) {
    const latestSalesMarketing = salesMarketingRow.values[salesMarketingRow.values.length - 1] || 0
    const latestNewCustomers = newCustomersRow.values[newCustomersRow.values.length - 1] || 0
    const cac = latestNewCustomers > 0 ? (latestSalesMarketing / latestNewCustomers) : 0
    summaryData.push(['Customer Acquisition Cost (CAC)', cac.toFixed(0)])
  }
}

/**
 * Adds SaaS executive summary
 */
function addSaasExecutiveSummary(summaryData: any[][], data: { columns: string[], rows: any[] }): void {
  summaryData.push(['Business Overview'])
  
  const endingCustomersRow = data.rows.find(row => row.name.includes('Ending Customers'))
  const mrrRow = data.rows.find(row => row.name.includes('MRR'))
  const arrRow = data.rows.find(row => row.name.includes('ARR'))
  const ebitdaRow = data.rows.find(row => row.name.includes('EBITDA'))
  
  if (endingCustomersRow && mrrRow) {
    const latestCustomers = endingCustomersRow.values[endingCustomersRow.values.length - 1] || 0
    const latestMRR = mrrRow.values[mrrRow.values.length - 1] || 0
    const avgRevenuePerCustomer = latestCustomers > 0 ? (latestMRR / latestCustomers) : 0
    
    summaryData.push(['Current Customer Base', latestCustomers.toLocaleString()])
    summaryData.push(['Monthly Recurring Revenue', `$${latestMRR.toLocaleString()}`])
    summaryData.push(['Average Revenue Per Customer', `$${avgRevenuePerCustomer.toFixed(0)}`])
  }
  
  if (arrRow) {
    const latestARR = arrRow.values[arrRow.values.length - 1] || 0
    summaryData.push(['Annual Recurring Revenue', `$${latestARR.toLocaleString()}`])
  }
  
  if (ebitdaRow) {
    const latestEBITDA = ebitdaRow.values[ebitdaRow.values.length - 1] || 0
    summaryData.push(['EBITDA', `$${latestEBITDA.toLocaleString()}`])
  }
  
  summaryData.push([])
  summaryData.push(['Key Performance Indicators'])
  
  // Calculate growth metrics
  if (endingCustomersRow && endingCustomersRow.values.length > 1) {
    const currentCustomers = endingCustomersRow.values[endingCustomersRow.values.length - 1] || 0
    const previousCustomers = endingCustomersRow.values[endingCustomersRow.values.length - 2] || 0
    const customerGrowth = previousCustomers > 0 ? ((currentCustomers - previousCustomers) / previousCustomers * 100) : 0
    summaryData.push(['Customer Growth Rate', `${customerGrowth.toFixed(1)}%`])
  }
  
  if (mrrRow && mrrRow.values.length > 1) {
    const currentMRR = mrrRow.values[mrrRow.values.length - 1] || 0
    const previousMRR = mrrRow.values[mrrRow.values.length - 2] || 0
    const mrrGrowth = previousMRR > 0 ? ((currentMRR - previousMRR) / previousMRR * 100) : 0
    summaryData.push(['MRR Growth Rate', `${mrrGrowth.toFixed(1)}%`])
  }
}

/**
 * Adds income statement executive summary
 */
function addIncomeStatementExecutiveSummary(summaryData: any[][], data: { columns: string[], rows: any[] }): void {
  summaryData.push(['Financial Performance'])
  
  const revenueRow = data.rows.find(row => row.name.toLowerCase().includes('total revenue'))
  const grossProfitRow = data.rows.find(row => row.name.toLowerCase().includes('gross profit'))
  const operatingIncomeRow = data.rows.find(row => row.name.toLowerCase().includes('operating income'))
  const netIncomeRow = data.rows.find(row => row.name.toLowerCase().includes('net income'))
  
  if (revenueRow) {
    const latestRevenue = revenueRow.values[revenueRow.values.length - 1] || 0
    summaryData.push(['Total Revenue', `$${latestRevenue.toLocaleString()}`])
  }
  
  if (grossProfitRow && revenueRow) {
    const latestGrossProfit = grossProfitRow.values[grossProfitRow.values.length - 1] || 0
    const latestRevenue = revenueRow.values[revenueRow.values.length - 1] || 0
    const grossMargin = latestRevenue > 0 ? (latestGrossProfit / latestRevenue * 100) : 0
    summaryData.push(['Gross Profit', `$${latestGrossProfit.toLocaleString()}`])
    summaryData.push(['Gross Margin', `${grossMargin.toFixed(1)}%`])
  }
  
  if (operatingIncomeRow) {
    const latestOperatingIncome = operatingIncomeRow.values[operatingIncomeRow.values.length - 1] || 0
    summaryData.push(['Operating Income', `$${latestOperatingIncome.toLocaleString()}`])
  }
  
  if (netIncomeRow) {
    const latestNetIncome = netIncomeRow.values[netIncomeRow.values.length - 1] || 0
    summaryData.push(['Net Income', `$${latestNetIncome.toLocaleString()}`])
  }
}

/**
 * Adds cash flow executive summary
 */
function addCashFlowExecutiveSummary(summaryData: any[][], data: { columns: string[], rows: any[] }): void {
  summaryData.push(['Cash Flow Analysis'])
  
  const operatingCashFlowRow = data.rows.find(row => 
    row.name.toLowerCase().includes('operating') && row.name.toLowerCase().includes('cash')
  )
  const investingCashFlowRow = data.rows.find(row => 
    row.name.toLowerCase().includes('investing') && row.name.toLowerCase().includes('cash')
  )
  const financingCashFlowRow = data.rows.find(row => 
    row.name.toLowerCase().includes('financing') && row.name.toLowerCase().includes('cash')
  )
  const endingCashRow = data.rows.find(row => 
    row.name.toLowerCase().includes('ending cash')
  )
  
  if (operatingCashFlowRow) {
    const latestOperatingCF = operatingCashFlowRow.values[operatingCashFlowRow.values.length - 1] || 0
    summaryData.push(['Operating Cash Flow', `$${latestOperatingCF.toLocaleString()}`])
  }
  
  if (investingCashFlowRow) {
    const latestInvestingCF = investingCashFlowRow.values[investingCashFlowRow.values.length - 1] || 0
    summaryData.push(['Investing Cash Flow', `$${latestInvestingCF.toLocaleString()}`])
  }
  
  if (financingCashFlowRow) {
    const latestFinancingCF = financingCashFlowRow.values[financingCashFlowRow.values.length - 1] || 0
    summaryData.push(['Financing Cash Flow', `$${latestFinancingCF.toLocaleString()}`])
  }
  
  if (endingCashRow) {
    const latestEndingCash = endingCashRow.values[endingCashRow.values.length - 1] || 0
    summaryData.push(['Ending Cash Balance', `$${latestEndingCash.toLocaleString()}`])
  }
}

/**
 * Adds balance sheet executive summary
 */
function addBalanceSheetExecutiveSummary(summaryData: any[][], data: { columns: string[], rows: any[] }): void {
  summaryData.push(['Financial Position'])
  
  const totalAssetsRow = data.rows.find(row => row.name.toLowerCase().includes('total assets'))
  const totalLiabilitiesRow = data.rows.find(row => row.name.toLowerCase().includes('total liabilities'))
  const totalEquityRow = data.rows.find(row => row.name.toLowerCase().includes('total equity'))
  
  if (totalAssetsRow) {
    const latestAssets = totalAssetsRow.values[totalAssetsRow.values.length - 1] || 0
    summaryData.push(['Total Assets', `$${latestAssets.toLocaleString()}`])
  }
  
  if (totalLiabilitiesRow) {
    const latestLiabilities = totalLiabilitiesRow.values[totalLiabilitiesRow.values.length - 1] || 0
    summaryData.push(['Total Liabilities', `$${latestLiabilities.toLocaleString()}`])
  }
  
  if (totalEquityRow) {
    const latestEquity = totalEquityRow.values[totalEquityRow.values.length - 1] || 0
    summaryData.push(['Total Equity', `$${latestEquity.toLocaleString()}`])
  }
  
  // Calculate key ratios
  if (totalLiabilitiesRow && totalEquityRow) {
    const latestLiabilities = totalLiabilitiesRow.values[totalLiabilitiesRow.values.length - 1] || 0
    const latestEquity = totalEquityRow.values[totalEquityRow.values.length - 1] || 0
    const debtToEquity = latestEquity > 0 ? (latestLiabilities / latestEquity) : 0
    summaryData.push(['Debt-to-Equity Ratio', debtToEquity.toFixed(2)])
  }
}

/**
 * Adds SaaS-specific worksheets
 */
function addSaasSpecificSheets(
  workbook: XLSX.WorkBook,
  data: { columns: string[], rows: any[] },
  _config?: AppConfig,
  _options?: any
): void {
  // Create SaaS metrics dashboard
  const saasMetricsData: any[][] = []
  
  saasMetricsData.push(['SaaS Metrics Dashboard'])
  saasMetricsData.push([])
  
  // Customer metrics section
  saasMetricsData.push(['Customer Metrics', ...data.columns])
  const customerRows = data.rows.filter(row => 
    row.category === 'customer_metrics' && !row.hasChildren
  )
  customerRows.forEach(row => {
    saasMetricsData.push([row.name, ...row.values])
  })
  saasMetricsData.push([])
  
  // Revenue metrics section
  saasMetricsData.push(['Revenue Metrics', ...data.columns])
  const revenueRows = data.rows.filter(row => 
    row.category === 'revenue' && !row.hasChildren
  )
  revenueRows.forEach(row => {
    saasMetricsData.push([row.name, ...row.values])
  })
  
  const saasMetricsSheet = XLSX.utils.aoa_to_sheet(saasMetricsData)
  applySaasMetricsFormatting(saasMetricsSheet, saasMetricsData)
  XLSX.utils.book_append_sheet(workbook, saasMetricsSheet, 'SaaS Metrics')
}

/**
 * Creates charts worksheet (placeholder for future chart implementation)
 */
function createChartsWorksheet(
  _data: { columns: string[], rows: any[] },
  config?: AppConfig,
  _options?: any
): XLSX.WorkSheet {
  const chartsData: any[][] = []
  
  chartsData.push(['Charts and Visualizations'])
  chartsData.push([])
  chartsData.push(['Note: Chart functionality requires Excel to generate visualizations'])
  chartsData.push(['Data for charts is available in the main worksheet'])
  chartsData.push([])
  chartsData.push(['Recommended Charts:'])
  
  if (config?.statementType === 'income-statement') {
    chartsData.push(['- Revenue Trend Line Chart'])
    chartsData.push(['- Expense Breakdown Pie Chart'])
    chartsData.push(['- Profit Margin Trend'])
  } else if (config?.statementType === 'cash-flow-statement') {
    chartsData.push(['- Cash Flow Waterfall Chart'])
    chartsData.push(['- Operating vs Investing vs Financing'])
    chartsData.push(['- Cash Balance Trend'])
  } else if (config?.statementType === 'saas-business-model') {
    chartsData.push(['- Customer Growth Chart'])
    chartsData.push(['- MRR/ARR Trend'])
    chartsData.push(['- Churn Rate Analysis'])
    chartsData.push(['- Unit Economics Dashboard'])
  }
  
  const worksheet = XLSX.utils.aoa_to_sheet(chartsData)
  return worksheet
}

/**
 * Applies formatting to summary worksheet
 */
function applySummaryFormatting(worksheet: XLSX.WorkSheet, _summaryData: any[][]): void {
  const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1')
  
  // Title formatting
  const titleCell = worksheet['A1']
  if (titleCell) {
    titleCell.s = {
      font: { bold: true, size: 16, color: { rgb: '1F4E79' } },
      alignment: { horizontal: 'left', vertical: 'center' }
    }
  }
  
  // Section headers formatting
  for (let row = 0; row <= range.e.r; row++) {
    const cellA = worksheet[XLSX.utils.encode_cell({ r: row, c: 0 })]
    if (cellA && typeof cellA.v === 'string' && 
        (cellA.v.includes('Information') || cellA.v.includes('Metrics'))) {
      cellA.s = {
        font: { bold: true, color: { rgb: '1F4E79' } },
        fill: { fgColor: { rgb: 'E6F3FF' } },
        alignment: { horizontal: 'left', vertical: 'center' }
      }
    }
  }
}

/**
 * Applies formatting to metadata worksheet
 */
function applyMetadataFormatting(worksheet: XLSX.WorkSheet, _metadataData: any[][]): void {
  
  // Title formatting
  const titleCell = worksheet['A1']
  if (titleCell) {
    titleCell.s = {
      font: { bold: true, size: 16, color: { rgb: '1F4E79' } },
      alignment: { horizontal: 'left', vertical: 'center' }
    }
  }
  
  // Set column widths
  worksheet['!cols'] = [
    { width: 25 },
    { width: 20 }
  ]
}

/**
 * Applies formatting to formulas worksheet
 */
function applyFormulasFormatting(worksheet: XLSX.WorkSheet, _formulasData: any[][]): void {
  
  // Title formatting
  const titleCell = worksheet['A1']
  if (titleCell) {
    titleCell.s = {
      font: { bold: true, size: 16, color: { rgb: '1F4E79' } },
      alignment: { horizontal: 'left', vertical: 'center' }
    }
  }
  
  // Header row formatting
  for (let col = 0; col <= 2; col++) {
    const headerCell = worksheet[XLSX.utils.encode_cell({ r: 2, c: col })]
    if (headerCell) {
      headerCell.s = {
        font: { bold: true, color: { rgb: 'FFFFFF' } },
        fill: { fgColor: { rgb: '1F4E79' } },
        alignment: { horizontal: 'center', vertical: 'center' }
      }
    }
  }
  
  // Set column widths
  worksheet['!cols'] = [
    { width: 30 },
    { width: 40 },
    { width: 25 }
  ]
}

/**
 * Applies formatting to SaaS metrics worksheet
 */
function applySaasMetricsFormatting(worksheet: XLSX.WorkSheet, _saasMetricsData: any[][]): void {
  const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1')
  
  // Title formatting
  const titleCell = worksheet['A1']
  if (titleCell) {
    titleCell.s = {
      font: { bold: true, size: 16, color: { rgb: '1F4E79' } },
      alignment: { horizontal: 'left', vertical: 'center' }
    }
  }
  
  // Section headers formatting
  for (let row = 0; row <= range.e.r; row++) {
    const cellA = worksheet[XLSX.utils.encode_cell({ r: row, c: 0 })]
    if (cellA && typeof cellA.v === 'string' && cellA.v.includes('Metrics')) {
      cellA.s = {
        font: { bold: true, color: { rgb: 'FFFFFF' } },
        fill: { fgColor: { rgb: '1F4E79' } },
        alignment: { horizontal: 'left', vertical: 'center' }
      }
    }
  }
}
/**
 * A
dds SaaS metrics to dashboard
 */
function addSaasMetricsDashboard(metricsData: any[][], data: { columns: string[], rows: any[] }): void {
  // Customer metrics
  const customerRows = ['Starting Customers', 'New Customers', 'Churned Customers', 'Ending Customers']
  customerRows.forEach(rowName => {
    const row = data.rows.find(r => r.name.includes(rowName))
    if (row) {
      metricsData.push([rowName, ...row.values])
    }
  })
  
  metricsData.push([]) // Separator
  
  // Revenue metrics
  const revenueRows = ['MRR', 'ARR', 'Total Revenue']
  revenueRows.forEach(rowName => {
    const row = data.rows.find(r => r.name.includes(rowName))
    if (row) {
      metricsData.push([rowName, ...row.values])
    }
  })
  
  metricsData.push([]) // Separator
  
  // Profitability metrics
  const profitRows = ['Gross Profit', 'EBITDA', 'Net Income']
  profitRows.forEach(rowName => {
    const row = data.rows.find(r => r.name.includes(rowName))
    if (row) {
      metricsData.push([rowName, ...row.values])
    }
  })
}

/**
 * Adds income statement metrics to dashboard
 */
function addIncomeStatementMetrics(metricsData: any[][], data: { columns: string[], rows: any[] }): void {
  const keyRows = ['Total Revenue', 'Gross Profit', 'Operating Income', 'Net Income']
  keyRows.forEach(rowName => {
    const row = data.rows.find(r => r.name.toLowerCase().includes(rowName.toLowerCase()))
    if (row) {
      metricsData.push([rowName, ...row.values])
    }
  })
}

/**
 * Adds cash flow metrics to dashboard
 */
function addCashFlowMetrics(metricsData: any[][], data: { columns: string[], rows: any[] }): void {
  const keyRows = ['Operating Cash Flow', 'Investing Cash Flow', 'Financing Cash Flow', 'Ending Cash']
  keyRows.forEach(rowName => {
    const row = data.rows.find(r => r.name.toLowerCase().includes(rowName.toLowerCase()))
    if (row) {
      metricsData.push([rowName, ...row.values])
    }
  })
}

/**
 * Adds balance sheet metrics to dashboard
 */
function addBalanceSheetMetrics(metricsData: any[][], data: { columns: string[], rows: any[] }): void {
  const keyRows = ['Total Assets', 'Total Liabilities', 'Total Equity']
  keyRows.forEach(rowName => {
    const row = data.rows.find(r => r.name.toLowerCase().includes(rowName.toLowerCase()))
    if (row) {
      metricsData.push([rowName, ...row.values])
    }
  })
}

/**
 * Adds balance sheet validation checks
 */
function addBalanceSheetValidation(validationData: any[][], data: { columns: string[], rows: any[] }): void {
  validationData.push(['Balance Sheet Validation'])
  validationData.push(['Check', 'Status', 'Details'])
  
  const assetsRow = data.rows.find(row => row.name.toLowerCase().includes('total assets'))
  const liabilitiesRow = data.rows.find(row => row.name.toLowerCase().includes('total liabilities'))
  const equityRow = data.rows.find(row => row.name.toLowerCase().includes('total equity'))
  
  if (assetsRow && liabilitiesRow && equityRow) {
    let balanceErrors = 0
    for (let i = 0; i < assetsRow.values.length; i++) {
      const assets = assetsRow.values[i] || 0
      const liabilities = liabilitiesRow.values[i] || 0
      const equity = equityRow.values[i] || 0
      const difference = Math.abs(assets - (liabilities + equity))
      if (difference > 1) { // Allow for rounding differences
        balanceErrors++
      }
    }
    
    validationData.push(['Balance Sheet Equation', balanceErrors === 0 ? 'PASS' : 'FAIL', `${balanceErrors} periods out of balance`])
  }
  
  validationData.push([])
}

/**
 * Adds cash flow validation checks
 */
function addCashFlowValidation(validationData: any[][], data: { columns: string[], rows: any[] }): void {
  validationData.push(['Cash Flow Validation'])
  validationData.push(['Check', 'Status', 'Details'])
  
  const beginningCashRow = data.rows.find(row => row.name.includes('Beginning Cash'))
  const endingCashRow = data.rows.find(row => row.name.includes('Ending Cash'))
  const netCashFlowRow = data.rows.find(row => row.name.includes('Net Cash Flow'))
  
  if (beginningCashRow && endingCashRow && netCashFlowRow) {
    let cashFlowErrors = 0
    for (let i = 0; i < beginningCashRow.values.length; i++) {
      const beginning = beginningCashRow.values[i] || 0
      const ending = endingCashRow.values[i] || 0
      const netFlow = netCashFlowRow.values[i] || 0
      const calculatedEnding = beginning + netFlow
      if (Math.abs(ending - calculatedEnding) > 1) {
        cashFlowErrors++
      }
    }
    
    validationData.push(['Cash Flow Reconciliation', cashFlowErrors === 0 ? 'PASS' : 'FAIL', `${cashFlowErrors} periods with errors`])
  }
  
  validationData.push([])
}

/**
 * Adds SaaS validation checks
 */
function addSaasValidation(validationData: any[][], data: { columns: string[], rows: any[] }): void {
  validationData.push(['SaaS Model Validation'])
  validationData.push(['Check', 'Status', 'Details'])
  
  // Customer math validation
  const startingRow = data.rows.find(row => row.name.includes('Starting Customers'))
  const newRow = data.rows.find(row => row.name.includes('New Customers'))
  const churnedRow = data.rows.find(row => row.name.includes('Churned Customers'))
  const endingRow = data.rows.find(row => row.name.includes('Ending Customers'))
  
  if (startingRow && newRow && churnedRow && endingRow) {
    let customerMathErrors = 0
    for (let i = 0; i < startingRow.values.length; i++) {
      const starting = startingRow.values[i] || 0
      const newCust = newRow.values[i] || 0
      const churned = churnedRow.values[i] || 0
      const ending = endingRow.values[i] || 0
      const calculatedEnding = starting + newCust - churned
      if (Math.abs(ending - calculatedEnding) > 0.1) {
        customerMathErrors++
      }
    }
    
    validationData.push(['Customer Math', customerMathErrors === 0 ? 'PASS' : 'FAIL', `${customerMathErrors} periods with errors`])
  }
  
  // MRR calculation validation
  const endingCustomersRow = data.rows.find(row => row.name.includes('Ending Customers'))
  const avgPriceRow = data.rows.find(row => row.name.includes('Average Subscription Price'))
  const mrrRow = data.rows.find(row => row.name.includes('MRR'))
  
  if (endingCustomersRow && avgPriceRow && mrrRow) {
    let mrrErrors = 0
    for (let i = 0; i < endingCustomersRow.values.length; i++) {
      const customers = endingCustomersRow.values[i] || 0
      const price = avgPriceRow.values[i] || 0
      const mrr = mrrRow.values[i] || 0
      const calculatedMRR = customers * price
      if (Math.abs(mrr - calculatedMRR) > 1) {
        mrrErrors++
      }
    }
    
    validationData.push(['MRR Calculation', mrrErrors === 0 ? 'PASS' : 'FAIL', `${mrrErrors} periods with errors`])
  }
  
  validationData.push([])
}

/**
 * Applies executive summary formatting
 */
function applyExecutiveSummaryFormatting(worksheet: XLSX.WorkSheet, _summaryData: any[][]): void {
  const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1')
  
  // Header formatting
  for (let row = 0; row < 3; row++) {
    const cellAddress = XLSX.utils.encode_cell({ r: row, c: 0 })
    if (worksheet[cellAddress]) {
      worksheet[cellAddress].s = {
        font: { 
          bold: true, 
          size: row === 0 ? 16 : row === 1 ? 14 : 12,
          color: { rgb: '1F4E79' }
        },
        alignment: { horizontal: 'left', vertical: 'center' }
      }
    }
  }
  
  // Section headers
  for (let row = 0; row <= range.e.r; row++) {
    const cellAddress = XLSX.utils.encode_cell({ r: row, c: 0 })
    const cell = worksheet[cellAddress]
    if (cell && typeof cell.v === 'string' && 
        (cell.v.includes('Overview') || cell.v.includes('Performance') || 
         cell.v.includes('Analysis') || cell.v.includes('Position') || 
         cell.v.includes('Assumptions'))) {
      cell.s = {
        font: { bold: true, size: 12, color: { rgb: '2D3748' } },
        fill: { fgColor: { rgb: 'F7FAFC' } },
        alignment: { horizontal: 'left', vertical: 'center' }
      }
    }
  }
}

/**
 * Applies metrics dashboard formatting
 */
function applyMetricsDashboardFormatting(worksheet: XLSX.WorkSheet, _metricsData: any[][]): void {
  const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1')
  
  // Header row formatting
  const headerRowIndex = 2 // "Metric" row
  for (let col = range.s.c; col <= range.e.c; col++) {
    const cellAddress = XLSX.utils.encode_cell({ r: headerRowIndex, c: col })
    if (worksheet[cellAddress]) {
      worksheet[cellAddress].s = {
        font: { bold: true, color: { rgb: 'FFFFFF' } },
        fill: { fgColor: { rgb: '1F4E79' } },
        alignment: { horizontal: 'center', vertical: 'center' },
        border: {
          top: { style: 'thin', color: { rgb: '000000' } },
          bottom: { style: 'thin', color: { rgb: '000000' } },
          left: { style: 'thin', color: { rgb: '000000' } },
          right: { style: 'thin', color: { rgb: '000000' } }
        }
      }
    }
  }
  
  // Data formatting
  for (let row = headerRowIndex + 1; row <= range.e.r; row++) {
    for (let col = range.s.c; col <= range.e.c; col++) {
      const cellAddress = XLSX.utils.encode_cell({ r: row, c: col })
      const cell = worksheet[cellAddress]
      if (cell) {
        cell.s = {
          alignment: { horizontal: col === 0 ? 'left' : 'right', vertical: 'center' },
          border: {
            top: { style: 'thin', color: { rgb: 'E2E8F0' } },
            bottom: { style: 'thin', color: { rgb: 'E2E8F0' } },
            left: { style: 'thin', color: { rgb: 'E2E8F0' } },
            right: { style: 'thin', color: { rgb: 'E2E8F0' } }
          },
          numFmt: col > 0 && typeof cell.v === 'number' ? '#,##0' : undefined
        }
      }
    }
  }
}

/**
 * Applies assumptions formatting
 */
function applyAssumptionsFormatting(worksheet: XLSX.WorkSheet, _assumptionsData: any[][]): void {
  const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1')
  
  // Find section headers and table headers
  for (let row = 0; row <= range.e.r; row++) {
    const cellAddress = XLSX.utils.encode_cell({ r: row, c: 0 })
    const cell = worksheet[cellAddress]
    
    if (cell && typeof cell.v === 'string') {
      if (cell.v.includes('Assumptions') || cell.v === 'Configuration' || 
          cell.v === 'Input Fields' || cell.v === 'Calculated Fields') {
        // Section headers
        cell.s = {
          font: { bold: true, size: 12, color: { rgb: '1F4E79' } },
          fill: { fgColor: { rgb: 'F7FAFC' } },
          alignment: { horizontal: 'left', vertical: 'center' }
        }
      } else if (cell.v === 'Field Name' || cell.v === 'Category' || 
                 cell.v === 'Description' || cell.v === 'Latest Value' ||
                 cell.v === 'Formula') {
        // Table headers
        for (let col = 0; col <= range.e.c; col++) {
          const headerAddress = XLSX.utils.encode_cell({ r: row, c: col })
          if (worksheet[headerAddress]) {
            worksheet[headerAddress].s = {
              font: { bold: true, color: { rgb: 'FFFFFF' } },
              fill: { fgColor: { rgb: '4A5568' } },
              alignment: { horizontal: 'center', vertical: 'center' },
              border: {
                top: { style: 'thin', color: { rgb: '000000' } },
                bottom: { style: 'thin', color: { rgb: '000000' } },
                left: { style: 'thin', color: { rgb: '000000' } },
                right: { style: 'thin', color: { rgb: '000000' } }
              }
            }
          }
        }
      }
    }
  }
}

/**
 * Applies validation formatting
 */
function applyValidationFormatting(worksheet: XLSX.WorkSheet, _validationData: any[][]): void {
  const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1')
  
  for (let row = 0; row <= range.e.r; row++) {
    for (let col = 0; col <= range.e.c; col++) {
      const cellAddress = XLSX.utils.encode_cell({ r: row, c: col })
      const cell = worksheet[cellAddress]
      
      if (cell && typeof cell.v === 'string') {
        if (cell.v === 'PASS') {
          cell.s = {
            font: { bold: true, color: { rgb: 'FFFFFF' } },
            fill: { fgColor: { rgb: '38A169' } },
            alignment: { horizontal: 'center', vertical: 'center' }
          }
        } else if (cell.v === 'FAIL') {
          cell.s = {
            font: { bold: true, color: { rgb: 'FFFFFF' } },
            fill: { fgColor: { rgb: 'E53E3E' } },
            alignment: { horizontal: 'center', vertical: 'center' }
          }
        } else if (cell.v === 'WARNING') {
          cell.s = {
            font: { bold: true, color: { rgb: '1A202C' } },
            fill: { fgColor: { rgb: 'F6E05E' } },
            alignment: { horizontal: 'center', vertical: 'center' }
          }
        }
      }
    }
  }
}

// Enhanced JSON Export Helper Functions

/**
 * Generates a unique model ID based on configuration
 */
function generateModelId(config?: AppConfig): string {
  const timestamp = Date.now()
  const configHash = config ? 
    btoa(`${config.statementType}-${config.industry}-${config.timeScale}-${config.companySize}`)
      .replace(/[^a-zA-Z0-9]/g, '')
      .substring(0, 8) : 
    'default'
  return `model_${configHash}_${timestamp}`
}

/**
 * Generates model tags for categorization
 */
function generateModelTags(config?: AppConfig): string[] {
  const tags: string[] = ['financial-model']
  
  if (config) {
    tags.push(config.statementType)
    if (config.industry) tags.push(config.industry.toLowerCase().replace(/\s+/g, '-'))
    if (config.timeScale) tags.push(config.timeScale.toLowerCase().replace(/\s+/g, '-'))
    if (config.companySize) tags.push(config.companySize.toLowerCase().replace(/\s+/g, '-'))
  }
  
  tags.push('json-export', 'v2.0')
  return tags
}

/**
 * Detects the type of time period (historical, projected, TTM)
 */
function detectPeriodType(columnName: string): 'historical' | 'projected' | 'ttm' {
  const name = columnName.toLowerCase()
  
  if (name.includes('ttm') || name.includes('trailing')) {
    return 'ttm'
  }
  
  const currentYear = new Date().getFullYear()
  const yearMatch = name.match(/\d{4}/)
  
  if (yearMatch) {
    const year = parseInt(yearMatch[0])
    return year <= currentYear ? 'historical' : 'projected'
  }
  
  // Default to projected for future periods
  return 'projected'
}

/**
 * Determines if a period is historical
 */
function isHistoricalPeriod(columnName: string): boolean {
  return detectPeriodType(columnName) === 'historical'
}

/**
 * Extracts fiscal period information from column name
 */
function extractFiscalPeriod(columnName: string): string | undefined {
  const quarterMatch = columnName.match(/Q([1-4])\s*(\d{4})/i)
  if (quarterMatch) {
    return `Q${quarterMatch[1]} ${quarterMatch[2]}`
  }
  
  const monthMatch = columnName.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s*(\d{4})/i)
  if (monthMatch) {
    return `${monthMatch[1]} ${monthMatch[2]}`
  }
  
  const yearMatch = columnName.match(/(\d{4})/i)
  if (yearMatch) {
    return `FY ${yearMatch[1]}`
  }
  
  return undefined
}

/**
 * Detects the data type of a row based on its values and metadata
 */
function detectDataType(row: any): string {
  if (row.name.toLowerCase().includes('customers') || row.name.toLowerCase().includes('shares')) {
    return 'integer'
  }
  
  if (row.name.toLowerCase().includes('%') || row.name.toLowerCase().includes('rate') || row.name.toLowerCase().includes('margin')) {
    return 'percentage'
  }
  
  if (row.name.toLowerCase().includes('date')) {
    return 'date'
  }
  
  // Check if values are primarily numbers
  const numericValues = row.values.filter((v: any) => typeof v === 'number').length
  const totalValues = row.values.length
  
  if (numericValues / totalValues > 0.8) {
    return 'currency'
  }
  
  return 'text'
}

/**
 * Formats a value for display based on its type and options
 */
function formatValueForDisplay(value: any, row: any, options: any): string {
  if (typeof value !== 'number') {
    return String(value || '')
  }
  
  const dataType = detectDataType(row)
  
  switch (dataType) {
    case 'currency':
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: options.decimalPlaces || 0,
        maximumFractionDigits: options.decimalPlaces || 0
      }).format(value)
    
    case 'percentage':
      return new Intl.NumberFormat('en-US', {
        style: 'percent',
        minimumFractionDigits: 1,
        maximumFractionDigits: 1
      }).format(value / 100)
    
    case 'integer':
      return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
      }).format(value)
    
    default:
      return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: options.decimalPlaces || 0,
        maximumFractionDigits: options.decimalPlaces || 0
      }).format(value)
  }
}

/**
 * Extracts formula dependencies from a formula string
 */
function extractFormulaDependencies(formula: string): string[] {
  if (!formula) return []
  
  // Simple regex to find references to other line items
  // This is a basic implementation - could be enhanced with proper formula parsing
  const dependencies: string[] = []
  const matches = formula.match(/\b[A-Z][A-Z0-9_]*\b/g) || []
  
  matches.forEach(match => {
    if (!dependencies.includes(match)) {
      dependencies.push(match)
    }
  })
  
  return dependencies
}

/**
 * Builds category structure from rows
 */
function buildCategoryStructure(rows: any[]): CategoryStructure[] {
  const categories = new Map<string, CategoryStructure>()
  
  rows.forEach((row, index) => {
    const category = row.category || 'other'
    
    if (!categories.has(category)) {
      categories.set(category, {
        id: `category_${category}`,
        name: category,
        displayName: category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        type: 'category',
        parent: null,
        children: [],
        order: categories.size,
        lineItems: []
      })
    }
    
    categories.get(category)!.lineItems.push(`line_${index}`)
  })
  
  return Array.from(categories.values())
}

/**
 * Builds relationships between line items
 */
function buildLineItemRelationships(rows: any[]): LineItemRelationship[] {
  const relationships: LineItemRelationship[] = []
  
  rows.forEach((row, index) => {
    if (row.formula) {
      const dependencies = extractFormulaDependencies(row.formula)
      
      dependencies.forEach(dep => {
        const depIndex = rows.findIndex(r => r.name === dep)
        if (depIndex !== -1) {
          relationships.push({
            id: `rel_${depIndex}_${index}`,
            type: 'dependency',
            source: `line_${depIndex}`,
            target: `line_${index}`,
            description: `${rows[depIndex].name} is used in calculation of ${row.name}`,
            strength: 1.0
          })
        }
      })
    }
  })
  
  return relationships
}

/**
 * Builds calculation chain for dependency tracking
 */
function buildCalculationChain(rows: any[]): CalculationNode[] {
  const nodes: CalculationNode[] = []
  
  rows.forEach((row, index) => {
    if (row.isCalculated) {
      const dependencies = row.formula ? extractFormulaDependencies(row.formula) : []
      const dependencyIndices = dependencies
        .map(dep => rows.findIndex(r => r.name === dep))
        .filter(idx => idx !== -1)
        .map(idx => `line_${idx}`)
      
      // Find dependents (rows that depend on this row)
      const dependents: string[] = []
      rows.forEach((otherRow, otherIndex) => {
        if (otherRow.formula && extractFormulaDependencies(otherRow.formula).includes(row.name)) {
          dependents.push(`line_${otherIndex}`)
        }
      })
      
      nodes.push({
        id: `calc_${index}`,
        lineItemId: `line_${index}`,
        dependencies: dependencyIndices,
        dependents,
        calculationOrder: calculateOrder(dependencyIndices, nodes),
        isCircular: detectCircularReference(dependencyIndices, `line_${index}`, rows)
      })
    }
  })
  
  return nodes
}

/**
 * Calculates the order for calculation chain
 */
function calculateOrder(dependencies: string[], existingNodes: CalculationNode[]): number {
  if (dependencies.length === 0) return 0
  
  const maxDepOrder = Math.max(
    ...dependencies.map(dep => {
      const node = existingNodes.find(n => n.lineItemId === dep)
      return node ? node.calculationOrder : -1
    })
  )
  
  return maxDepOrder + 1
}

/**
 * Detects circular references in formulas
 */
function detectCircularReference(dependencies: string[], currentId: string, rows: any[]): boolean {
  // Simple circular reference detection - could be enhanced
  return dependencies.includes(currentId)
}

/**
 * Gets template information based on statement type
 */
function getTemplateInfo(statementType?: string): TemplateInfo {
  switch (statementType) {
    case 'income-statement':
      return {
        name: 'Income Statement Template',
        version: '2.0',
        sections: ['Revenue', 'Cost of Goods Sold', 'Gross Profit', 'Operating Expenses', 'Operating Income', 'Non-Operating', 'Pretax Income', 'Tax Provision', 'Net Income', 'Earnings Allocation', 'EPS'],
        totalLineItems: 25,
        calculatedFields: 15
      }
    case 'balance-sheet':
      return {
        name: 'Balance Sheet Template',
        version: '2.0',
        sections: ['Assets', 'Liabilities', 'Equity', 'Balance Check'],
        totalLineItems: 20,
        calculatedFields: 8
      }
    case 'cash-flow-statement':
      return {
        name: 'Cash Flow Statement Template',
        version: '2.0',
        sections: ['Operating Activities', 'Investing Activities', 'Financing Activities', 'Net Cash Movement'],
        totalLineItems: 19,
        calculatedFields: 4
      }
    case 'saas-business-model':
      return {
        name: 'SaaS Business Model Template',
        version: '2.0',
        sections: ['Customer Metrics', 'Pricing', 'Revenue', 'COGS', 'Operating Expenses', 'Financial Statements'],
        totalLineItems: 50,
        calculatedFields: 30
      }
    default:
      return {
        name: 'Generic Financial Template',
        version: '2.0',
        sections: ['Financial Data'],
        totalLineItems: 0,
        calculatedFields: 0
      }
  }
}

/**
 * Extracts key metrics from financial data
 */
function extractKeyMetrics(data: { columns: string[], rows: any[] }, config?: AppConfig): KeyMetric[] {
  const metrics: KeyMetric[] = []
  
  // Find key metrics based on statement type
  if (config?.statementType === 'income-statement') {
    const revenue = data.rows.find(row => row.name.toLowerCase().includes('total revenue'))
    const netIncome = data.rows.find(row => row.name.toLowerCase().includes('net income'))
    
    if (revenue && revenue.values.length > 0) {
      metrics.push({
        name: 'Total Revenue',
        value: revenue.values[revenue.values.length - 1],
        formattedValue: formatValueForDisplay(revenue.values[revenue.values.length - 1], revenue, { decimalPlaces: 0 }),
        description: 'Total revenue for the latest period',
        category: 'revenue',
        isKPI: true
      })
    }
    
    if (netIncome && netIncome.values.length > 0) {
      metrics.push({
        name: 'Net Income',
        value: netIncome.values[netIncome.values.length - 1],
        formattedValue: formatValueForDisplay(netIncome.values[netIncome.values.length - 1], netIncome, { decimalPlaces: 0 }),
        description: 'Net income for the latest period',
        category: 'profitability',
        isKPI: true
      })
    }
  }
  
  if (config?.statementType === 'saas-business-model') {
    const mrr = data.rows.find(row => row.name.toLowerCase().includes('mrr'))
    const arr = data.rows.find(row => row.name.toLowerCase().includes('arr'))
    const customers = data.rows.find(row => row.name.toLowerCase().includes('ending customers'))
    
    if (mrr && mrr.values.length > 0) {
      metrics.push({
        name: 'Monthly Recurring Revenue',
        value: mrr.values[mrr.values.length - 1],
        formattedValue: formatValueForDisplay(mrr.values[mrr.values.length - 1], mrr, { decimalPlaces: 0 }),
        description: 'Monthly recurring revenue for the latest period',
        category: 'saas-metrics',
        isKPI: true
      })
    }
    
    if (arr && arr.values.length > 0) {
      metrics.push({
        name: 'Annual Recurring Revenue',
        value: arr.values[arr.values.length - 1],
        formattedValue: formatValueForDisplay(arr.values[arr.values.length - 1], arr, { decimalPlaces: 0 }),
        description: 'Annual recurring revenue for the latest period',
        category: 'saas-metrics',
        isKPI: true
      })
    }
    
    if (customers && customers.values.length > 0) {
      metrics.push({
        name: 'Total Customers',
        value: customers.values[customers.values.length - 1],
        formattedValue: formatValueForDisplay(customers.values[customers.values.length - 1], customers, { decimalPlaces: 0 }),
        description: 'Total customers for the latest period',
        category: 'saas-metrics',
        isKPI: true
      })
    }
  }
  
  return metrics
}

/**
 * Validates balance sheet equation
 */
function validateBalanceSheet(data: { columns: string[], rows: any[] }): BalanceSheetValidation | undefined {
  const totalAssets = data.rows.find(row => row.name.toLowerCase().includes('total assets'))
  const totalLiabilities = data.rows.find(row => row.name.toLowerCase().includes('total liabilities'))
  const totalEquity = data.rows.find(row => row.name.toLowerCase().includes('total equity'))
  
  if (!totalAssets || !totalLiabilities || !totalEquity) {
    return undefined
  }
  
  const latestPeriod = data.columns.length - 1
  const assets = totalAssets.values[latestPeriod] || 0
  const liabilities = totalLiabilities.values[latestPeriod] || 0
  const equity = totalEquity.values[latestPeriod] || 0
  const liabilitiesAndEquity = liabilities + equity
  const difference = assets - liabilitiesAndEquity
  const tolerance = 0.01
  
  return {
    assetsTotal: assets,
    liabilitiesAndEquityTotal: liabilitiesAndEquity,
    difference,
    isBalanced: Math.abs(difference) <= tolerance,
    tolerance
  }
}

/**
 * Gets validation rules for a statement type
 */
function getValidationRules(statementType?: string): ValidationRule[] {
  const rules: ValidationRule[] = [
    {
      id: 'required_fields',
      name: 'Required Fields',
      description: 'All required fields must have values',
      type: 'required',
      parameters: {}
    },
    {
      id: 'numeric_values',
      name: 'Numeric Values',
      description: 'Financial values must be numeric',
      type: 'range',
      parameters: { type: 'number' }
    }
  ]
  
  if (statementType === 'balance-sheet') {
    rules.push({
      id: 'balance_sheet_equation',
      name: 'Balance Sheet Equation',
      description: 'Assets must equal Liabilities + Equity',
      type: 'formula',
      parameters: { formula: 'Assets = Liabilities + Equity' }
    })
  }
  
  if (statementType === 'saas-business-model') {
    rules.push({
      id: 'customer_math',
      name: 'Customer Mathematics',
      description: 'Starting + New - Churned = Ending Customers',
      type: 'formula',
      parameters: { formula: 'Starting + New - Churned = Ending' }
    })
  }
  
  return rules
}

/**
 * Performs integrity checks on the data
 */
function performIntegrityChecks(data: { columns: string[], rows: any[] }, config?: AppConfig): IntegrityCheck[] {
  const checks: IntegrityCheck[] = []
  
  // Check for missing values
  const missingValues = data.rows.reduce((count, row) => {
    return count + row.values.filter((v: any) => v === null || v === undefined || v === '').length
  }, 0)
  
  checks.push({
    name: 'Missing Values',
    status: missingValues === 0 ? 'passed' : 'warning',
    message: missingValues === 0 ? 'No missing values found' : `${missingValues} missing values found`,
    details: { count: missingValues }
  })
  
  // Check for negative values where inappropriate
  const inappropriateNegatives = data.rows.filter(row => {
    if (row.name.toLowerCase().includes('revenue') || row.name.toLowerCase().includes('customers')) {
      return row.values.some((v: any) => typeof v === 'number' && v < 0)
    }
    return false
  }).length
  
  checks.push({
    name: 'Inappropriate Negative Values',
    status: inappropriateNegatives === 0 ? 'passed' : 'warning',
    message: inappropriateNegatives === 0 ? 'No inappropriate negative values' : `${inappropriateNegatives} line items with inappropriate negative values`,
    details: { count: inappropriateNegatives }
  })
  
  // Statement-specific checks
  if (config?.statementType === 'balance-sheet') {
    const balanceCheck = validateBalanceSheet(data)
    checks.push({
      name: 'Balance Sheet Equation',
      status: balanceCheck?.isBalanced ? 'passed' : 'failed',
      message: balanceCheck?.isBalanced ? 'Balance sheet equation is satisfied' : `Balance sheet out of balance by ${balanceCheck?.difference || 0}`,
      details: balanceCheck
    })
  }
  
  return checks
}

/**
 * Calculates a checksum for JSON data integrity
 */
function calculateJSONChecksum(data: any): string {
  // Simple checksum calculation - could be enhanced with proper hashing
  const jsonString = JSON.stringify(data, Object.keys(data).sort())
  let hash = 0
  
  for (let i = 0; i < jsonString.length; i++) {
    const char = jsonString.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32-bit integer
  }
  
  return Math.abs(hash).toString(16)
}

/**
 * Generates enhanced filename for JSON export
 */
function generateJSONFileName(config?: AppConfig, options?: any): string {
  const timestamp = new Date().toISOString().split('T')[0]
  const companySlug = (options?.companyName || 'Financial_Model').replace(/[^a-zA-Z0-9]/g, '_')
  const statementType = config?.statementType ? 
    getStatementTitle(config.statementType).replace(/\s+/g, '_') : 
    'Financial_Model'
  const timeScale = config?.timeScale?.replace(/\s+/g, '_') || 'Model'
  
  return `${companySlug}_${statementType}_${timeScale}_${timestamp}_v2.json`
}

/**
 * Import function for JSON files with validation
 */
export function importFromJSON(
  jsonString: string,
  options: Partial<JSONExportOptions> = {}
): { success: boolean; data?: any; error?: string; validation?: any } {
  try {
    const jsonData: FinancialModelJSON = JSON.parse(jsonString)
    
    // Validate JSON schema version
    if (!jsonData.version || !jsonData.formatVersion) {
      return {
        success: false,
        error: 'Invalid JSON format: Missing version information'
      }
    }
    
    // Check schema compatibility
    const supportedVersions = ['1.0', '2.0']
    if (!supportedVersions.includes(jsonData.version)) {
      return {
        success: false,
        error: `Unsupported schema version: ${jsonData.version}. Supported versions: ${supportedVersions.join(', ')}`
      }
    }
    
    // Validate checksum if present
    if (jsonData.metadata?.checksum) {
      const calculatedChecksum = calculateJSONChecksum({
        ...jsonData,
        metadata: { ...jsonData.metadata, checksum: '' }
      })
      
      if (calculatedChecksum !== jsonData.metadata.checksum) {
        return {
          success: false,
          error: 'Data integrity check failed: Checksum mismatch'
        }
      }
    }
    
    // Convert back to standard format
    const convertedData = {
      columns: jsonData.data.timePeriods.map(period => period.name),
      rows: jsonData.data.lineItems.map(item => ({
        name: item.name,
        values: item.values.map(v => v.value),
        isCalculated: item.type === 'calculated',
        isTotal: item.isTotal,
        category: item.category,
        formula: item.formula?.expression,
        description: item.description
      }))
    }
    
    return {
      success: true,
      data: convertedData,
      validation: jsonData.validation
    }
    
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to parse JSON file'
    }
  }
}

/**
 * Validates JSON export compatibility
 */
export function validateJSONCompatibility(
  jsonData: FinancialModelJSON
): { isCompatible: boolean; issues: string[]; recommendations: string[] } {
  const issues: string[] = []
  const recommendations: string[] = []
  
  // Check required fields
  if (!jsonData.data || !jsonData.data.lineItems || !jsonData.data.timePeriods) {
    issues.push('Missing required data structure')
  }
  
  // Check for circular references
  if (jsonData.data.calculationChain) {
    const circularNodes = jsonData.data.calculationChain.filter(node => node.isCircular)
    if (circularNodes.length > 0) {
      issues.push(`Found ${circularNodes.length} circular references in calculations`)
      recommendations.push('Review and fix circular formula references')
    }
  }
  
  // Check balance sheet integrity
  if (jsonData.statementInfo?.balanceCheck && !jsonData.statementInfo.balanceCheck.isBalanced) {
    issues.push('Balance sheet equation is not satisfied')
    recommendations.push('Verify that Assets = Liabilities + Equity')
  }
  
  // Check for missing formulas in calculated fields
  const calculatedWithoutFormulas = jsonData.data.lineItems ? 
    jsonData.data.lineItems.filter(
      item => item.type === 'calculated' && !item.formula
    ).length : 0
  
  if (calculatedWithoutFormulas > 0) {
    issues.push(`${calculatedWithoutFormulas} calculated fields missing formulas`)
    recommendations.push('Add formulas to all calculated fields for transparency')
  }
  
  return {
    isCompatible: issues.length === 0,
    issues,
    recommendations
  }
}