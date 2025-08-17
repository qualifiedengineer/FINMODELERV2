import { FieldCategory, FieldCategorizationResult, FieldType } from '../types/import-export'

/**
 * Categorizes a field based on its name and type
 */
export function categorizeField(
  columnName: string, 
  fieldType: FieldType, 
  sampleValues: any[]
): FieldCategorizationResult {
  const name = columnName.toLowerCase().trim()
  
  // Define categorization rules with confidence scores
  const categoryRules: Array<{
    category: FieldCategory
    patterns: RegExp[]
    types: FieldType[]
    confidence: number
    reasoning: string
  }> = [
    // Revenue fields
    {
      category: 'revenue',
      patterns: [
        /revenue|sales|income|turnover|receipts|earnings|gross.*sales/,
        /net.*sales|total.*revenue|operating.*revenue/,
        /subscription|recurring|service.*revenue/
      ],
      types: ['currency', 'decimal', 'integer'],
      confidence: 0.9,
      reasoning: 'Column name indicates revenue/sales data'
    },
    
    // Cost fields
    {
      category: 'cost',
      patterns: [
        /cost.*goods|cogs|cost.*sales|cost.*revenue/,
        /direct.*cost|variable.*cost|product.*cost/,
        /material.*cost|labor.*cost|manufacturing.*cost/
      ],
      types: ['currency', 'decimal', 'integer'],
      confidence: 0.9,
      reasoning: 'Column name indicates cost of goods/services'
    },
    
    // Expense fields
    {
      category: 'expense',
      patterns: [
        /expense|expenditure|cost(?!.*goods)|spending/,
        /operating.*expense|admin|administrative|marketing/,
        /salary|wage|rent|utilities|insurance|depreciation/,
        /r&d|research|development|legal|professional/
      ],
      types: ['currency', 'decimal', 'integer'],
      confidence: 0.85,
      reasoning: 'Column name indicates operating expenses'
    },
    
    // Asset fields
    {
      category: 'asset',
      patterns: [
        /asset|cash|inventory|receivable|equipment/,
        /property|building|land|investment|securities/,
        /current.*asset|fixed.*asset|total.*asset/
      ],
      types: ['currency', 'decimal', 'integer'],
      confidence: 0.85,
      reasoning: 'Column name indicates asset accounts'
    },
    
    // Liability fields
    {
      category: 'liability',
      patterns: [
        /liability|payable|debt|loan|mortgage|credit/,
        /current.*liability|long.*term.*liability|total.*liability/,
        /accrued|deferred|notes.*payable/
      ],
      types: ['currency', 'decimal', 'integer'],
      confidence: 0.85,
      reasoning: 'Column name indicates liability accounts'
    },
    
    // Equity fields
    {
      category: 'equity',
      patterns: [
        /equity|capital|retained.*earnings|stockholder/,
        /shareholder|owner.*equity|paid.*in.*capital/,
        /common.*stock|preferred.*stock/
      ],
      types: ['currency', 'decimal', 'integer'],
      confidence: 0.85,
      reasoning: 'Column name indicates equity accounts'
    },
    
    // Cash flow - Operating
    {
      category: 'cash_flow_operating',
      patterns: [
        /operating.*cash|cash.*operation|working.*capital/,
        /depreciation|amortization|accounts.*receivable.*change/,
        /accounts.*payable.*change|inventory.*change/
      ],
      types: ['currency', 'decimal', 'integer'],
      confidence: 0.8,
      reasoning: 'Column name indicates operating cash flow items'
    },
    
    // Cash flow - Investing
    {
      category: 'cash_flow_investing',
      patterns: [
        /investing.*cash|cash.*investing|capital.*expenditure|capex/,
        /purchase.*equipment|sale.*asset|investment.*purchase/,
        /acquisition|disposal/
      ],
      types: ['currency', 'decimal', 'integer'],
      confidence: 0.8,
      reasoning: 'Column name indicates investing cash flow items'
    },
    
    // Cash flow - Financing
    {
      category: 'cash_flow_financing',
      patterns: [
        /financing.*cash|cash.*financing|debt.*issuance/,
        /loan.*proceeds|debt.*repayment|dividend.*paid/,
        /stock.*issuance|share.*repurchase/
      ],
      types: ['currency', 'decimal', 'integer'],
      confidence: 0.8,
      reasoning: 'Column name indicates financing cash flow items'
    },
    
    // Transaction date
    {
      category: 'transaction_date',
      patterns: [
        /date|time|period|year|month|quarter/,
        /transaction.*date|posting.*date|effective.*date/,
        /as.*of|period.*ending/
      ],
      types: ['date', 'text'],
      confidence: 0.9,
      reasoning: 'Column name and type indicate date/time information'
    },
    
    // Identifier
    {
      category: 'identifier',
      patterns: [
        /id|identifier|code|number|ref|reference/,
        /account.*number|transaction.*id|invoice.*number/,
        /customer.*id|vendor.*id|employee.*id/
      ],
      types: ['text', 'integer'],
      confidence: 0.8,
      reasoning: 'Column name indicates identifier or reference data'
    },
    
    // Description
    {
      category: 'description',
      patterns: [
        /description|name|title|label|comment|note/,
        /memo|remarks|details|explanation/,
        /account.*name|line.*item|category/
      ],
      types: ['text'],
      confidence: 0.8,
      reasoning: 'Column name indicates descriptive text data'
    }
  ]
  
  // Find the best matching category
  let bestMatch: FieldCategorizationResult = {
    category: 'other',
    confidence: 0.1,
    reasoning: 'No specific pattern matched'
  }
  
  for (const rule of categoryRules) {
    // Check if field type matches
    if (!rule.types.includes(fieldType)) {
      continue
    }
    
    // Check if any pattern matches
    const patternMatch = rule.patterns.some(pattern => pattern.test(name))
    
    if (patternMatch && rule.confidence > bestMatch.confidence) {
      bestMatch = {
        category: rule.category,
        confidence: rule.confidence,
        reasoning: rule.reasoning,
        suggestedMapping: generateSuggestedMapping(rule.category, columnName)
      }
    }
  }
  
  // Apply additional heuristics based on sample values
  if (bestMatch.confidence < 0.7) {
    const valueBasedResult = categorizeByValues(sampleValues, fieldType)
    if (valueBasedResult.confidence > bestMatch.confidence) {
      bestMatch = valueBasedResult
    }
  }
  
  return bestMatch
}

