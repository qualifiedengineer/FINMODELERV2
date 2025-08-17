/**
 * Streamlined Grid Generator Service
 * 
 * Uses a simplified approach with direct JSON output from LLM
 * Based on the improved implementation approach with strict schema validation
 */

import { OllamaService } from './OllamaService'

export interface GridColumn {
  id: string
  label: string
  type: 'period' | 'lineItem'
}

export interface GridRow {
  id: string
  label: string
  depth: number
  isCategory: boolean
  readOnly: boolean
  includeInAggregation: boolean
  formula: string | null
  values: (number | null)[]
}

export interface GridSchema {
  columns: string[]
  rows: GridRow[]
}

export interface GenerationRequest {
  statementType: string
  periods: string[]
  industry?: string
  complexity?: 'basic' | 'intermediate' | 'advanced'
  context?: any
}

export interface GenerationResult {
  success: boolean
  grid: GridSchema
  processingTime: number
  confidence: number
  warnings: string[]
  fallbackUsed: boolean
}

export class StreamlinedGridGeneratorService {
  private ollamaService: OllamaService

  constructor(ollamaService: OllamaService) {
    this.ollamaService = ollamaService
  }

  /**
   * Generate a financial grid using the streamlined approach
   */
  async generateGrid(request: GenerationRequest): Promise<GenerationResult> {
    const startTime = Date.now()
    
    try {
      console.log('🚀 Generating streamlined grid:', request.statementType)
      
      // Create the streamlined prompt
      const prompt = this.createStreamlinedPrompt(request)
      
      // Get AI response
      const aiResponse = await this.ollamaService.generateResponse(prompt)
      
      // Parse and validate the response
      const grid = this.parseAndValidateResponse(aiResponse, request.periods)
      
      const processingTime = Date.now() - startTime
      
      return {
        success: true,
        grid,
        processingTime,
        confidence: 0.9,
        warnings: [],
        fallbackUsed: false
      }
      
    } catch (error) {
      console.error('Streamlined grid generation failed:', error)
      
      // Use fallback generation
      const fallbackGrid = this.generateFallbackGrid(request)
      const processingTime = Date.now() - startTime
      
      return {
        success: true,
        grid: fallbackGrid,
        processingTime,
        confidence: 0.6,
        warnings: ['AI generation failed, using fallback structure'],
        fallbackUsed: true
      }
    }
  }

  /**
   * Create the streamlined prompt based on your specification
   */
  private createStreamlinedPrompt(request: GenerationRequest): string {
    const { statementType, periods, industry, complexity } = request
    
    return `You are a financial modeling assistant. When given a statement type, a list of time periods, and context, produce a strictly validated JSON object that can be ingested by a React-style grid.

STATEMENT TYPE: ${statementType}
PERIODS: ${JSON.stringify(periods)}
INDUSTRY: ${industry || 'general'}
COMPLEXITY: ${complexity || 'intermediate'}

Output schema:
{
  "columns": [<string>…],           // the periods in order  
  "rows": [                         // flat list; parents precede children  
    {
      "id": <string>,               // snake_case unique row key  
      "label": <string>,            // human-readable name  
      "depth": <integer>,           // 0 = top-level, +1 per nesting  
      "isCategory": <boolean>,      // grouping row if true  
      "readOnly": <boolean>,        // non-editable if driven by formula  
      "includeInAggregation": <boolean>, // include value in parent subtotal  
      "formula": <string|null>,     // string expression or null  
      "values": [<number|null>]     // one entry per column; null for category rows  
    },…
  ]
}

Rules:
- Use \`depth\` to represent hierarchy. Children rows must follow their parent.  
- Mark grouping rows with \`isCategory: true\` and leave their \`values\` as \`[null,…]\`.  
- Editable input rows: \`formula: null\`, \`readOnly: false\`, and \`includeInAggregation: false\` if you don't want them summed.  
- Formula rows: reference other rows by their \`id\` (e.g. \`"headcount * salary_rate"\` or \`"sum(children)"\`), set \`readOnly: true\`, and choose \`includeInAggregation\` appropriately.  
- Values arrays must align exactly with the \`columns\` array length.  
- Do not emit any extra text—return only the JSON.

For ${statementType} in ${industry || 'general'} industry, create appropriate line items with realistic sample values.

${this.getStatementTypeGuidance(statementType, industry)}

Return only valid JSON with no additional text:`
  }

