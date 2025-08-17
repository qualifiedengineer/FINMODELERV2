/**
 * Deterministic Grid Generator Component - NO AI BULLSHIT
 * 
 * Uses predefined templates that actually work
 */

import React, { useState } from 'react'
import { Button } from './ui/button'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select'
import { Input } from './ui/input'
import { Label } from './ui/label'

interface GridRow {
  id: string
  label: string
  depth: number
  isCategory: boolean
  readOnly: boolean
  includeInAggregation: boolean
  formula: string | null
  values: (number | null)[]
}

interface GridSchema {
  columns: string[]
  rows: GridRow[]
}

export function DeterministicGridGenerator() {
  const [statementType, setStatementType] = useState('break-even-analysis')
  const [industry, setIndustry] = useState('manufacturing')
  const [complexity, setComplexity] = useState('intermediate')
  const [periods, setPeriods] = useState('2024-Q1,2024-Q2,2024-Q3,2024-Q4')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  const handleGenerate = async () => {
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const periodsArray = periods.split(',').map(p => p.trim()).filter(p => p)
      
      if (periodsArray.length === 0) {
        throw new Error('Please provide at least one period')
      }

      console.log('🎯 Generating DETERMINISTIC grid (NO AI):', {
        statementType,
        industry,
        complexity,
        periods: periodsArray
      })

      const response = await fetch('/api/deterministic-grid/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          statementType,
          periods: periodsArray,
          industry,
          complexity
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Generation failed')
      }

      console.log('✅ DETERMINISTIC grid generated successfully:', data)
      setResult(data.result)

    } catch (err) {
      console.error('❌ Generation error:', err)
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  const renderGrid = (grid: GridSchema) => {
    return (
      <div className="overflow-auto">
        <table className="w-full border-collapse border border-gray-300 text-sm">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-300 p-2 text-left">Line Item</th>
              {grid.columns.map((col, index) => (
                <th key={index} className="border border-gray-300 p-2 text-center min-w-24">
                  {col}
                </th>
              ))}
              <th className="border border-gray-300 p-2 text-center">Formula</th>
            </tr>
          </thead>
          <tbody>
            {grid.rows.map((row, index) => (
              <tr key={row.id} className={row.isCategory ? 'bg-blue-50 font-semibold' : ''}>
                <td 
                  className="border border-gray-300 p-2"
                  style={{ paddingLeft: `${row.depth * 20 + 8}px` }}
                >
                  {row.isCategory && '📁 '}
                  {row.label}
                  {row.readOnly && ' 🔒'}
                </td>
                {row.values.map((value, colIndex) => (
                  <td key={colIndex} className="border border-gray-300 p-2 text-right">
                    {value !== null ? (
                      typeof value === 'number' ? value.toLocaleString() : value
                    ) : (
                      row.isCategory ? '-' : '0'
                    )}
                  </td>
                ))}
                <td className="border border-gray-300 p-2 text-xs text-gray-600">
                  {row.formula || (row.readOnly ? 'Calculated' : 'Input')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>🎯 Deterministic Grid Generator - NO AI BULLSHIT</CardTitle>
          <p className="text-sm text-gray-600">
            Uses predefined templates that actually work - no AI timeouts or failures
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="statementType">Statement Type</Label>
              <Select value={statementType} onValueChange={setStatementType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="break-even-analysis">Break-Even Analysis</SelectItem>
                  <SelectItem value="profitability-analysis">Profitability Analysis</SelectItem>
                  <SelectItem value="cash-flow-forecast">Cash Flow Forecast</SelectItem>
                  <SelectItem value="resource-planning">Resource Planning Matrix</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="industry">Industry</Label>
              <Select value={industry} onValueChange={setIndustry}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="manufacturing">Manufacturing</SelectItem>
                  <SelectItem value="technology">Technology</SelectItem>
                  <SelectItem value="saas">SaaS</SelectItem>
                  <SelectItem value="healthcare">Healthcare</SelectItem>
                  <SelectItem value="retail">Retail</SelectItem>
                  <SelectItem value="services">Services</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="complexity">Complexity</Label>
              <Select value={complexity} onValueChange={setComplexity}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="basic">Basic</SelectItem>
                  <SelectItem value="intermediate">Intermediate</SelectItem>
                  <SelectItem value="advanced">Advanced</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="periods">Time Periods (comma-separated)</Label>
              <Input
                id="periods"
                value={periods}
                onChange={(e) => setPeriods(e.target.value)}
                placeholder="2024-Q1,2024-Q2,2024-Q3,2024-Q4"
              />
            </div>
          </div>

          <Button 
            onClick={handleGenerate} 
            disabled={loading}
            className="w-full bg-green-600 hover:bg-green-700"
          >
            {loading ? '🔄 Generating...' : '🎯 Generate Grid (NO AI - GUARANTEED TO WORK)'}
          </Button>

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded text-red-700">
              <strong>Error:</strong> {error}
            </div>
          )}
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle>✅ Generated Grid (ACTUALLY WORKS!)</CardTitle>
            <div className="text-sm text-gray-600 space-y-1">
              <p><strong>Processing Time:</strong> {result.processingTime}ms (FAST!)</p>
              <p><strong>Confidence:</strong> {(result.confidence * 100).toFixed(1)}% (RELIABLE!)</p>
              <p><strong>Method:</strong> {result.metadata.method}</p>
              <p><strong>Rows:</strong> {result.grid.rows.length} | <strong>Columns:</strong> {result.grid.columns.length}</p>
              {result.warnings.length > 0 && (
                <p><strong>Warnings:</strong> {result.warnings.join(', ')}</p>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {renderGrid(result.grid)}
          </CardContent>
        </Card>
      )}
    </div>
  )
}