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
 * Imports data from a CSV file
 */
export async function importCSVFile(
  file: File,
  config: Partial<ImportConfiguration> = {}
): Promise<ImportValidationResult> {
  try {
    const text = await file.text()
    const rawData = parseCSV(text)
    
    if (rawData.length === 0) {
      return {
        isValid: false,
        errors: [{
          type: 'data',
          message: 'The CSV file appears to be empty',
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
    const processedData = processCSVData(rawData, finalConfig, file)
    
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
        message: `Failed to read CSV file: ${error instanceof Error ? error.message : 'Unknown error'}`,
        severity: 'error'
      }],
      warnings: [],
      suggestions: []
    }
  }
}

/**
 * Parses CSV text into array of arrays
 */
function parseCSV(text: string): string[][] {
  const lines = text.split(/\r?\n/)
  const result: string[][] = []
  
  for (const line of lines) {
    if (line.trim() === '') continue
    
    const row: string[] = []
    let current = ''
    let inQuotes = false
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i]
      
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          // Escaped quote
          current += '"'
          i++ // Skip next quote
        } else {
          // Toggle quote state
          inQuotes = !inQuotes
        }
      } else if (char === ',' && !inQuotes) {
        // End of field
        row.push(current.trim())
        current = ''
      } else {
        current += char
      }
    }
    
    // Add the last field
    row.push(current.trim())
    result.push(row)
  }
  
  return result
}

/**
 * Processes raw CSV data into structured format
 */
function processCSVData(
  rawData: string[][],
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
  
  // Transpose data to analyze by columns for better type detection
  const columnData: string[][] = []
  for (let colIndex = 0; colIndex < columns.length; colIndex++) {
    columnData[colIndex] = filteredRows.map(row => row[colIndex] || '')
  }
  
  // Detect types for each column
  const columnTypes = columnData.map((colValues, colIndex) => 
    config.autoDetectTypes 
      ? detectFieldType(colValues, columns[colIndex])
      : { type: 'text' as const, confidence: 0.5, samples: [], patterns: [], reasoning: 'Auto-detection disabled' }
  )
  
  // Process each row
  const processedRows = filteredRows.map((row, index) => {
    const values = columns.map((_, colIndex) => {
      const rawValue = row[colIndex] || null
      const columnType = columnTypes[colIndex]
      
      // Convert value based on detected column type
      return config.autoDetectTypes && rawValue !== null
        ? convertToFieldType(rawValue, columnType.type)
        : rawValue
    })
    
    // For CSV, we typically want to treat each row as a line item
    // Use the first column as the row name/identifier
    const rowName = String(row[0] || `Row ${index + 1}`)
    
    // Categorize based on row name and the type of data in the row
    const numericValues = values.filter(v => typeof v === 'number')
    const avgType = numericValues.length > values.length / 2 ? 'decimal' : 'text'
    
    const categorizationResult = categorizeField(
      rowName,
      avgType as any,
      values.slice(1, 6) // Use first 5 data values as samples (skip name column)
    )
    
    return {
      name: rowName,
      values: values,
      originalRowIndex: config.startRow + index,
      detectedType: avgType as any,
      recommendedCategory: categorizationResult.category,
      confidence: categorizationResult.confidence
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
      detectedFormat: 'csv',
      hasHeaders: config.hasHeaders,
      encoding: 'UTF-8' // Assume UTF-8 for now
    }
  }
}

/**
 * Validates imported CSV data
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
  
  // Check for inconsistent row lengths
  const rowLengths = data.rows.map(row => row.values.length)
  const maxLength = Math.max(...rowLengths)
  const minLength = Math.min(...rowLengths)
  
  if (maxLength !== minLength) {
    warnings.push({
      type: 'data_quality',
      message: `Inconsistent row lengths detected (${minLength} to ${maxLength} columns)`,
      suggestion: 'Some rows may have missing data or extra commas'
    })
  }
  
  // Check for potential delimiter issues
  const avgRowLength = rowLengths.reduce((sum, len) => sum + len, 0) / rowLengths.length
  if (avgRowLength < 2) {
    warnings.push({
      type: 'format',
      message: 'Very few columns detected - check if delimiter is correct',
      suggestion: 'File might use semicolon (;) or tab delimiter instead of comma'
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
  
  // Check for numeric data that might be financial
  const numericRows = data.rows.filter(row => 
    row.values.some(val => typeof val === 'number' && Math.abs(val as number) > 100)
  )
  
  if (numericRows.length > 0) {
    suggestions.push({
      type: 'mapping',
      message: `Found ${numericRows.length} rows with significant numeric values`,
      action: 'These might be financial data - review categorization',
      confidence: 0.7
    })
  }
  
  // Check for date-like patterns in first column (common for time series data)
  const firstColumnValues = data.rows.map(row => row.values[0])
  const datePattern = /\d{4}|\d{1,2}\/\d{1,2}|\w{3}\s+\d{4}/
  const dateCount = firstColumnValues.filter(val => 
    typeof val === 'string' && datePattern.test(val)
  ).length
  
  if (dateCount > data.rows.length * 0.5) {
    suggestions.push({
      type: 'format',
      message: 'First column appears to contain dates or time periods',
      action: 'Consider using this as the time axis for financial modeling',
      confidence: 0.8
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
 * Converts imported CSV data to financial model format
 */
export function convertCSVToFinancialData(importedData: ImportedData, mappings: Record<string, string>) {
  const columns = importedData.columns
  const rows = importedData.rows.map(row => {
    const mappedName = mappings[row.name] || row.name
    
    // Convert values to numbers, defaulting to 0 for non-numeric
    const convertedValues = row.values.map(value => {
      if (typeof value === 'number') return value
      if (typeof value === 'string') {
        const num = parseFloat(value.replace(/[$,]/g, ''))
        return isNaN(num) ? 0 : num
      }
      return 0
    })
    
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