import { TemplateDefinition, TemplateColumn } from '../types/import-export'
import { exportToExcel, exportToCSV } from './dataExport'

/**
 * Predefined templates for different financial statement types
 */
export const FINANCIAL_TEMPLATES: TemplateDefinition[] = [
  {
    name: 'Income Statement Template',
    description: 'Standard income statement format with revenue, expenses, and profit calculations',
    statementType: 'income-statement',
    columns: [
      {
        name: 'Line Item',
        type: 'text',
        category: 'description',
        required: true,
        description: 'Name of the financial line item',
        example: 'Total Revenue'
      },
      {
        name: 'Current Year',
        type: 'currency',
        category: 'revenue',
        required: true,
        description: 'Current year financial data',
        example: '1000000'
      },
      {
        name: 'Previous Year',
        type: 'currency',
        category: 'revenue',
        required: false,
        description: 'Previous year financial data for comparison',
        example: '900000'
      },
      {
        name: 'Budget/Forecast',
        type: 'currency',
        category: 'revenue',
        required: false,
        description: 'Budgeted or forecasted amounts',
        example: '1100000'
      }
    ],
    sampleData: [
      ['Line Item', 'Current Year', 'Previous Year', 'Budget/Forecast'],
      ['Total Revenue', 1000000, 900000, 1100000],
      ['Cost of Goods Sold', -400000, -360000, -440000],
      ['Gross Profit', 600000, 540000, 660000],
      ['Operating Expenses', -300000, -270000, -330000],
      ['Salaries & Benefits', -150000, -135000, -165000],
      ['Marketing & Advertising', -50000, -45000, -55000],
      ['Rent & Utilities', -36000, -36000, -36000],
      ['Other Operating Expenses', -64000, -54000, -74000],
      ['Operating Income', 300000, 270000, 330000],
      ['Interest Expense', -15000, -12000, -18000],
      ['Income Before Tax', 285000, 258000, 312000],
      ['Income Tax', -71250, -64500, -78000],
      ['Net Income', 213750, 193500, 234000]
    ],
    instructions: `
Instructions for Income Statement Import:

1. Column Structure:
   - Line Item: Text description of each financial line item
   - Current Year: Numeric values for the current reporting period
   - Previous Year: Numeric values for comparison (optional)
   - Budget/Forecast: Planned or forecasted values (optional)

2. Data Format:
   - Use negative values for expenses and costs
   - Currency symbols ($) are optional and will be automatically detected
   - Commas in numbers are acceptable (e.g., 1,000,000)

3. Line Item Categories:
   - Revenue items: Total Revenue, Sales, Service Revenue
   - Cost items: Cost of Goods Sold, Direct Costs
   - Expense items: Operating Expenses, Salaries, Marketing, etc.
   - Calculated items: Gross Profit, Operating Income, Net Income

4. Tips:
   - Ensure revenue items are positive values
   - Ensure cost and expense items are negative values
   - Total/subtotal rows will be automatically identified
   - Formulas will be generated for calculated line items
    `
  },
  
  {
    name: 'Balance Sheet Template',
    description: 'Standard balance sheet format with assets, liabilities, and equity',
    statementType: 'balance-sheet',
    columns: [
      {
        name: 'Line Item',
        type: 'text',
        category: 'description',
        required: true,
        description: 'Name of the balance sheet line item',
        example: 'Cash and Cash Equivalents'
      },
      {
        name: 'Current Period',
        type: 'currency',
        category: 'asset',
        required: true,
        description: 'Current period balance',
        example: '500000'
      },
      {
        name: 'Previous Period',
        type: 'currency',
        category: 'asset',
        required: false,
        description: 'Previous period balance for comparison',
        example: '450000'
      }
    ],
    sampleData: [
      ['Line Item', 'Current Period', 'Previous Period'],
      ['ASSETS', '', ''],
      ['Current Assets', '', ''],
      ['Cash and Cash Equivalents', 500000, 450000],
      ['Accounts Receivable', 300000, 280000],
      ['Inventory', 200000, 180000],
      ['Prepaid Expenses', 50000, 45000],
      ['Total Current Assets', 1050000, 955000],
      ['Fixed Assets', '', ''],
      ['Property, Plant & Equipment', 800000, 750000],
      ['Less: Accumulated Depreciation', -200000, -150000],
      ['Net Fixed Assets', 600000, 600000],
      ['Total Assets', 1650000, 1555000],
      ['', '', ''],
      ['LIABILITIES & EQUITY', '', ''],
      ['Current Liabilities', '', ''],
      ['Accounts Payable', 150000, 140000],
      ['Accrued Expenses', 75000, 70000],
      ['Short-term Debt', 100000, 120000],
      ['Total Current Liabilities', 325000, 330000],
      ['Long-term Debt', 400000, 450000],
      ['Total Liabilities', 725000, 780000],
      ['Stockholders Equity', '', ''],
      ['Common Stock', 500000, 500000],
      ['Retained Earnings', 425000, 275000],
      ['Total Stockholders Equity', 925000, 775000],
      ['Total Liabilities & Equity', 1650000, 1555000]
    ],
    instructions: `
Instructions for Balance Sheet Import:

1. Column Structure:
   - Line Item: Text description of each balance sheet account
   - Current Period: Account balances for the current reporting period
   - Previous Period: Account balances for comparison (optional)

2. Data Format:
   - All values should be positive except for contra accounts (e.g., Accumulated Depreciation)
   - Use negative values for contra accounts like Accumulated Depreciation
   - Currency symbols are optional

3. Account Categories:
   - Assets: Cash, Receivables, Inventory, Equipment, etc.
   - Liabilities: Payables, Debt, Accrued Expenses, etc.
   - Equity: Stock, Retained Earnings, Additional Paid-in Capital

4. Balance Sheet Equation:
   - Total Assets must equal Total Liabilities + Stockholders Equity
   - The system will validate this equation automatically

5. Tips:
   - Group similar accounts together (Current Assets, Fixed Assets, etc.)
   - Use clear, descriptive names for line items
   - Include subtotals for major categories
   - Ensure the balance sheet balances before importing
    `
  },
  
  {
    name: 'Cash Flow Statement Template',
    description: 'Standard cash flow statement with operating, investing, and financing activities',
    statementType: 'cash-flow-statement',
    columns: [
      {
        name: 'Line Item',
        type: 'text',
        category: 'description',
        required: true,
        description: 'Name of the cash flow line item',
        example: 'Net Income'
      },
      {
        name: 'Current Year',
        type: 'currency',
        category: 'cash_flow_operating',
        required: true,
        description: 'Current year cash flow amounts',
        example: '213750'
      },
      {
        name: 'Previous Year',
        type: 'currency',
        category: 'cash_flow_operating',
        required: false,
        description: 'Previous year cash flow amounts',
        example: '193500'
      }
    ],
    sampleData: [
      ['Line Item', 'Current Year', 'Previous Year'],
      ['OPERATING ACTIVITIES', '', ''],
      ['Net Income', 213750, 193500],
      ['Adjustments:', '', ''],
      ['Depreciation & Amortization', 50000, 45000],
      ['Changes in Working Capital:', '', ''],
      ['Accounts Receivable', -20000, -15000],
      ['Inventory', -20000, -10000],
      ['Prepaid Expenses', -5000, -2000],
      ['Accounts Payable', 10000, 8000],
      ['Accrued Expenses', 5000, 3000],
      ['Net Cash from Operating Activities', 233750, 222500],
      ['', '', ''],
      ['INVESTING ACTIVITIES', '', ''],
      ['Capital Expenditures', -50000, -75000],
      ['Asset Sales', 0, 10000],
      ['Net Cash from Investing Activities', -50000, -65000],
      ['', '', ''],
      ['FINANCING ACTIVITIES', '', ''],
      ['Debt Proceeds', 0, 100000],
      ['Debt Repayments', -50000, -30000],
      ['Dividend Payments', -63750, -58050],
      ['Net Cash from Financing Activities', -113750, 11950],
      ['', '', ''],
      ['Net Change in Cash', 70000, 169450],
      ['Beginning Cash Balance', 450000, 280550],
      ['Ending Cash Balance', 520000, 450000]
    ],
    instructions: `
Instructions for Cash Flow Statement Import:

1. Column Structure:
   - Line Item: Text description of each cash flow item
   - Current Year: Cash flow amounts for the current period
   - Previous Year: Cash flow amounts for comparison (optional)

2. Data Format:
   - Use positive values for cash inflows
   - Use negative values for cash outflows
   - Currency symbols are optional

3. Cash Flow Categories:
   - Operating Activities: Net income, depreciation, working capital changes
   - Investing Activities: Capital expenditures, asset sales, investments
   - Financing Activities: Debt, equity, dividends

4. Cash Flow Logic:
   - Operating + Investing + Financing = Net Change in Cash
   - Beginning Cash + Net Change = Ending Cash
   - Ending Cash should match Balance Sheet cash position

5. Tips:
   - Clearly separate the three main sections
   - Use negative values for cash outflows (expenses, investments, payments)
   - Use positive values for cash inflows (revenue adjustments, proceeds)
   - Ensure cash reconciliation is accurate
    `
  }
]

