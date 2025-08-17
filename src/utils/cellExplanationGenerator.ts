import { AppConfig } from '../components/FinanceApp'

interface SelectedCell {
  rowIndex: number
  colIndex: number
  rowData: any
  columnName: string
  value: number
}

interface SelectedRange {
  startRow: number
  endRow: number
  startCol: number
  endCol: number
  cells: SelectedCell[]
}

interface ExplanationResult {
  explanation: string
  insights: string[]
}

export async function generateCellExplanation(
  selectedCell: SelectedCell | null,
  selectedRange: SelectedRange | null,
  config: AppConfig
): Promise<ExplanationResult> {
  try {
    // Try to get AI-powered explanation first
    const aiExplanation = await getAIExplanation(selectedCell, selectedRange, config)
    if (aiExplanation) {
      return aiExplanation
    }
  } catch (error) {
    console.log('AI explanation unavailable, using fallback')
  }

  // Fallback to local explanation
  return getLocalExplanation(selectedCell, selectedRange, config)
}

async function getAIExplanation(
  selectedCell: SelectedCell | null,
  selectedRange: SelectedRange | null,
  config: AppConfig
): Promise<ExplanationResult | null> {
  try {
    const prompt = buildExplanationPrompt(selectedCell, selectedRange, config)
    
    const response = await fetch('/api/analysis/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'mistral:7b',
        prompt: prompt,
        stream: false,
        options: {
          temperature: 0.3, // Lower temperature for more factual responses
          top_p: 0.9,
          max_tokens: 400
        }
      })
    })

    if (!response.ok) {
      throw new Error('AI service unavailable')
    }

    const data = await response.json()
    return parseAIResponse(data.response)
  } catch (error) {
    console.error('AI explanation error:', error)
    return null
  }
}

function buildExplanationPrompt(
  selectedCell: SelectedCell | null,
  selectedRange: SelectedRange | null,
  config: AppConfig
): string {
  if (selectedCell) {
    const { rowData, columnName, value } = selectedCell
    
    return `You are a financial analyst explaining a specific cell in a ${config.statementType.replace('-', ' ')} for a ${config.industry} company (${config.companySize}).

Cell Details:
- Line Item: ${rowData.name}
- Period: ${columnName}
- Value: $${value.toLocaleString()}
- Is Calculated: ${rowData.isCalculated}
- Formula: ${rowData.formula || 'N/A'}
- Description: ${rowData.description || 'N/A'}

Please provide:
1. A clear explanation of what this value represents
2. How it's calculated (if applicable)
3. Why it's important for ${config.industry} companies
4. 2-3 key insights about this metric

Format your response as:
EXPLANATION: [detailed explanation]
INSIGHTS: [insight 1] | [insight 2] | [insight 3]

Keep explanations professional but accessible to entry-level finance professionals.`
  }
  
  if (selectedRange) {
    const totalValue = selectedRange.cells.reduce((sum, cell) => sum + (cell.value || 0), 0)
    const cellCount = selectedRange.cells.length
    const lineItems = [...new Set(selectedRange.cells.map(cell => cell.rowData.name))]
    
    return `You are a financial analyst explaining a selected range of cells in a ${config.statementType.replace('-', ' ')} for a ${config.industry} company (${config.companySize}).

Range Details:
- Number of cells: ${cellCount}
- Total value: $${totalValue.toLocaleString()}
- Line items included: ${lineItems.join(', ')}
- Time periods: ${selectedRange.cells[0]?.columnName} to ${selectedRange.cells[selectedRange.cells.length - 1]?.columnName}

Please provide:
1. An analysis of this data range
2. What trends or patterns are visible
3. How these values relate to each other
4. 2-3 key insights about this selection

Format your response as:
EXPLANATION: [detailed explanation]
INSIGHTS: [insight 1] | [insight 2] | [insight 3]

Keep explanations professional but accessible to entry-level finance professionals.`
  }
  
  return ''
}

function parseAIResponse(response: string): ExplanationResult {
  const lines = response.split('\n')
  let explanation = ''
  let insights: string[] = []
  
  let currentSection = ''
  
  for (const line of lines) {
    if (line.startsWith('EXPLANATION:')) {
      currentSection = 'explanation'
      explanation = line.replace('EXPLANATION:', '').trim()
    } else if (line.startsWith('INSIGHTS:')) {
      currentSection = 'insights'
      const insightText = line.replace('INSIGHTS:', '').trim()
      insights = insightText.split('|').map(i => i.trim()).filter(i => i.length > 0)
    } else if (currentSection === 'explanation' && line.trim()) {
      explanation += '\n' + line
    }
  }
  
  return {
    explanation: explanation.trim() || 'No explanation available.',
    insights: insights.length > 0 ? insights : ['Analysis not available at this time.']
  }
}

