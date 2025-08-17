import { AppConfig } from '../components/FinanceApp'

interface ProcessorResponse {
  message: string
  updatedData?: any
}

// Call the backend Ollama service
async function callOllamaService(prompt: string): Promise<string> {
  try {
    const response = await fetch('/api/analysis/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt })
    })
    
    if (!response.ok) {
      throw new Error('Failed to get AI response')
    }
    
    const data = await response.json()
    return data.response || 'I apologize, but I encountered an issue processing your request.'
  } catch (error) {
    console.error('Ollama service error:', error)
    return 'I apologize, but I encountered an issue connecting to the AI service. I can still help with basic operations like projecting values and adding rows.'
  }
}

export async function processUserRequest(
  userInput: string, 
  currentData: any, 
  config: AppConfig
): Promise<ProcessorResponse> {
  const input = userInput.toLowerCase()
  
  // Growth projection requests
  if (input.includes('project') || input.includes('growth') || input.includes('populate')) {
    return handleGrowthProjection(userInput, currentData, config)
  }
  
  // Add sub-rows requests
  if (input.includes('add') && (input.includes('sub') || input.includes('under'))) {
    return handleAddSubRows(userInput, currentData, config)
  }
  
  // Time scale changes
  if (input.includes('monthly') || input.includes('quarterly') || input.includes('quarter') || 
      input.includes('annual') || input.includes('yearly') || 
      (input.includes('change') && (input.includes('time') || input.includes('scale') || input.includes('period')))) {
    return handleTimeScaleChange(userInput, currentData, config)
  }
  
  // Suggestions and improvements - use AI
  if (input.includes('suggest') || input.includes('improve') || input.includes('recommend')) {
    return handleAISuggestions(userInput, currentData, config)
  }
  
  // General modifications
  if (input.includes('change') || input.includes('modify') || input.includes('update')) {
    return handleGeneralModification(userInput, currentData, config)
  }
  
  // Use AI for general questions and complex requests
  return handleAIResponse(userInput, currentData, config)
}

function handleGrowthProjection(userInput: string, currentData: any, config: AppConfig): ProcessorResponse {
  const growthMatch = userInput.match(/(\d+(?:\.\d+)?)%?\s*growth/i)
  const growthRate = growthMatch ? parseFloat(growthMatch[1]) / 100 : 0.02 // Default 2%
  
  const periodMatch = userInput.match(/(q[1-4]|quarter\s*[1-4]|month\s*\d+)/gi)
  
  // Clone the current data
  const updatedData = JSON.parse(JSON.stringify(currentData))
  
  // Find the first column with data to use as base
  let baseColumnIndex = -1
  for (let colIndex = 0; colIndex < updatedData.columns.length; colIndex++) {
    const hasData = updatedData.rows.some((row: any) => 
      !row.isCalculated && row.values[colIndex] && row.values[colIndex] > 0
    )
    if (hasData) {
      baseColumnIndex = colIndex
      break
    }
  }
  
  if (baseColumnIndex === -1) {
    return {
      message: "I couldn't find any base data to project from. Please enter some values in the first period, then I can help project the remaining periods."
    }
  }
  
  // Project values for subsequent columns
  let projectedCount = 0
  for (let colIndex = baseColumnIndex + 1; colIndex < updatedData.columns.length; colIndex++) {
    updatedData.rows.forEach((row: any) => {
      if (!row.isCalculated && row.values[baseColumnIndex] > 0) {
        const baseValue = row.values[baseColumnIndex]
        const periodsAhead = colIndex - baseColumnIndex
        row.values[colIndex] = Math.round(baseValue * Math.pow(1 + growthRate, periodsAhead))
        projectedCount++
      }
    })
  }
  
  // Recalculate all calculated rows
  updatedData.rows.forEach((row: any) => {
    if (row.isCalculated) {
      row.values = row.values.map((_: any, colIndex: number) => {
        return calculateRowValue(row, colIndex, updatedData)
      })
    }
  })
  
  const growthPercentage = (growthRate * 100).toFixed(1)
  const projectedPeriods = updatedData.columns.length - baseColumnIndex - 1
  
  return {
    message: `✅ Successfully projected values for ${projectedPeriods} periods using ${growthPercentage}% growth rate.\n\nI've updated all non-calculated rows based on the values in ${updatedData.columns[baseColumnIndex]}. The calculated rows have been automatically recalculated.`,
    updatedData
  }
}