/**
 * Gets a template by name
 */
export function getTemplate(name: string): TemplateDefinition | undefined {
  return FINANCIAL_TEMPLATES.find(template => template.name === name)
}

/**
 * Gets templates by statement type
 */
export function getTemplatesByType(statementType: 'income-statement' | 'balance-sheet' | 'cash-flow-statement'): TemplateDefinition[] {
  return FINANCIAL_TEMPLATES.filter(template => template.statementType === statementType)
}

/**
 * Downloads a template as Excel file
 */
export function downloadExcelTemplate(template: TemplateDefinition): void {
  const data = {
    columns: template.columns.map(col => col.name),
    rows: template.sampleData.slice(1).map((row, index) => ({
      name: row[0],
      values: row.slice(1),
      isCalculated: false,
      isTotal: String(row[0]).toLowerCase().includes('total'),
      category: 'template',
      description: `Template row ${index + 1}`
    }))
  }
  
  const result = exportToExcel(data, {
    format: 'excel',
    includeFormulas: false,
    includeMetadata: true,
    sheetName: template.name.replace(' Template', ''),
    decimalPlaces: 0
  })
  
  if (result.success && result.downloadUrl) {
    const link = document.createElement('a')
    link.href = result.downloadUrl
    link.download = `${template.name.replace(/\s+/g, '-').toLowerCase()}.xlsx`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    setTimeout(() => {
      URL.revokeObjectURL(result.downloadUrl!)
    }, 1000)
  }
}

