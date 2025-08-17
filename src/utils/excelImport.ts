import * as XLSX from 'xlsx'
import { 
  ImportedData, 
  ImportValidationResult, 
  ImportConfiguration,
  ImportError,
  ImportWarning,
  ImportSuggestion
} from '../types/import-export'
import { detectFieldType, convertToFieldType } from './fieldTypeDetection'
import { categorizeField } from './fieldCategorization'

/**
 * Imports data from an Excel file
 */
export async function importExcelFile(
  file: File,
  config: Partial<ImportConfiguration> = {}
): Promise<ImportValidationResult> {
  try {
    const arrayBuffer = await file.arrayBuffer()
    const workbook = XLSX.read(arrayBuffer, { type: 'array' })
    
    // Use the first sheet by default
    const sheetName = workbook.SheetNames[0]
    const worksheet = workbook.Sheets[sheetName]
    
    if (!worksheet) {
      return {
        isValid: false,
        errors: [{
          type: 'structure',
          message: 'No worksheets found in the Excel file',
          severity: 'error'
        }],
        warnings: [],
        suggestions: []
      }
    }
    
    // Convert worksheet to JSON
    const rawData = XLSX.utils.sheet_to_json(worksheet, { 
      header: 1, 
      defval: null,
      raw: false // Get formatted values
    }) as any[][]
    
    if (rawData.length === 0) {
      return {
        isValid: false,
        errors: [{
          type: 'data',
          message: 'The Excel file appears to be empty',
          severity: 'error'
        }],
        warnings: [],
        suggestions: []
      }
    }
    
    // Apply configuration defaults
    const finalConfig: ImportConfiguration = {
      hasHeaders: config.hasHeaders ?? true,
      startRow: config.startRow ?? (config.hasHeaders ? 1 : 0),
      endRow: config.endRow ?? rawData.length - 1,
      mappings: config.mappings ?? [],
      skipEmptyRows: config.skipEmptyRows ?? true,
      validateData: config.validateData ?? true,
      autoDetectTypes: config.autoDetectTypes ?? true
    }
    
    // Process the data
    const processedData = processExcelData(rawData, finalConfig, file)
    
    // Validate the processed data
    const validationResult = validateImportedData(processedData, finalConfig)
    
    return {
      ...validationResult,
      processedData: validationResult.isValid ? processedData : undefined
    }
    
  } catch (error) {
    return {
      isValid: false,
      errors: [{
        type: 'format',
        message: `Failed to read Excel file: ${error instanceof Error ? error.message : 'Unknown error'}`,
        severity: 'error'
      }],
      warnings: [],
      suggestions: []
    }
  }
}

/**
 * Processes raw Excel data into structured format
 */
function processExcelData(
  rawData: any[][],
  config: ImportConfiguration,
  file: File
): ImportedData {
  const headers = config.hasHeaders ? rawData[0] : null
  const dataRows = rawData.slice(config.startRow, config.endRow ? config.endRow + 1 : undefined)
  
  // Filter out empty rows if configured
  const filteredRows = config.skipEmptyRows 
    ? dataRows.filter(row => row.some(cell => cell !== null && cell !== undefined && cell !== ''))
    : dataRows
  
  // Generate column names if no headers
  const columns = headers || Array.from({ length: Math.max(...rawData.map(row => row.length)) }, (_, i) => `Column ${i + 1}`)
  
  // Process each row
  const processedRows = filteredRows.map((row, index) => {
    const values = columns.map((_, colIndex) => row[colIndex] ?? null)
    
    // Detect field type for this row's data
    const detectionResult = config.autoDetectTypes 
      ? detectFieldType(values, columns[0])
      : { type: 'text' as const, confidence: 0.5, samples: [], patterns: [], reasoning: 'Auto-detection disabled' }
    
    // Categorize the field
    const categorizationResult = categorizeField(
      columns[0] || `Row ${index + 1}`,
      detectionResult.type,
      values.slice(0, 5) // Use first 5 values as samples
    )
    
    return {
      name: String(row[0] || `Row ${index + 1}`),
      values: values,
      originalRowIndex: config.startRow + index,
      detectedType: detectionResult.type,
      recommendedCategory: categorizationResult.category,
      confidence: Math.min(detectionResult.confidence, categorizationResult.confidence)
    }
  })
  
  return {
    columns,
    rows: processedRows,
    metadata: {
      fileName: file.name,
      fileSize: file.size,
      importDate: new Date(),
      totalRows: processedRows.length,
      totalColumns: columns.length,
      detectedFormat: 'excel',
      hasHeaders: config.hasHeaders
    }
  }
}

