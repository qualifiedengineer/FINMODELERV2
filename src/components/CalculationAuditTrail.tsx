import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  History, 
  Search, 
  Filter, 
  Download, 
  Eye, 
  Calculator,
  Clock,
  User,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  FileText
} from 'lucide-react'
import { FormulaResult } from '@/types/financial'
import { FormulaExplainer } from './FormulaExplainer'

interface AuditEntry {
  id: string
  timestamp: Date
  lineItemId: string
  lineItemName: string
  lineItemDisplayName: string
  periodId: string
  periodLabel: string
  formula: string
  result: FormulaResult
  context: Record<string, number>
  modifiedBy?: string
  changeType: 'calculation' | 'formula_update' | 'data_change' | 'manual_override'
  previousValue?: number
  newValue: number
  confidence: number
}

interface CalculationAuditTrailProps {
  auditEntries: AuditEntry[]
  onExplainFormula?: (entry: AuditEntry) => void
}

export function CalculationAuditTrail({ 
  auditEntries, 
  onExplainFormula 
}: CalculationAuditTrailProps) {
  const [filteredEntries, setFilteredEntries] = useState<AuditEntry[]>(auditEntries)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedChangeType, setSelectedChangeType] = useState<string>('all')
  const [selectedLineItem, setSelectedLineItem] = useState<string>('all')
  const [selectedPeriod, setSelectedPeriod] = useState<string>('all')
  const [showOnlyErrors, setShowOnlyErrors] = useState(false)
  const [selectedEntry, setSelectedEntry] = useState<AuditEntry | null>(null)

  // Get unique values for filters
  const uniqueLineItems = Array.from(new Set(auditEntries.map(entry => entry.lineItemDisplayName)))
  const uniquePeriods = Array.from(new Set(auditEntries.map(entry => entry.periodLabel)))
  const changeTypes = ['calculation', 'formula_update', 'data_change', 'manual_override']

  // Apply filters
  useEffect(() => {
    let filtered = auditEntries.filter(entry => {
      const matchesSearch = 
        entry.lineItemDisplayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        entry.formula.toLowerCase().includes(searchTerm.toLowerCase())
      
      const matchesChangeType = selectedChangeType === 'all' || entry.changeType === selectedChangeType
      const matchesLineItem = selectedLineItem === 'all' || entry.lineItemDisplayName === selectedLineItem
      const matchesPeriod = selectedPeriod === 'all' || entry.periodLabel === selectedPeriod
      const matchesErrorFilter = !showOnlyErrors || !entry.result.isValid

      return matchesSearch && matchesChangeType && matchesLineItem && matchesPeriod && matchesErrorFilter
    })

    // Sort by timestamp (newest first)
    filtered.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    
    setFilteredEntries(filtered)
  }, [auditEntries, searchTerm, selectedChangeType, selectedLineItem, selectedPeriod, showOnlyErrors])

  const exportAuditTrail = () => {
    const csvContent = [
      ['Timestamp', 'Line Item', 'Period', 'Formula', 'Result', 'Change Type', 'Modified By', 'Valid'].join(','),
      ...filteredEntries.map(entry => [
        entry.timestamp.toISOString(),
        entry.lineItemDisplayName,
        entry.periodLabel,
        `"${entry.formula}"`,
        entry.result.value,
        entry.changeType,
        entry.modifiedBy || 'System',
        entry.result.isValid
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `calculation-audit-trail-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const getChangeTypeIcon = (changeType: string) => {
    switch (changeType) {
      case 'calculation':
        return <Calculator className="h-4 w-4" />
      case 'formula_update':
        return <FileText className="h-4 w-4" />
      case 'data_change':
        return <TrendingUp className="h-4 w-4" />
      case 'manual_override':
        return <User className="h-4 w-4" />
      default:
        return <History className="h-4 w-4" />
    }
  }

  const getChangeTypeColor = (changeType: string) => {
    switch (changeType) {
      case 'calculation':
        return 'bg-blue-100 text-blue-800'
      case 'formula_update':
        return 'bg-purple-100 text-purple-800'
      case 'data_change':
        return 'bg-green-100 text-green-800'
      case 'manual_override':
        return 'bg-orange-100 text-orange-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  if (selectedEntry) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold">Formula Explanation</h2>
          <Button variant="outline" onClick={() => setSelectedEntry(null)}>
            Back to Audit Trail
          </Button>
        </div>
        <FormulaExplainer
          formula={selectedEntry.formula}
          lineItemName={selectedEntry.lineItemName}
          periodId={selectedEntry.periodId}
          context={selectedEntry.context}
          onClose={() => setSelectedEntry(null)}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <History className="h-5 w-5" />
                Calculation Audit Trail
              </CardTitle>
              <CardDescription>
                Complete history of all formula calculations and changes
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={exportAuditTrail}>
              <Download className="h-4 w-4 mr-1" />
              Export CSV
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search formulas..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={selectedChangeType} onValueChange={setSelectedChangeType}>
              <SelectTrigger>
                <SelectValue placeholder="Change Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {changeTypes.map(type => (
                  <SelectItem key={type} value={type}>
                    {type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedLineItem} onValueChange={setSelectedLineItem}>
              <SelectTrigger>
                <SelectValue placeholder="Line Item" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Line Items</SelectItem>
                {uniqueLineItems.map(item => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
              <SelectTrigger>
                <SelectValue placeholder="Period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Periods</SelectItem>
                {uniquePeriods.map(period => (
                  <SelectItem key={period} value={period}>
                    {period}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="errors-only"
                checked={showOnlyErrors}
                onChange={(e) => setShowOnlyErrors(e.target.checked)}
                className="rounded"
              />
              <label htmlFor="errors-only" className="text-sm">
                Errors only
              </label>
            </div>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {filteredEntries.length}
              </div>
              <div className="text-sm text-muted-foreground">Total Entries</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {filteredEntries.filter(entry => entry.result.isValid).length}
              </div>
              <div className="text-sm text-muted-foreground">Successful</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-red-600">
                {filteredEntries.filter(entry => !entry.result.isValid).length}
              </div>
              <div className="text-sm text-muted-foreground">Errors</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {Math.round(
                  filteredEntries.reduce((sum, entry) => sum + entry.confidence, 0) / 
                  filteredEntries.length * 100
                ) || 0}%
              </div>
              <div className="text-sm text-muted-foreground">Avg Confidence</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Audit Entries */}
      <div className="space-y-3">
        {filteredEntries.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <History className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="text-lg font-semibold mb-2">No Audit Entries Found</h3>
              <p className="text-muted-foreground">
                {auditEntries.length === 0 
                  ? "No calculations have been performed yet"
                  : "No entries match your current filters"
                }
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredEntries.map((entry) => (
            <Card key={entry.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className={`p-1 rounded ${getChangeTypeColor(entry.changeType)}`}>
                        {getChangeTypeIcon(entry.changeType)}
                      </div>
                      
                      <div>
                        <h4 className="font-semibold">{entry.lineItemDisplayName}</h4>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {entry.timestamp.toLocaleString()}
                          <span>•</span>
                          <span>{entry.periodLabel}</span>
                          {entry.modifiedBy && (
                            <>
                              <span>•</span>
                              <User className="h-3 w-3" />
                              {entry.modifiedBy}
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mb-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium">Formula:</span>
                        {entry.result.isValid ? (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        ) : (
                          <AlertTriangle className="h-4 w-4 text-red-500" />
                        )}
                      </div>
                      <div className="p-2 bg-muted rounded font-mono text-sm">
                        {entry.formula}
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div>
                          <span className="text-sm text-muted-foreground">Result:</span>
                          <div className={`font-mono font-bold ${
                            entry.result.isValid ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {entry.result.isValid 
                              ? entry.result.value.toLocaleString()
                              : 'Error'
                            }
                          </div>
                        </div>

                        {entry.previousValue !== undefined && (
                          <div>
                            <span className="text-sm text-muted-foreground">Change:</span>
                            <div className={`font-mono font-bold ${
                              entry.newValue > entry.previousValue 
                                ? 'text-green-600' 
                                : entry.newValue < entry.previousValue 
                                  ? 'text-red-600' 
                                  : 'text-gray-600'
                            }`}>
                              {entry.newValue > entry.previousValue ? '+' : ''}
                              {(entry.newValue - entry.previousValue).toLocaleString()}
                            </div>
                          </div>
                        )}

                        <div>
                          <span className="text-sm text-muted-foreground">Confidence:</span>
                          <div className="flex items-center gap-2">
                            <div className="w-16 bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-primary h-2 rounded-full transition-all"
                                style={{ width: `${entry.confidence * 100}%` }}
                              />
                            </div>
                            <span className="text-sm font-mono">
                              {Math.round(entry.confidence * 100)}%
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Badge variant={entry.result.isValid ? 'default' : 'destructive'}>
                          {entry.changeType.replace('_', ' ')}
                        </Badge>
                        
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => setSelectedEntry(entry)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          Explain
                        </Button>
                      </div>
                    </div>

                    {!entry.result.isValid && entry.result.errors.length > 0 && (
                      <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded">
                        <div className="flex items-center gap-2 mb-1">
                          <AlertTriangle className="h-4 w-4 text-red-500" />
                          <span className="font-medium text-red-700">Errors:</span>
                        </div>
                        <ul className="text-sm text-red-600 space-y-1">
                          {entry.result.errors.map((error, index) => (
                            <li key={index}>• {error}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {entry.result.warnings.length > 0 && (
                      <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded">
                        <div className="flex items-center gap-2 mb-1">
                          <AlertTriangle className="h-4 w-4 text-yellow-500" />
                          <span className="font-medium text-yellow-700">Warnings:</span>
                        </div>
                        <ul className="text-sm text-yellow-600 space-y-1">
                          {entry.result.warnings.map((warning, index) => (
                            <li key={index}>• {warning}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}