function getLocalExplanation(
  selectedCell: SelectedCell | null,
  selectedRange: SelectedRange | null,
  config: AppConfig
): ExplanationResult {
  if (selectedCell) {
    return getSingleCellExplanation(selectedCell, config)
  }
  
  if (selectedRange) {
    return getRangeExplanation(selectedRange, config)
  }
  
  return {
    explanation: 'No data selected for explanation.',
    insights: []
  }
}

function getSingleCellExplanation(cell: SelectedCell, config: AppConfig): ExplanationResult {
  const { rowData, columnName, value } = cell
  const statementType = config.statementType.replace('-', ' ')
  
  // Generate explanation based on line item type
  let explanation = `This cell shows ${rowData.name} for ${columnName}, with a value of $${value.toLocaleString()}.`
  
  if (rowData.isCalculated) {
    explanation += ` This is a calculated field that automatically updates based on other values in the ${statementType}.`
    if (rowData.formula) {
      explanation += ` The calculation follows the formula: ${rowData.formula}.`
    }
  } else {
    explanation += ` This is an input field where you can enter actual or projected values.`
  }
  
  // Add context based on statement type and line item
  const contextualInfo = getContextualInfo(rowData.name, config.statementType, config.industry)
  if (contextualInfo) {
    explanation += ` ${contextualInfo}`
  }
  
  const insights = generateInsights(cell, config)
  
  return { explanation, insights }
}

function getRangeExplanation(range: SelectedRange, config: AppConfig): ExplanationResult {
  const totalValue = range.cells.reduce((sum, cell) => sum + (cell.value || 0), 0)
  const cellCount = range.cells.length
  const averageValue = totalValue / cellCount
  
  const lineItems = [...new Set(range.cells.map(cell => cell.rowData.name))]
  const periods = [...new Set(range.cells.map(cell => cell.columnName))]
  
  let explanation = `You have selected ${cellCount} cells with a total value of $${totalValue.toLocaleString()} and an average of $${Math.round(averageValue).toLocaleString()}.`
  
  if (lineItems.length === 1) {
    explanation += ` This selection shows ${lineItems[0]} across ${periods.length} time period${periods.length > 1 ? 's' : ''}.`
  } else {
    explanation += ` This selection includes ${lineItems.length} different line items across ${periods.length} time period${periods.length > 1 ? 's' : ''}.`
  }
  
  const insights = generateRangeInsights(range, config)
  
  return { explanation, insights }
}

function getContextualInfo(lineItem: string, statementType: string, industry: string): string {
  const lowerItem = lineItem.toLowerCase()
  
  // SaaS-specific metrics
  if (statementType === 'saas-business-model') {
    return getSaasContextualInfo(lowerItem)
  }
  
  // Revenue-related items
  if (lowerItem.includes('revenue') || lowerItem.includes('sales')) {
    return `Revenue represents the total income generated from ${industry} operations before any expenses are deducted.`
  }
  
  // Cost-related items
  if (lowerItem.includes('cost') || lowerItem.includes('cogs')) {
    return `This represents the direct costs associated with producing goods or services in the ${industry} industry.`
  }
  
  // Profit margins
  if (lowerItem.includes('gross profit') || lowerItem.includes('gross margin')) {
    return `Gross profit shows the profitability after direct costs, which is crucial for ${industry} companies to monitor.`
  }
  
  // Operating expenses
  if (lowerItem.includes('operating') && lowerItem.includes('expense')) {
    return `Operating expenses include the ongoing costs of running the business, excluding direct production costs.`
  }
  
  // Net income
  if (lowerItem.includes('net income') || lowerItem.includes('net profit')) {
    return `Net income is the bottom line profit after all expenses, taxes, and costs have been deducted.`
  }
  
  return ''
}

