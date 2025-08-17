import { ExportData, ExportResult, JSONExportOptions } from '../../types/export'

export class JSONExporter {
  async export(data: ExportData, options: JSONExportOptions): Promise<ExportResult> {
    try {
      // Create the JSON structure
      const jsonData = this.createJSONStructure(data, options)
      
      // Validate JSON if requested
      if (options.includeValidation) {
        this.validateJSON(jsonData)
      }
      
      // Stringify with formatting options
      const jsonString = JSON.stringify(
        jsonData,
        null,
        options.pretty !== false ? 2 : 0
      )
      
      // Create blob
      const blob = new Blob([jsonString], {
        type: 'application/json;charset=utf-8'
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
        error: error instanceof Error ? error.message : 'JSON export failed'
      }
    }
  }
  
  private createJSONStructure(data: ExportData, options: JSONExportOptions): any {
    const jsonStructure: any = {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      exportOptions: {
        format: 'json',
        includeFormulas: options.includeFormulas,
        includeMetadata: options.includeMetadata,
        pretty: options.pretty
      }
    }
    
    // Add schema if requested
    if (options.includeSchema) {
      jsonStructure.schema = this.generateSchema()
    }
    
    // Add metadata
    if (options.includeMetadata) {
      jsonStructure.metadata = {
        ...data.metadata,
        exportFormat: 'json',
        exportVersion: '1.0.0'
      }
    }
    
    // Add configuration
    jsonStructure.configuration = data.config
    
    // Add financial data
    jsonStructure.financialData = {
      statementType: data.statementType,
      columns: data.columns,
      rows: this.processRows(data.rows, options),
      summary: this.generateSummary(data)
    }
    
    // Add formulas if requested
    if (options.includeFormulas) {
      jsonStructure.formulas = this.extractFormulas(data.rows)
    }
    
    // Add relationships and dependencies
    jsonStructure.relationships = this.extractRelationships(data.rows)
    
    // Add validation results if requested
    if (options.includeValidation) {
      jsonStructure.validation = this.generateValidationResults(data)
    }
    
    return jsonStructure
  }
  
  private processRows(rows: any[], options: JSONExportOptions): any[] {
    return rows.map((row, index) => {
      const processedRow: any = {
        id: `row_${index}`,
        name: row.name,
        values: row.values,
        metadata: {
          isCalculated: row.isCalculated,
          isTotal: row.isTotal,
          category: row.category,
          indent: row.indent,
          hasChildren: row.hasChildren
        }
      }
      
      // Add formula if present and requested
      if (options.includeFormulas && row.formula) {
        processedRow.formula = {
          expression: row.formula,
          description: row.description
        }
      }
      
      // Add description if present
      if (row.description) {
        processedRow.description = row.description
      }
      
      return processedRow
    })
  }
  
  private extractFormulas(rows: any[]): any[] {
    return rows
      .filter(row => row.formula)
      .map((row, index) => ({
        id: `formula_${index}`,
        lineItem: row.name,
        expression: row.formula,
        description: row.description || '',
        category: row.category,
        dependencies: this.extractDependencies(row.formula || '')
      }))
  }
  
  private extractDependencies(formula: string): string[] {
    // Simple dependency extraction - in a real implementation, this would be more sophisticated
    const dependencies: string[] = []
    const matches = formula.match(/\b[A-Za-z][A-Za-z0-9\s]*\b/g)
    
    if (matches) {
      matches.forEach(match => {
        const trimmed = match.trim()
        if (trimmed.length > 2 && !['SUM', 'AVG', 'MAX', 'MIN'].includes(trimmed.toUpperCase())) {
          dependencies.push(trimmed)
        }
      })
    }
    
    return [...new Set(dependencies)] // Remove duplicates
  }
  
  private extractRelationships(rows: any[]): any {
    const relationships = {
      hierarchical: this.extractHierarchicalRelationships(rows),
      calculated: this.extractCalculatedRelationships(rows),
      categorical: this.extractCategoricalRelationships(rows)
    }
    
    return relationships
  }
  
  private extractHierarchicalRelationships(rows: any[]): any[] {
    const relationships: any[] = []
    let currentParent: string | null = null
    
    rows.forEach((row, index) => {
      if (row.hasChildren) {
        currentParent = row.name
      } else if (row.indent && currentParent) {
        relationships.push({
          parent: currentParent,
          child: row.name,
          type: 'hierarchical'
        })
      } else if (!row.indent) {
        currentParent = null
      }
    })
    
    return relationships
  }
  
  private extractCalculatedRelationships(rows: any[]): any[] {
    return rows
      .filter(row => row.isCalculated && row.formula)
      .map(row => ({
        target: row.name,
        dependencies: this.extractDependencies(row.formula || ''),
        type: 'calculated'
      }))
  }
  
  private extractCategoricalRelationships(rows: any[]): any {
    const categories: { [key: string]: string[] } = {}
    
    rows.forEach(row => {
      if (row.category) {
        if (!categories[row.category]) {
          categories[row.category] = []
        }
        categories[row.category].push(row.name)
      }
    })
    
    return categories
  }
  
  private generateSummary(data: ExportData): any {
    const summary: any = {
      totalRows: data.rows.length,
      totalColumns: data.columns.length,
      calculatedRows: data.rows.filter(row => row.isCalculated).length,
      totalRows: data.rows.filter(row => row.isTotal).length,
      categories: [...new Set(data.rows.map(row => row.category).filter(Boolean))],
      hasFormulas: data.rows.some(row => row.formula)
    }
    
    // Add statement-specific summary
    switch (data.statementType) {
      case 'income-statement':
        summary.keyMetrics = this.extractIncomeStatementSummary(data.rows)
        break
      case 'balance-sheet':
        summary.keyMetrics = this.extractBalanceSheetSummary(data.rows)
        break
      case 'cash-flow-statement':
        summary.keyMetrics = this.extractCashFlowSummary(data.rows)
        break
      case 'saas-business-model':
        summary.keyMetrics = this.extractSaasSummary(data.rows)
        break
    }
    
    return summary
  }
  
  private extractIncomeStatementSummary(rows: any[]): any {
    const totalRevenue = this.findRowValue(rows, 'total revenue')
    const netIncome = this.findRowValue(rows, 'net income')
    const grossProfit = this.findRowValue(rows, 'gross profit')
    
    return {
      totalRevenue,
      netIncome,
      grossProfit,
      netMargin: totalRevenue ? (netIncome / totalRevenue * 100).toFixed(2) + '%' : null
    }
  }
  
  private extractSaasSummary(rows: any[]): any {
    const mrr = this.findRowValue(rows, 'mrr')
    const arr = this.findRowValue(rows, 'arr')
    const endingCustomers = this.findRowValue(rows, 'ending customers')
    
    return {
      mrr,
      arr,
      endingCustomers,
      avgRevenuePerCustomer: endingCustomers ? (mrr / endingCustomers).toFixed(2) : null
    }
  }
  
  private extractBalanceSheetSummary(rows: any[]): any {
    const totalAssets = this.findRowValue(rows, 'total assets')
    const totalLiabilities = this.findRowValue(rows, 'total liabilities')
    const totalEquity = this.findRowValue(rows, 'total equity')
    
    return {
      totalAssets,
      totalLiabilities,
      totalEquity,
      debtToEquityRatio: totalEquity ? (totalLiabilities / totalEquity).toFixed(2) : null
    }
  }
  
  private extractCashFlowSummary(rows: any[]): any {
    const operatingCashFlow = this.findRowValue(rows, 'operating cash flow')
    const endingCash = this.findRowValue(rows, 'ending cash')
    
    return {
      operatingCashFlow,
      endingCash
    }
  }
  
  private findRowValue(rows: any[], searchTerm: string): number | null {
    const row = rows.find(r => r.name.toLowerCase().includes(searchTerm.toLowerCase()))
    if (row && row.values && row.values.length > 0) {
      const lastValue = row.values[row.values.length - 1]
      return typeof lastValue === 'number' ? lastValue : null
    }
    return null
  }
  
  private generateValidationResults(data: ExportData): any {
    const validation: any = {
      isValid: true,
      errors: [],
      warnings: [],
      checks: []
    }
    
    // Basic data validation
    if (data.rows.length === 0) {
      validation.errors.push('No data rows found')
      validation.isValid = false
    }
    
    if (data.columns.length === 0) {
      validation.errors.push('No columns defined')
      validation.isValid = false
    }
    
    // Formula validation
    data.rows.forEach((row, index) => {
      if (row.formula) {
        try {
          // Basic formula syntax check
          if (!row.formula.includes('=') && !row.formula.includes('+') && !row.formula.includes('-')) {
            validation.warnings.push(`Row ${index + 1} (${row.name}): Formula may be incomplete`)
          }
        } catch (error) {
          validation.errors.push(`Row ${index + 1} (${row.name}): Invalid formula`)
          validation.isValid = false
        }
      }
    })
    
    // Statement-specific validation
    switch (data.statementType) {
      case 'balance-sheet':
        this.validateBalanceSheet(data, validation)
        break
      case 'cash-flow-statement':
        this.validateCashFlow(data, validation)
        break
      case 'saas-business-model':
        this.validateSaasModel(data, validation)
        break
    }
    
    validation.checks.push({
      name: 'Data Completeness',
      passed: data.rows.length > 0 && data.columns.length > 0,
      message: `${data.rows.length} rows, ${data.columns.length} columns`
    })
    
    return validation
  }
  
  private validateBalanceSheet(data: ExportData, validation: any): void {
    const totalAssets = this.findRowValue(data.rows, 'total assets')
    const totalLiabilities = this.findRowValue(data.rows, 'total liabilities')
    const totalEquity = this.findRowValue(data.rows, 'total equity')
    
    if (totalAssets !== null && totalLiabilities !== null && totalEquity !== null) {
      const difference = Math.abs(totalAssets - (totalLiabilities + totalEquity))
      if (difference > 0.01) {
        validation.errors.push(`Balance sheet does not balance: Assets (${totalAssets}) ≠ Liabilities + Equity (${totalLiabilities + totalEquity})`)
        validation.isValid = false
      } else {
        validation.checks.push({
          name: 'Balance Sheet Equation',
          passed: true,
          message: 'Assets = Liabilities + Equity'
        })
      }
    }
  }
  
  private validateCashFlow(data: ExportData, validation: any): void {
    const operatingCF = this.findRowValue(data.rows, 'operating cash flow')
    const investingCF = this.findRowValue(data.rows, 'investing cash flow')
    const financingCF = this.findRowValue(data.rows, 'financing cash flow')
    const netChange = this.findRowValue(data.rows, 'net change in cash')
    
    if (operatingCF !== null && investingCF !== null && financingCF !== null && netChange !== null) {
      const calculatedChange = operatingCF + investingCF + financingCF
      const difference = Math.abs(calculatedChange - netChange)
      
      if (difference > 0.01) {
        validation.warnings.push(`Cash flow calculation may be incorrect: ${calculatedChange} vs ${netChange}`)
      } else {
        validation.checks.push({
          name: 'Cash Flow Calculation',
          passed: true,
          message: 'Operating + Investing + Financing = Net Change'
        })
      }
    }
  }
  
  private validateSaasModel(data: ExportData, validation: any): void {
    const startingCustomers = this.findRowValue(data.rows, 'starting customers')
    const newCustomers = this.findRowValue(data.rows, 'new customers')
    const churnedCustomers = this.findRowValue(data.rows, 'churned customers')
    const endingCustomers = this.findRowValue(data.rows, 'ending customers')
    
    if (startingCustomers !== null && newCustomers !== null && churnedCustomers !== null && endingCustomers !== null) {
      const calculatedEnding = startingCustomers + newCustomers - churnedCustomers
      const difference = Math.abs(calculatedEnding - endingCustomers)
      
      if (difference > 0.01) {
        validation.errors.push(`Customer calculation incorrect: ${startingCustomers} + ${newCustomers} - ${churnedCustomers} ≠ ${endingCustomers}`)
        validation.isValid = false
      } else {
        validation.checks.push({
          name: 'Customer Math',
          passed: true,
          message: 'Starting + New - Churned = Ending'
        })
      }
    }
    
    // MRR validation
    const mrr = this.findRowValue(data.rows, 'mrr')
    const avgPrice = this.findRowValue(data.rows, 'average subscription price')
    
    if (mrr !== null && avgPrice !== null && endingCustomers !== null) {
      const calculatedMRR = endingCustomers * avgPrice
      const difference = Math.abs(calculatedMRR - mrr)
      
      if (difference > 0.01) {
        validation.warnings.push(`MRR calculation may be incorrect: ${endingCustomers} × ${avgPrice} ≠ ${mrr}`)
      }
    }
  }
  
  private generateSchema(): any {
    return {
      $schema: 'http://json-schema.org/draft-07/schema#',
      title: 'Financial Model Export',
      type: 'object',
      properties: {
        version: { type: 'string' },
        exportedAt: { type: 'string', format: 'date-time' },
        metadata: {
          type: 'object',
          properties: {
            generatedAt: { type: 'string', format: 'date-time' },
            statementType: { type: 'string' },
            timeScale: { type: 'string' },
            industry: { type: 'string' },
            currency: { type: 'string' }
          }
        },
        financialData: {
          type: 'object',
          properties: {
            statementType: { type: 'string' },
            columns: { type: 'array', items: { type: 'string' } },
            rows: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  name: { type: 'string' },
                  values: { type: 'array', items: { type: 'number' } },
                  metadata: {
                    type: 'object',
                    properties: {
                      isCalculated: { type: 'boolean' },
                      isTotal: { type: 'boolean' },
                      category: { type: 'string' }
                    }
                  }
                }
              }
            }
          }
        }
      },
      required: ['version', 'exportedAt', 'financialData']
    }
  }
  
  private validateJSON(jsonData: any): void {
    // Basic JSON validation
    if (!jsonData.version) {
      throw new Error('Missing version in JSON export')
    }
    
    if (!jsonData.financialData) {
      throw new Error('Missing financial data in JSON export')
    }
    
    if (!jsonData.financialData.rows || !Array.isArray(jsonData.financialData.rows)) {
      throw new Error('Invalid or missing rows in financial data')
    }
    
    if (!jsonData.financialData.columns || !Array.isArray(jsonData.financialData.columns)) {
      throw new Error('Invalid or missing columns in financial data')
    }
  }
}