  /**
   * Get specific guidance for different statement types
   */
  private getStatementTypeGuidance(statementType: string, industry?: string): string {
    const guidance: Record<string, string> = {
      'break-even-analysis': `
Include these key sections:
- Fixed Costs (rent, salaries, insurance, etc.)
- Variable Costs (materials per unit, labor per unit, etc.)
- Revenue (price per unit, units sold)
- Break-even Calculations (contribution margin, break-even point)`,

      'profitability-analysis': `
Include these key sections:
- Revenue (product sales, service revenue, other income)
- Cost of Goods Sold (materials, labor, overhead)
- Operating Expenses (SG&A, R&D, marketing)
- Profitability Metrics (gross profit, operating profit, net profit)`,

      'cash-flow-forecast': `
Include these key sections:
- Operating Activities (net income, depreciation, working capital changes)
- Investing Activities (capex, acquisitions, asset sales)
- Financing Activities (debt, equity, dividends)
- Cash Flow Summary (beginning cash, net change, ending cash)`,

      'resource-planning': `
Include these key sections:
- Personnel Costs (headcount by department, salary rates, total payroll)
- Infrastructure Costs (facilities, equipment, technology)
- Operational Costs (supplies, utilities, services)
- Total Resource Costs`
    }

    return guidance[statementType] || 'Create appropriate financial line items for this statement type.'
  }

  /**
   * Parse and validate the AI response
   */
  private parseAndValidateResponse(response: string, expectedPeriods: string[]): GridSchema {
    try {
      // Clean the response - remove any markdown or extra text
      let cleanResponse = response.trim()
      
      // Find JSON content
      const jsonStart = cleanResponse.indexOf('{')
      const jsonEnd = cleanResponse.lastIndexOf('}') + 1
      
      if (jsonStart === -1 || jsonEnd === 0) {
        throw new Error('No JSON found in response')
      }
      
      cleanResponse = cleanResponse.substring(jsonStart, jsonEnd)
      
      // Parse JSON
      const parsed = JSON.parse(cleanResponse)
      
      // Validate schema
      this.validateGridSchema(parsed, expectedPeriods)
      
      return parsed as GridSchema
      
    } catch (error) {
      console.error('Failed to parse AI response:', error)
      console.error('Raw response:', response)
      throw new Error(`Invalid AI response: ${error}`)
    }
  }

  /**
   * Validate the grid schema
   */
  private validateGridSchema(grid: any, expectedPeriods: string[]): void {
    if (!grid.columns || !Array.isArray(grid.columns)) {
      throw new Error('Missing or invalid columns array')
    }
    
    if (!grid.rows || !Array.isArray(grid.rows)) {
      throw new Error('Missing or invalid rows array')
    }
    
    // Validate columns match expected periods
    if (grid.columns.length !== expectedPeriods.length) {
      console.warn(`Column count mismatch: expected ${expectedPeriods.length}, got ${grid.columns.length}`)
    }
    
    // Validate each row
    for (let i = 0; i < grid.rows.length; i++) {
      const row = grid.rows[i]
      
      if (!row.id || typeof row.id !== 'string') {
        throw new Error(`Row ${i}: missing or invalid id`)
      }
      
      if (!row.label || typeof row.label !== 'string') {
        throw new Error(`Row ${i}: missing or invalid label`)
      }
      
      if (typeof row.depth !== 'number' || row.depth < 0) {
        throw new Error(`Row ${i}: invalid depth`)
      }
      
      if (typeof row.isCategory !== 'boolean') {
        throw new Error(`Row ${i}: invalid isCategory`)
      }
      
      if (typeof row.readOnly !== 'boolean') {
        throw new Error(`Row ${i}: invalid readOnly`)
      }
      
      if (typeof row.includeInAggregation !== 'boolean') {
        throw new Error(`Row ${i}: invalid includeInAggregation`)
      }
      
      if (row.formula !== null && typeof row.formula !== 'string') {
        throw new Error(`Row ${i}: invalid formula`)
      }
      
      if (!Array.isArray(row.values)) {
        throw new Error(`Row ${i}: missing or invalid values array`)
      }
      
      if (row.values.length !== grid.columns.length) {
        throw new Error(`Row ${i}: values array length mismatch`)
      }
    }
  }