function getSaasContextualInfo(lowerItem: string): string {
  // Customer metrics
  if (lowerItem.includes('starting customers')) {
    return `Starting customers represents the customer base at the beginning of the period, which is the foundation for all SaaS revenue calculations.`
  }
  
  if (lowerItem.includes('new customers')) {
    return `New customer acquisitions drive growth in SaaS businesses and directly impact MRR expansion.`
  }
  
  if (lowerItem.includes('churned customers')) {
    return `Customer churn represents lost customers and is a critical metric for SaaS sustainability. Lower churn rates indicate better product-market fit.`
  }
  
  if (lowerItem.includes('ending customers')) {
    return `Ending customers is the net result of customer acquisition and churn, determining the revenue base for the next period.`
  }
  
  // Revenue metrics
  if (lowerItem.includes('mrr') || lowerItem.includes('monthly recurring revenue')) {
    return `MRR is the lifeblood of SaaS businesses, representing predictable monthly revenue from subscriptions. It's calculated as ending customers × average subscription price.`
  }
  
  if (lowerItem.includes('arr') || lowerItem.includes('annual recurring revenue')) {
    return `ARR provides an annualized view of recurring revenue (MRR × 12) and is the primary growth metric for SaaS companies.`
  }
  
  if (lowerItem.includes('expansion revenue')) {
    return `Expansion revenue from upsells and cross-sells is crucial for SaaS growth, often representing 20-30% of total revenue in mature SaaS businesses.`
  }
  
  if (lowerItem.includes('average subscription price')) {
    return `Average subscription price affects both MRR and customer lifetime value. Increasing this metric through value-based pricing is key to SaaS profitability.`
  }
  
  // SaaS-specific costs
  if (lowerItem.includes('hosting') || lowerItem.includes('infrastructure')) {
    return `Hosting and infrastructure costs scale with customer usage and are a key component of SaaS COGS. These should decrease as a percentage of revenue with scale.`
  }
  
  if (lowerItem.includes('support') && lowerItem.includes('success')) {
    return `Customer support and success costs are essential for reducing churn and driving expansion revenue in SaaS businesses.`
  }
  
  // SaaS operating expenses
  if (lowerItem.includes('sales') && lowerItem.includes('marketing')) {
    return `Sales & marketing expenses drive customer acquisition. The key metric is ensuring Customer Acquisition Cost (CAC) is recovered within 12-18 months.`
  }
  
  if (lowerItem.includes('research') || lowerItem.includes('development') || lowerItem.includes('r&d')) {
    return `R&D investment is critical for SaaS companies to maintain competitive advantage and drive product innovation.`
  }
  
  // Key SaaS metrics
  if (lowerItem.includes('cac') || lowerItem.includes('customer acquisition cost')) {
    return `CAC measures the cost to acquire each new customer. Healthy SaaS businesses maintain a LTV/CAC ratio above 3:1.`
  }
  
  if (lowerItem.includes('ltv') || lowerItem.includes('lifetime value')) {
    return `Customer Lifetime Value represents the total revenue expected from a customer. It's calculated as average subscription price divided by churn rate.`
  }
  
  if (lowerItem.includes('ltv/cac') || lowerItem.includes('ltv cac ratio')) {
    return `The LTV/CAC ratio is a fundamental SaaS health metric. Ratios above 3:1 indicate sustainable unit economics.`
  }
  
  if (lowerItem.includes('churn rate')) {
    return `Monthly churn rate measures customer retention. Best-in-class SaaS companies maintain monthly churn below 2%.`
  }
  
  if (lowerItem.includes('gross revenue retention')) {
    return `Gross Revenue Retention measures how well you retain revenue from existing customers, excluding expansion. Good SaaS companies achieve 90%+ GRR.`
  }
  
  if (lowerItem.includes('net revenue retention')) {
    return `Net Revenue Retention includes expansion revenue and measures total revenue retention. Best SaaS companies achieve 110%+ NRR.`
  }
  
  // Balance sheet items
  if (lowerItem.includes('deferred revenue')) {
    return `Deferred revenue represents prepaid subscriptions not yet recognized as revenue. This is a key liability for SaaS companies with annual billing.`
  }
  
  if (lowerItem.includes('accounts receivable')) {
    return `For SaaS companies, AR is typically low due to upfront payments, but can increase with enterprise customers on invoice terms.`
  }
  
  // Cash flow items
  if (lowerItem.includes('operating cash flow')) {
    return `Operating cash flow for SaaS companies often exceeds net income due to deferred revenue from annual subscriptions.`
  }
  
  if (lowerItem.includes('software development costs')) {
    return `Capitalized software development costs represent investments in the product platform that will generate future revenue.`
  }
  
  return ''
}