/**
 * Categorizes field based on sample values
 */
function categorizeByValues(sampleValues: any[], fieldType: FieldType): FieldCategorizationResult {
  if (fieldType === 'currency' || fieldType === 'decimal') {
    const numericValues = sampleValues
      .map(v => typeof v === 'number' ? v : parseFloat(String(v).replace(/[$,]/g, '')))
      .filter(v => !isNaN(v))
    
    if (numericValues.length === 0) {
      return { category: 'other', confidence: 0.1, reasoning: 'No valid numeric values' }
    }
    
    const avgValue = numericValues.reduce((sum, val) => sum + Math.abs(val), 0) / numericValues.length
    const hasNegatives = numericValues.some(v => v < 0)
    
    // Large positive values might be revenue or assets
    if (avgValue > 10000 && !hasNegatives) {
      return {
        category: 'revenue',
        confidence: 0.6,
        reasoning: 'Large positive values suggest revenue or asset data'
      }
    }
    
    // Mix of positive and negative values might be cash flow
    if (hasNegatives && numericValues.some(v => v > 0)) {
      return {
        category: 'cash_flow_operating',
        confidence: 0.5,
        reasoning: 'Mix of positive and negative values suggests cash flow data'
      }
    }
  }
  
  return { category: 'other', confidence: 0.1, reasoning: 'Unable to categorize based on values' }
}

/**
 * Generates a suggested mapping for the financial model
 */