/**
 * Validates imported data and provides feedback
 */
function validateImportedData(
  data: ImportedData,
  config: ImportConfiguration
): Omit<ImportValidationResult, 'processedData'> {
  const errors: ImportError[] = []
  const warnings: ImportWarning[] = []
  const suggestions: ImportSuggestion[] = []
  
  // Check for minimum data requirements
  if (data.rows.length === 0) {
    errors.push({
      type: 'data',
      message: 'No data rows found after processing',
      severity: 'error'
    })
  }
  
  if (data.columns.length === 0) {
    errors.push({
      type: 'structure',
      message: 'No columns found in the data',
      severity: 'error'
    })
  }
  
  // Check for data quality issues
  const emptyRowCount = data.rows.filter(row => 
    row.values.every(val => val === null || val === undefined || val === '')
  ).length
  
  if (emptyRowCount > 0) {
    warnings.push({
      type: 'data_quality',
      message: `Found ${emptyRowCount} empty rows`,
      suggestion: 'Consider enabling "Skip Empty Rows" option'
    })
  }
  
  // Check for low confidence detections
  const lowConfidenceRows = data.rows.filter(row => row.confidence < 0.5)
  if (lowConfidenceRows.length > 0) {
    warnings.push({
      type: 'data_quality',
      message: `${lowConfidenceRows.length} rows have low confidence type detection`,
      suggestion: 'Review and manually adjust field types and categories'
    })
  }
  
  // Suggest mappings for financial data
  const financialCategories = data.rows.filter(row => 
    ['revenue', 'cost', 'expense', 'asset', 'liability', 'equity'].includes(row.recommendedCategory)
  )
  
  if (financialCategories.length > 0) {
    suggestions.push({
      type: 'mapping',
      message: `Found ${financialCategories.length} rows that appear to be financial data`,
      action: 'Review suggested mappings to financial statement line items',
      confidence: 0.8
    })
  }
  
  // Check for date columns
  const dateColumns = data.rows.filter(row => row.detectedType === 'date')
  if (dateColumns.length === 0 && data.columns.length > 1) {
    suggestions.push({
      type: 'mapping',
      message: 'No date columns detected',
      action: 'Consider adding time period information for financial modeling',
      confidence: 0.6
    })
  }
  
  // Check for currency formatting
  const currencyColumns = data.rows.filter(row => row.detectedType === 'currency')
  if (currencyColumns.length > 0) {
    suggestions.push({
      type: 'format',
      message: `Found ${currencyColumns.length} currency columns`,
      action: 'Verify currency formatting and decimal places are correct',
      confidence: 0.7
    })
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    suggestions
  }
}

/**
 * Converts imported data to financial model format
 */
export function convertToFinancialData(importedData: ImportedData, mappings: Record<string, string>) {
  const columns = importedData.columns
  const rows = importedData.rows.map(row => {
    const mappedName = mappings[row.name] || row.name
    
    // Convert values based on detected type
    const convertedValues = row.values.map(value => 
      convertToFieldType(value, row.detectedType)
    ).map(value => typeof value === 'number' ? value : 0) // Ensure numeric values
    
    return {
      name: mappedName,
      values: convertedValues,
      isCalculated: false,
      isTotal: row.name.toLowerCase().includes('total'),
      category: row.recommendedCategory,
      description: `Imported from ${importedData.metadata.fileName}`,
      formula: undefined
    }
  })
  
  return {
    columns,
    rows
  }
}