function handleAddSubRows(userInput: string, currentData: any, config: AppConfig): ProcessorResponse {
  const updatedData = JSON.parse(JSON.stringify(currentData))
  
  // Extract the category to add sub-rows to
  const categoryMatch = userInput.match(/under\s+([^,\n]+)/i) || userInput.match(/to\s+([^,\n]+)/i)
  const category = categoryMatch ? categoryMatch[1].trim() : 'Revenue'
  
  // Find the category row
  const categoryRowIndex = updatedData.rows.findIndex((row: any) => 
    row.name.toLowerCase().includes(category.toLowerCase())
  )
  
  if (categoryRowIndex === -1) {
    return {
      message: `I couldn't find a category matching "${category}". Available categories include: ${
        updatedData.rows.map((row: any) => row.name).join(', ')
      }`
    }
  }
  
  // Determine sub-rows to add based on the category
  const subRows = getSubRowsForCategory(category, config, updatedData.columns.length)
  
  // Insert sub-rows after the category row
  updatedData.rows.splice(categoryRowIndex + 1, 0, ...subRows)
  
  return {
    message: `✅ Added ${subRows.length} sub-rows under "${updatedData.rows[categoryRowIndex].name}":\n\n${
      subRows.map(row => `• ${row.name}`).join('\n')
    }\n\nYou can now enter values for these new line items.`,
    updatedData
  }
}

function handleTimeScaleChange(userInput: string, currentData: any, config: AppConfig): ProcessorResponse {
  let newTimeScale = ''
  
  if (userInput.includes('monthly')) {
    newTimeScale = 'Monthly'
  } else if (userInput.includes('quarterly') || userInput.includes('quarter')) {
    newTimeScale = 'Quarterly'
  } else if (userInput.includes('annual') || userInput.includes('yearly')) {
    newTimeScale = 'Annual'
  }
  
  if (!newTimeScale) {
    return {
      message: "I can change the time scale to Monthly, Quarterly, or Annual. Which would you prefer?"
    }
  }
  
  // Generate new columns based on the time scale (including TTM)
  const newColumns = generateTimeColumns(newTimeScale)
  
  // Generate completely new data with the new time scale
  const newConfig = { ...config, timeScale: newTimeScale }
  let updatedData
  
  if (config.statementType === 'income-statement') {
    // Import the formula calculator functions
    const { generateIncomeStatementWithFormulas } = require('./formulaCalculator')
    const rows = generateIncomeStatementWithFormulas(config.industry, config.companySize, newColumns.length - 1)
    updatedData = {
      columns: newColumns,
      rows
    }
  } else {
    // For other statement types, use the general generator
    const { generateFinancialData } = require('./financialDataGenerator')
    updatedData = generateFinancialData(newConfig)
  }
  
  const periodDescription = newTimeScale === 'Monthly' ? 'months' : 
                           newTimeScale === 'Quarterly' ? 'quarters' : 'years'
  
  return {
    message: `✅ **Time Scale Changed to ${newTimeScale}**\n\nThe financial model now displays data across ${newColumns.length - 1} ${periodDescription}:\n${newColumns.slice(1).join(' • ')}\n\n📊 All formulas have been recalculated with realistic ${newTimeScale.toLowerCase()} projections based on your ${config.industry} industry profile.\n\n💡 **Tip**: You can edit any white cells to update projections, and all calculated values will automatically update!`,
    updatedData
  }
}

