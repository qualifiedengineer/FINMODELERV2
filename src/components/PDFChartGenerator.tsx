import React, { useRef, useEffect } from 'react'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import html2canvas from 'html2canvas'

interface PDFChartGeneratorProps {
  data: { columns: string[], rows: any[] }
  config?: any
  onChartGenerated?: (chartDataUrl: string) => void
}

export function PDFChartGenerator({ data, config, onChartGenerated }: PDFChartGeneratorProps) {
  const chartRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (chartRef.current && onChartGenerated) {
      // Generate chart image after component mounts
      setTimeout(() => {
        generateChartImage()
      }, 1000) // Wait for chart to render
    }
  }, [data])

  const generateChartImage = async () => {
    if (!chartRef.current || !onChartGenerated) return

    try {
      const canvas = await html2canvas(chartRef.current, {
        backgroundColor: '#ffffff',
        scale: 2,
        logging: false
      })
      const dataUrl = canvas.toDataURL('image/png')
      onChartGenerated(dataUrl)
    } catch (error) {
      console.error('Error generating chart image:', error)
    }
  }

  // Prepare chart data
  const chartData = prepareChartData(data, config)

  if (chartData.length === 0) {
    return null
  }

  return (
    <div ref={chartRef} className="w-full h-96 bg-white p-4">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Financial Performance</h3>
        <p className="text-sm text-gray-600">Revenue and profitability trends</p>
      </div>
      
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
          <XAxis 
            dataKey="period" 
            stroke="#666"
            fontSize={12}
          />
          <YAxis 
            stroke="#666"
            fontSize={12}
            tickFormatter={(value) => `$${(value / 1000).toFixed(0)}K`}
          />
          <Tooltip 
            formatter={(value: any, name: string) => [
              `$${Number(value).toLocaleString()}K`, 
              name
            ]}
            labelStyle={{ color: '#333' }}
            contentStyle={{ 
              backgroundColor: '#fff', 
              border: '1px solid #ccc',
              borderRadius: '4px'
            }}
          />
          <Legend />
          <Line 
            type="monotone" 
            dataKey="revenue" 
            stroke="#2563eb" 
            strokeWidth={3}
            name="Revenue"
            dot={{ fill: '#2563eb', strokeWidth: 2, r: 4 }}
          />
          <Line 
            type="monotone" 
            dataKey="netIncome" 
            stroke="#dc2626" 
            strokeWidth={3}
            name="Net Income"
            dot={{ fill: '#dc2626', strokeWidth: 2, r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

function prepareChartData(data: { columns: string[], rows: any[] }, config?: any) {
  const chartData: any[] = []

  // Find revenue and net income rows
  const revenueRow = data.rows.find(row => 
    row.name.toLowerCase().includes('total revenue') || 
    row.name.toLowerCase().includes('revenue') ||
    (config?.statementType === 'saas-business-model' && row.name.toLowerCase().includes('mrr'))
  )
  
  const netIncomeRow = data.rows.find(row => 
    row.name.toLowerCase().includes('net income') ||
    row.name.toLowerCase().includes('ebitda')
  )

  if (!revenueRow && !netIncomeRow) {
    return []
  }

  // Create chart data points
  data.columns.forEach((period, index) => {
    if (period === 'TTM') return // Skip TTM for cleaner chart

    const dataPoint: any = {
      period: period.length > 8 ? period.substring(0, 8) + '...' : period
    }

    if (revenueRow) {
      dataPoint.revenue = revenueRow.values[index] || 0
    }

    if (netIncomeRow) {
      dataPoint.netIncome = netIncomeRow.values[index] || 0
    }

    chartData.push(dataPoint)
  })

  return chartData.slice(0, 12) // Limit to 12 periods for readability
}