function generateSuggestedMapping(category: FieldCategory, columnName: string): string {
  const mappings: Record<FieldCategory, string[]> = {
    revenue: ['Total Revenue', 'Net Sales', 'Operating Revenue'],
    cost: ['Cost of Goods Sold', 'Direct Costs', 'Cost of Revenue'],
    expense: ['Operating Expenses', 'Administrative Expenses', 'Marketing Expenses'],
    asset: ['Total Assets', 'Current Assets', 'Cash and Cash Equivalents'],
    liability: ['Total Liabilities', 'Current Liabilities', 'Accounts Payable'],
    equity: ['Total Equity', 'Retained Earnings', 'Stockholders Equity'],
    cash_flow_operating: ['Net Cash from Operating Activities', 'Operating Cash Flow'],
    cash_flow_investing: ['Net Cash from Investing Activities', 'Capital Expenditures'],
    cash_flow_financing: ['Net Cash from Financing Activities', 'Debt Proceeds'],
    transaction_date: ['Period', 'Date', 'Time Period'],
    identifier: ['Account ID', 'Transaction ID', 'Reference'],
    description: ['Account Name', 'Description', 'Line Item'],
    other: ['Other', 'Miscellaneous']
  }
  
  const suggestions = mappings[category] || ['Other']
  
  // Try to find the best match based on column name similarity
  const name = columnName.toLowerCase()
  const bestMatch = suggestions.find(suggestion => 
    suggestion.toLowerCase().includes(name) || name.includes(suggestion.toLowerCase())
  )
  
  return bestMatch || suggestions[0]
}

/**
 * Gets all available field categories with descriptions
 */
export function getFieldCategories(): Array<{
  category: FieldCategory
  label: string
  description: string
  examples: string[]
}> {
  return [
    {
      category: 'revenue',
      label: 'Revenue',
      description: 'Income from sales and services',
      examples: ['Total Revenue', 'Net Sales', 'Service Revenue']
    },
    {
      category: 'cost',
      label: 'Cost of Goods/Services',
      description: 'Direct costs associated with producing goods or services',
      examples: ['Cost of Goods Sold', 'Direct Materials', 'Direct Labor']
    },
    {
      category: 'expense',
      label: 'Operating Expenses',
      description: 'Costs incurred in normal business operations',
      examples: ['Salaries', 'Rent', 'Marketing', 'Administrative']
    },
    {
      category: 'asset',
      label: 'Assets',
      description: 'Resources owned by the company',
      examples: ['Cash', 'Inventory', 'Equipment', 'Accounts Receivable']
    },
    {
      category: 'liability',
      label: 'Liabilities',
      description: 'Debts and obligations owed by the company',
      examples: ['Accounts Payable', 'Loans', 'Accrued Expenses']
    },
    {
      category: 'equity',
      label: 'Equity',
      description: 'Owner\'s stake in the company',
      examples: ['Common Stock', 'Retained Earnings', 'Paid-in Capital']
    },
    {
      category: 'cash_flow_operating',
      label: 'Operating Cash Flow',
      description: 'Cash flows from core business operations',
      examples: ['Net Income', 'Depreciation', 'Working Capital Changes']
    },
    {
      category: 'cash_flow_investing',
      label: 'Investing Cash Flow',
      description: 'Cash flows from investment activities',
      examples: ['Capital Expenditures', 'Asset Sales', 'Investments']
    },
    {
      category: 'cash_flow_financing',
      label: 'Financing Cash Flow',
      description: 'Cash flows from financing activities',
      examples: ['Debt Issuance', 'Dividend Payments', 'Stock Repurchases']
    },
    {
      category: 'transaction_date',
      label: 'Date/Time',
      description: 'Date and time information',
      examples: ['Transaction Date', 'Period Ending', 'As of Date']
    },
    {
      category: 'identifier',
      label: 'Identifier',
      description: 'Unique identifiers and reference codes',
      examples: ['Account ID', 'Transaction ID', 'Reference Number']
    },
    {
      category: 'description',
      label: 'Description',
      description: 'Descriptive text and labels',
      examples: ['Account Name', 'Description', 'Comments']
    },
    {
      category: 'other',
      label: 'Other',
      description: 'Fields that don\'t fit other categories',
      examples: ['Miscellaneous', 'Custom Fields']
    }
  ]
}