/**
 * Downloads a template as CSV file
 */
export function downloadCSVTemplate(template: TemplateDefinition): void {
  const data = {
    columns: template.columns.map(col => col.name),
    rows: template.sampleData.slice(1).map((row, index) => ({
      name: row[0],
      values: row.slice(1),
      isCalculated: false,
      isTotal: String(row[0]).toLowerCase().includes('total'),
      category: 'template',
      description: `Template row ${index + 1}`
    }))
  }
  
  const result = exportToCSV(data, {
    format: 'csv',
    includeFormulas: false,
    includeMetadata: false,
    decimalPlaces: 0
  })
  
  if (result.success && result.downloadUrl) {
    const link = document.createElement('a')
    link.href = result.downloadUrl
    link.download = `${template.name.replace(/\s+/g, '-').toLowerCase()}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    setTimeout(() => {
      URL.revokeObjectURL(result.downloadUrl!)
    }, 1000)
  }
}

/**
 * Creates a custom template based on current financial data
 */
export function createCustomTemplate(
  data: { columns: string[], rows: any[] },
  name: string,
  description: string,
  statementType: 'income-statement' | 'balance-sheet' | 'cash-flow-statement'
): TemplateDefinition {
  const columns: TemplateColumn[] = data.columns.map((colName, index) => ({
    name: colName,
    type: index === 0 ? 'text' : 'currency',
    category: index === 0 ? 'description' : 'revenue',
    required: index === 0,
    description: index === 0 ? 'Line item name' : `Financial data for ${colName}`,
    example: index === 0 ? 'Sample Line Item' : '100000'
  }))
  
  const sampleData = [
    data.columns,
    ...data.rows.slice(0, 10).map(row => [row.name, ...row.values]) // Take first 10 rows as sample
  ]
  
  return {
    name,
    description,
    statementType,
    columns,
    sampleData,
    instructions: `
Custom template created from existing financial model.

1. Use the same column structure as shown in the sample data
2. Maintain the same data format and categories
3. Follow the patterns established in the sample data
4. Ensure data consistency across all periods
    `
  }
}

/**
 * Validates data against a template
 */
export function validateAgainstTemplate(
  importedData: { columns: string[], rows: any[] },
  template: TemplateDefinition
): {
  isValid: boolean
  errors: string[]
  warnings: string[]
  suggestions: string[]
} {
  const errors: string[] = []
  const warnings: string[] = []
  const suggestions: string[] = []
  
  // Check required columns
  const requiredColumns = template.columns.filter(col => col.required)
  const missingColumns = requiredColumns.filter(reqCol => 
    !importedData.columns.some(col => 
      col.toLowerCase().includes(reqCol.name.toLowerCase()) ||
      reqCol.name.toLowerCase().includes(col.toLowerCase())
    )
  )
  
  if (missingColumns.length > 0) {
    errors.push(`Missing required columns: ${missingColumns.map(col => col.name).join(', ')}`)
  }
  
  // Check column count
  if (importedData.columns.length < template.columns.length) {
    warnings.push(`Expected ${template.columns.length} columns, found ${importedData.columns.length}`)
  }
  
  // Check for financial data patterns
  const numericColumns = importedData.columns.slice(1) // Skip first column (usually text)
  const hasNumericData = importedData.rows.some(row => 
    row.values.slice(1).some((val: any) => typeof val === 'number' && val !== 0)
  )
  
  if (!hasNumericData) {
    warnings.push('No numeric financial data detected in the imported file')
  }
  
  // Suggest column mappings
  template.columns.forEach(templateCol => {
    const matchingColumn = importedData.columns.find(col =>
      col.toLowerCase().includes(templateCol.name.toLowerCase()) ||
      templateCol.name.toLowerCase().includes(col.toLowerCase())
    )
    
    if (matchingColumn) {
      suggestions.push(`Map "${matchingColumn}" to "${templateCol.name}"`)
    }
  })
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    suggestions
  }
}