function generateInsights(cell: SelectedCell, config: AppConfig): string[] {
  const insights: string[] = []
  const { rowData, value } = cell
  const lowerItem = rowData.name.toLowerCase()
  
  // SaaS-specific insights
  if (config.statementType === 'saas-business-model') {
    return generateSaasInsights(cell, config)
  }
  
  // Value-based insights
  if (value < 0) {
    insights.push(`This negative value may indicate a loss or expense that requires attention.`)
  } else if (value > 1000000) {
    insights.push(`This is a significant value (over $1M) that likely has material impact on the business.`)
  }
  
  // Industry-specific insights
  if (config.industry === 'technology' && rowData.name.toLowerCase().includes('revenue')) {
    insights.push(`For technology companies, revenue growth and recurring revenue are key performance indicators.`)
  }
  
  if (config.industry === 'retail' && rowData.name.toLowerCase().includes('cost')) {
    insights.push(`Retail businesses typically focus on managing cost of goods sold to maintain healthy margins.`)
  }
  
  // Statement type insights
  if (config.statementType === 'income-statement' && rowData.name.toLowerCase().includes('margin')) {
    insights.push(`Margin analysis helps identify operational efficiency and pricing power.`)
  }
  
  // Ensure we always have at least one insight
  if (insights.length === 0) {
    insights.push(`This metric is important for understanding the financial performance of ${config.industry} companies.`)
  }
  
  return insights.slice(0, 3) // Limit to 3 insights
}

function generateSaasInsights(cell: SelectedCell, config: AppConfig): string[] {
  const insights: string[] = []
  const { rowData, value } = cell
  const lowerItem = rowData.name.toLowerCase()
  
  // Customer metrics insights
  if (lowerItem.includes('new customers')) {
    const monthlyGrowthRate = (value / 100) * 0.1 // Rough estimate
    insights.push(`Adding ${value} customers represents strong growth momentum for a SaaS business.`)
    insights.push(`Focus on maintaining this acquisition rate while optimizing customer acquisition cost.`)
    insights.push(`New customer growth should be balanced with retention to ensure sustainable expansion.`)
  }
  
  if (lowerItem.includes('churned customers')) {
    insights.push(`Customer churn of ${value} customers needs attention - reducing churn by 1% can significantly impact LTV.`)
    insights.push(`Analyze churn reasons to improve product-market fit and customer success programs.`)
    insights.push(`High-performing SaaS companies maintain monthly churn rates below 2-3%.`)
  }
  
  // Revenue metrics insights
  if (lowerItem.includes('mrr')) {
    insights.push(`MRR of $${value.toLocaleString()} provides predictable revenue foundation for business planning.`)
    insights.push(`Focus on growing MRR through both new customer acquisition and expansion revenue.`)
    insights.push(`Track MRR growth rate month-over-month as a key performance indicator.`)
  }
  
  if (lowerItem.includes('arr')) {
    const arrGrowthBenchmark = value > 1000000 ? 'enterprise-scale' : value > 100000 ? 'growth-stage' : 'early-stage'
    insights.push(`ARR of $${value.toLocaleString()} indicates a ${arrGrowthBenchmark} SaaS business.`)
    insights.push(`ARR growth rate is the primary metric investors use to evaluate SaaS companies.`)
    insights.push(`Target 100%+ ARR growth in early stages, 40%+ in growth stage, 20%+ at scale.`)
  }
  
  if (lowerItem.includes('expansion revenue')) {
    const expansionRate = (value / (value * 5)) * 100 // Rough calculation
    insights.push(`Expansion revenue of $${value.toLocaleString()} shows healthy upselling and cross-selling.`)
    insights.push(`Best SaaS companies generate 20-30% of total revenue from existing customer expansion.`)
    insights.push(`Focus on product-led growth and customer success to drive expansion revenue.`)
  }
  
  // Cost insights
  if (lowerItem.includes('hosting') || lowerItem.includes('infrastructure')) {
    insights.push(`Infrastructure costs should decrease as a percentage of revenue with scale and optimization.`)
    insights.push(`Monitor cost per customer to ensure unit economics remain healthy as you grow.`)
    insights.push(`Consider reserved instances and auto-scaling to optimize hosting costs.`)
  }
  
  if (lowerItem.includes('sales') && lowerItem.includes('marketing')) {
    insights.push(`Sales & marketing spend should be optimized for sustainable customer acquisition cost.`)
    insights.push(`Track CAC payback period - aim for 12-18 months for healthy unit economics.`)
    insights.push(`Balance growth investment with profitability based on your funding stage.`)
  }
  
  // Key metrics insights
  if (lowerItem.includes('cac')) {
    if (value > 500) {
      insights.push(`CAC of $${value} is relatively high - focus on optimizing acquisition channels.`)
    } else {
      insights.push(`CAC of $${value} appears efficient - maintain this while scaling acquisition.`)
    }
    insights.push(`Ensure LTV/CAC ratio stays above 3:1 for sustainable unit economics.`)
    insights.push(`Track CAC by channel to identify most efficient acquisition sources.`)
  }
  
  if (lowerItem.includes('ltv')) {
    insights.push(`LTV of $${value.toLocaleString()} represents the total value of each customer relationship.`)
    insights.push(`Increase LTV by reducing churn and driving expansion revenue from existing customers.`)
    insights.push(`LTV should be at least 3x your customer acquisition cost for healthy unit economics.`)
  }
  
  if (lowerItem.includes('churn rate')) {
    if (value > 5) {
      insights.push(`Monthly churn rate of ${value}% is high - focus on customer success and product improvements.`)
    } else if (value < 2) {
      insights.push(`Monthly churn rate of ${value}% is excellent - maintain this through continued customer focus.`)
    } else {
      insights.push(`Monthly churn rate of ${value}% is reasonable but has room for improvement.`)
    }
    insights.push(`Reducing churn by 1% can increase LTV by 10-20% in most SaaS businesses.`)
    insights.push(`Analyze churn by customer segment to identify at-risk groups.`)
  }
  
  // Balance sheet insights
  if (lowerItem.includes('deferred revenue')) {
    insights.push(`Deferred revenue of $${value.toLocaleString()} represents future revenue already collected.`)
    insights.push(`High deferred revenue indicates strong annual subscription sales and cash flow.`)
    insights.push(`This liability converts to revenue as services are delivered over time.`)
  }
  
  // Cash flow insights
  if (lowerItem.includes('operating cash flow')) {
    if (value > 0) {
      insights.push(`Positive operating cash flow of $${value.toLocaleString()} indicates strong business fundamentals.`)
    } else {
      insights.push(`Negative operating cash flow requires attention - focus on unit economics and efficiency.`)
    }
    insights.push(`SaaS companies often have higher cash flow than net income due to deferred revenue.`)
    insights.push(`Strong cash flow enables reinvestment in growth and reduces funding requirements.`)
  }
  
  // Default insights if none match
  if (insights.length === 0) {
    insights.push(`This SaaS metric is important for understanding business performance and unit economics.`)
    insights.push(`Track this metric over time to identify trends and optimization opportunities.`)
    insights.push(`Compare against industry benchmarks to assess competitive performance.`)
  }
  
  return insights.slice(0, 3) // Limit to 3 insights
}