async function handleAISuggestions(userInput: string, currentData: any, config: AppConfig): Promise<ProcessorResponse> {
  const prompt = `You are a financial modeling expert. Analyze this ${config.statementType.replace('-', ' ')} for a ${config.companySize} ${config.industry} company and provide specific, actionable suggestions for improvement.

Current data structure:
- Statement Type: ${config.statementType}
- Industry: ${config.industry}
- Company Size: ${config.companySize}
- Time Scale: ${config.timeScale}
- Number of line items: ${currentData.rows.length}
- Has calculated fields: ${currentData.rows.some((r: any) => r.isCalculated)}

User request: "${userInput}"

Provide 3-5 specific, actionable suggestions that would improve this financial model. Focus on:
1. Industry-specific metrics and ratios
2. Missing line items that are important for this industry
3. Calculation improvements
4. Data structure enhancements
5. Analysis opportunities

Format your response as a bulleted list with brief explanations.`

  const aiResponse = await callOllamaService(prompt)
  
  return {
    message: `🤖 **AI Analysis & Suggestions:**\n\n${aiResponse}`
  }
}

async function handleAIResponse(userInput: string, currentData: any, config: AppConfig): Promise<ProcessorResponse> {
  const prompt = `You are a financial modeling assistant helping with a ${config.statementType.replace('-', ' ')} for a ${config.companySize} ${config.industry} company.

Current model details:
- Statement Type: ${config.statementType}
- Industry: ${config.industry}
- Company Size: ${config.companySize}
- Time Scale: ${config.timeScale}
- Line items: ${currentData.rows.map((r: any) => r.name).join(', ')}

User request: "${userInput}"

You can help with:
- Projecting values with growth rates
- Adding sub-rows to categories
- Changing time scales
- Modifying calculations
- Financial analysis and insights
- Industry-specific recommendations

Provide a helpful response that either:
1. Explains how to accomplish what they're asking for
2. Provides financial insights related to their request
3. Suggests specific actions they can take

Be conversational and helpful, like a knowledgeable finance colleague.`

  const aiResponse = await callOllamaService(prompt)
  
  return {
    message: aiResponse
  }
}

function handleSuggestions(userInput: string, currentData: any, config: AppConfig): ProcessorResponse {
  const suggestions = []
  
  // Analyze current data for suggestions
  const hasEmptyValues = currentData.rows.some((row: any) => 
    !row.isCalculated && row.values.some((val: number) => val === 0 || val === null)
  )
  
  if (hasEmptyValues) {
    suggestions.push("📊 Fill in missing values to get complete financial projections")
  }
  
  // Check for growth opportunities
  const revenueRow = currentData.rows.find((row: any) => 
    row.name.toLowerCase().includes('revenue')
  )
  
  if (revenueRow && revenueRow.values.length > 1) {
    const growth = ((revenueRow.values[1] - revenueRow.values[0]) / revenueRow.values[0]) * 100
    if (growth > 0) {
      suggestions.push(`📈 Your revenue growth is ${growth.toFixed(1)}% - consider adding more detailed revenue breakdowns`)
    }
  }
  
  // Industry-specific suggestions
  if (config.industry === 'Technology') {
    suggestions.push("💡 Consider adding R&D expenses and customer acquisition costs for tech companies")
  } else if (config.industry === 'Retail') {
    suggestions.push("💡 Consider adding inventory turnover and seasonal adjustments for retail")
  }
  
  // Time scale suggestions
  if (config.timeScale === 'Annual') {
    suggestions.push("📅 Consider switching to quarterly view for more detailed analysis")
  }
  
  if (suggestions.length === 0) {
    suggestions.push("✨ Your financial model looks well-structured! Consider adding scenario analysis or sensitivity testing.")
  }
  
  return {
    message: `Here are my suggestions for improving your ${config.statementType.replace('-', ' ')}:\n\n${
      suggestions.join('\n\n')
    }\n\nWould you like me to help implement any of these suggestions?`
  }
}

function handleGeneralModification(userInput: string, currentData: any, config: AppConfig): ProcessorResponse {
  return {
    message: `I'd be happy to help modify your financial model!\n\nI can help you:\n\n• **Project values**: "Project Q2-Q4 with 3% growth"\n• **Add details**: "Add sub-rows under Operating Expenses"\n• **Change structure**: "Change to monthly periods"\n• **Update calculations**: "Modify the gross profit formula"\n\nWhat specific change would you like to make?`
  }
}