  /**
   * Generate fallback grid when AI fails
   */
  private generateFallbackGrid(request: GenerationRequest): GridSchema {
    const { statementType, periods } = request
    
    console.log('Generating fallback grid for:', statementType)
    
    // Create basic structure based on statement type
    switch (statementType.toLowerCase()) {
      case 'break-even-analysis':
        return this.createBreakEvenFallback(periods)
      
      case 'profitability-analysis':
        return this.createProfitabilityFallback(periods)
      
      case 'cash-flow-forecast':
        return this.createCashFlowFallback(periods)
      
      default:
        return this.createGenericFallback(periods)
    }
  }

  /**
   * Create break-even analysis fallback
   */
  private createBreakEvenFallback(periods: string[]): GridSchema {
    const nullValues = new Array(periods.length).fill(null)
    const sampleValues = [10000, 12000, 15000, 18000, 20000].slice(0, periods.length)
    
    return {
      columns: periods,
      rows: [
        {
          id: 'fixed_costs',
          label: 'Fixed Costs',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
        },
        {
          id: 'rent',
          label: 'Rent & Utilities',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: sampleValues
        },
        {
          id: 'variable_costs',
          label: 'Variable Costs',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
        },
        {
          id: 'materials_per_unit',
          label: 'Materials per Unit',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [5, 5, 5, 5, 5].slice(0, periods.length)
        },
        {
          id: 'break_even_point',
          label: 'Break-Even Point (Units)',
          depth: 0,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'rent / (price_per_unit - materials_per_unit)',
          values: [2000, 2400, 3000, 3600, 4000].slice(0, periods.length)
        }
      ]
    }
  }

  /**
   * Create profitability analysis fallback
   */
  private createProfitabilityFallback(periods: string[]): GridSchema {
    const nullValues = new Array(periods.length).fill(null)
    
    return {
      columns: periods,
      rows: [
        {
          id: 'revenue',
          label: 'Revenue',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
        },
        {
          id: 'total_revenue',
          label: 'Total Revenue',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [100000, 120000, 150000, 180000, 200000].slice(0, periods.length)
        },
        {
          id: 'expenses',
          label: 'Expenses',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
        },
        {
          id: 'total_expenses',
          label: 'Total Expenses',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [60000, 72000, 90000, 108000, 120000].slice(0, periods.length)
        },
        {
          id: 'net_profit',
          label: 'Net Profit',
          depth: 0,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'total_revenue - total_expenses',
          values: [40000, 48000, 60000, 72000, 80000].slice(0, periods.length)
        }
      ]
    }
  }

  /**
   * Create cash flow forecast fallback
   */
  private createCashFlowFallback(periods: string[]): GridSchema {
    const nullValues = new Array(periods.length).fill(null)
    
    return {
      columns: periods,
      rows: [
        {
          id: 'operating_activities',
          label: 'Operating Activities',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: nullValues
        },
        {
          id: 'net_income',
          label: 'Net Income',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [25000, 30000, 35000, 40000, 45000].slice(0, periods.length)
        },
        {
          id: 'operating_cash_flow',
          label: 'Operating Cash Flow',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'sum(children)',
          values: [25000, 30000, 35000, 40000, 45000].slice(0, periods.length)
        }
      ]
    }
  }

  /**
   * Create generic fallback
   */
  private createGenericFallback(periods: string[]): GridSchema {
    return {
      columns: periods,
      rows: [
        {
          id: 'line_item_1',
          label: 'Sample Line Item',
          depth: 0,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: new Array(periods.length).fill(0)
        }
      ]
    }
  }
}