function generateRangeInsights(range: SelectedRange, config: AppConfig): string[] {
  const insights: string[] = []
  const values = range.cells.map(cell => cell.value)
  const totalValue = values.reduce((sum, val) => sum + (val || 0), 0)
  
  // Trend analysis
  if (values.length > 1) {
    const firstValue = values[0] || 0
    const lastValue = values[values.length - 1] || 0
    
    if (lastValue > firstValue) {
      const growth = ((lastValue - firstValue) / Math.abs(firstValue)) * 100
      insights.push(`The selected range shows an upward trend with ${growth.toFixed(1)}% growth.`)
    } else if (lastValue < firstValue) {
      const decline = ((firstValue - lastValue) / Math.abs(firstValue)) * 100
      insights.push(`The selected range shows a downward trend with ${decline.toFixed(1)}% decline.`)
    }
  }
  
  // Variance analysis
  const average = totalValue / values.length
  const variance = values.reduce((sum, val) => sum + Math.pow((val || 0) - average, 2), 0) / values.length
  const standardDeviation = Math.sqrt(variance)
  
  if (standardDeviation / Math.abs(average) > 0.3) {
    insights.push(`There is significant variation in the selected values, indicating potential volatility.`)
  } else {
    insights.push(`The selected values show relatively consistent performance across periods.`)
  }
  
  // Range-specific insight
  insights.push(`This selection represents ${((totalValue / 1000000)).toFixed(1)}M in total value across the selected cells.`)
  
  return insights.slice(0, 3)
}