// Helper functions
function calculateRowValue(row: any, colIndex: number, data: any): number {
  if (!row.formula) return 0
  
  if (row.formula.includes('SUM')) {
    // Find rows in the same category that aren't calculated
    const categoryRows = data.rows.filter((r: any) => 
      r.category === row.category && !r.isCalculated
    )
    return categoryRows.reduce((sum: number, r: any) => sum + (r.values[colIndex] || 0), 0)
  }
  
  if (row.formula.includes('-')) {
    const [minuend, subtrahend] = row.formula.split('-').map((s: string) => s.trim())
    const minuendRow = data.rows.find((r: any) => r.name.includes(minuend))
    const subtrahendRow = data.rows.find((r: any) => r.name.includes(subtrahend))
    
    if (minuendRow && subtrahendRow) {
      return (minuendRow.values[colIndex] || 0) - (subtrahendRow.values[colIndex] || 0)
    }
  }
  
  return 0
}

function getSubRowsForCategory(category: string, config: AppConfig, columnCount: number): any[] {
  const cat = category.toLowerCase()
  
  if (cat.includes('revenue')) {
    return [
      {
        name: 'Product Sales',
        category: 'revenue_detail',
        description: 'Revenue from product sales',
        isCalculated: false,
        isTotal: false,
        values: new Array(columnCount).fill(0)
      },
      {
        name: 'Service Revenue',
        category: 'revenue_detail',
        description: 'Revenue from services',
        isCalculated: false,
        isTotal: false,
        values: new Array(columnCount).fill(0)
      },
      {
        name: 'Other Revenue',
        category: 'revenue_detail',
        description: 'Other revenue sources',
        isCalculated: false,
        isTotal: false,
        values: new Array(columnCount).fill(0)
      }
    ]
  }
  
  if (cat.includes('operating') || cat.includes('expense')) {
    return [
      {
        name: 'Personnel Costs',
        category: 'opex_detail',
        description: 'Employee salaries and benefits',
        isCalculated: false,
        isTotal: false,
        values: new Array(columnCount).fill(0)
      },
      {
        name: 'Marketing & Advertising',
        category: 'opex_detail',
        description: 'Marketing and promotional expenses',
        isCalculated: false,
        isTotal: false,
        values: new Array(columnCount).fill(0)
      },
      {
        name: 'Office & Administrative',
        category: 'opex_detail',
        description: 'Office rent, utilities, and admin costs',
        isCalculated: false,
        isTotal: false,
        values: new Array(columnCount).fill(0)
      }
    ]
  }
  
  // Default sub-rows
  return [
    {
      name: `${category} - Detail 1`,
      category: 'detail',
      description: `Detailed breakdown of ${category}`,
      isCalculated: false,
      isTotal: false,
      values: new Array(columnCount).fill(0)
    },
    {
      name: `${category} - Detail 2`,
      category: 'detail',
      description: `Additional ${category} details`,
      isCalculated: false,
      isTotal: false,
      values: new Array(columnCount).fill(0)
    }
  ]
}

function generateTimeColumns(timeScale: string): string[] {
  const currentYear = new Date().getFullYear()
  
  switch (timeScale) {
    case 'Monthly':
      return ['TTM', ...Array.from({ length: 12 }, (_, i) => {
        const month = new Date(currentYear, i).toLocaleDateString('en-US', { month: 'short' })
        return `${month} ${currentYear}`
      })]
    
    case 'Quarterly':
      return ['TTM', `Q1 ${currentYear}`, `Q2 ${currentYear}`, `Q3 ${currentYear}`, `Q4 ${currentYear}`]
    
    case 'Annual':
      return ['TTM', `${currentYear}`, `${currentYear + 1}`, `${currentYear + 2}`, `${currentYear + 3}`]
    
    default:
      return ['TTM', `${currentYear}`, `${currentYear + 1}`, `${currentYear + 2}`]
  }
}