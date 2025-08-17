import React, { useState, useCallback } from 'react'
import {
  Calculator,
  Eye,
  EyeOff,
  Edit3,
  Trash2,
  Copy,
  Info,
  AlertTriangle,
  CheckCircle,
  ChevronDown,
  ChevronRight,
  Zap,
  BookOpen,
  Download
} from 'lucide-react'
import { Button } from './ui/button'
import { Card } from './ui/card'
import { Badge } from './ui/badge'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'
import {
  FormulaSet,
  GeneratedFormula,
  FormulaDependency,
  FormulaValidationResult
} from '../types/formula'

interface FormulaViewerProps {
  formulaSet: FormulaSet
  readonly?: boolean
  onFormulaUpdate?: (formula: GeneratedFormula) => void
  onFormulaDelete?: (formulaId: string) => void
  onExport?: () => void
}

/**
 * Component for viewing and editing formula sets
 */
export function FormulaViewer({
  formulaSet,
  readonly = false,
  onFormulaUpdate,
  onFormulaDelete,
  onExport
}: FormulaViewerProps) {
  const [expandedFormulas, setExpandedFormulas] = useState<Set<string>>(new Set())
  const [editingFormula, setEditingFormula] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'calculated' | 'errors' | 'warnings'>('all')

  // Toggle formula expansion
  const toggleFormula = useCallback((formulaId: string) => {
    setExpandedFormulas(prev => {
      const newSet = new Set(prev)
      if (newSet.has(formulaId)) {
        newSet.delete(formulaId)
      } else {
        newSet.add(formulaId)
      }
      return newSet
    })
  }, [])

  // Start editing formula
  const startEditing = useCallback((formulaId: string) => {
    if (!readonly) {
      setEditingFormula(formulaId)
    }
  }, [readonly])

  // Cancel editing
  const cancelEditing = useCallback(() => {
    setEditingFormula(null)
  }, [])

  // Save formula changes
  const saveFormula = useCallback((formula: GeneratedFormula) => {
    onFormulaUpdate?.(formula)
    setEditingFormula(null)
  }, [onFormulaUpdate])

  // Delete formula
  const deleteFormula = useCallback((formulaId: string) => {
    if (window.confirm('Are you sure you want to delete this formula?')) {
      onFormulaDelete?.(formulaId)
    }
  }, [onFormulaDelete])

  // Filter formulas based on search and filter type
  const filteredFormulas = formulaSet.formulas.filter(formula => {
    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      const matchesSearch = 
        formula.name.toLowerCase().includes(query) ||
        formula.displayName.toLowerCase().includes(query) ||
        formula.description.toLowerCase().includes(query) ||
        formula.expression.toLowerCase().includes(query)
      
      if (!matchesSearch) return false
    }

    // Type filter
    switch (filterType) {
      case 'calculated':
        return formula.formulaType !== 'lookup'
      case 'errors':
        return formula.validation.errors.length > 0
      case 'warnings':
        return formula.validation.warnings.length > 0
      default:
        return true
    }
  })

  // Get confidence color
  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600 bg-green-100'
    if (confidence >= 0.6) return 'text-yellow-600 bg-yellow-100'
    return 'text-red-600 bg-red-100'
  }

  // Get formula type icon
  const getFormulaTypeIcon = (type: string) => {
    switch (type) {
      case 'sum':
        return '∑'
      case 'calculation':
        return '='
      case 'ratio':
        return '%'
      case 'percentage':
        return '%'
      case 'lookup':
        return '→'
      default:
        return '='
    }
  }

  // Render formula card
  const renderFormulaCard = (formula: GeneratedFormula) => {
    const isExpanded = expandedFormulas.has(formula.id)
    const isEditing = editingFormula === formula.id
    const hasErrors = formula.validation.errors.length > 0
    const hasWarnings = formula.validation.warnings.length > 0

    return (
      <Card key={formula.id} className={`p-4 ${hasErrors ? 'border-red-200 bg-red-50' : hasWarnings ? 'border-yellow-200 bg-yellow-50' : ''}`}>
        {/* Formula Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => toggleFormula(formula.id)}
              className="p-1"
            >
              {isExpanded ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </Button>
            
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 font-mono text-sm">
                {getFormulaTypeIcon(formula.formulaType)}
              </div>
              
              <div>
                <h3 className="font-semibold text-gray-900">{formula.displayName}</h3>
                <p className="text-sm text-gray-500">{formula.name}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Validation Status */}
            {hasErrors && (
              <Badge variant="outline" className="text-red-600 border-red-200">
                <AlertTriangle className="w-3 h-3 mr-1" />
                {formula.validation.errors.length} Error{formula.validation.errors.length !== 1 ? 's' : ''}
              </Badge>
            )}
            
            {hasWarnings && (
              <Badge variant="outline" className="text-yellow-600 border-yellow-200">
                <AlertTriangle className="w-3 h-3 mr-1" />
                {formula.validation.warnings.length} Warning{formula.validation.warnings.length !== 1 ? 's' : ''}
              </Badge>
            )}

            {/* Confidence Score */}
            <Badge className={getConfidenceColor(formula.confidence)}>
              {Math.round(formula.confidence * 100)}%
            </Badge>

            {/* Source Badge */}
            <Badge variant="outline">
              {formula.source}
            </Badge>

            {/* Actions */}
            {!readonly && (
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => startEditing(formula.id)}
                  className="p-1"
                >
                  <Edit3 className="w-4 h-4" />
                </Button>
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteFormula(formula.id)}
                  className="p-1 text-red-600 hover:text-red-700"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Formula Expression */}
        <div className="mb-3">
          <div className="bg-gray-100 rounded-lg p-3 font-mono text-sm">
            {isEditing ? (
              <Input
                value={formula.expression}
                onChange={(e) => {
                  // Update formula expression
                  const updatedFormula = { ...formula, expression: e.target.value }
                  saveFormula(updatedFormula)
                }}
                className="font-mono"
              />
            ) : (
              <code className="text-gray-800">{formula.expression}</code>
            )}
          </div>
        </div>

        {/* Formula Description */}
        <p className="text-gray-600 text-sm mb-3">{formula.description}</p>

        {/* Expanded Details */}
        {isExpanded && (
          <div className="space-y-4 pt-4 border-t border-gray-200">
            {/* Dependencies */}
            {formula.dependencies.length > 0 && (
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Dependencies</h4>
                <div className="flex flex-wrap gap-2">
                  {formula.dependencies.map(dep => (
                    <Badge key={dep} variant="outline" className="text-xs">
                      {dep}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Alternatives */}
            {formula.alternatives && formula.alternatives.length > 0 && (
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Alternative Formulas</h4>
                <div className="space-y-2">
                  {formula.alternatives.map((alt, index) => (
                    <div key={index} className="bg-gray-50 rounded p-2 font-mono text-sm">
                      <code>{alt}</code>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Validation Issues */}
            {(hasErrors || hasWarnings) && (
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Validation Issues</h4>
                <div className="space-y-2">
                  {formula.validation.errors.map((error, index) => (
                    <div key={index} className="flex items-start gap-2 text-sm text-red-700">
                      <AlertTriangle className="w-4 h-4 mt-0.5" />
                      <div>
                        <p className="font-medium">{error.type}</p>
                        <p>{error.message}</p>
                        {error.suggestedFix && (
                          <p className="text-red-600 mt-1">Fix: {error.suggestedFix}</p>
                        )}
                      </div>
                    </div>
                  ))}
                  
                  {formula.validation.warnings.map((warning, index) => (
                    <div key={index} className="flex items-start gap-2 text-sm text-yellow-700">
                      <AlertTriangle className="w-4 h-4 mt-0.5" />
                      <div>
                        <p className="font-medium">{warning.type}</p>
                        <p>{warning.message}</p>
                        <p className="text-yellow-600 mt-1">Recommendation: {warning.recommendation}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Metadata */}
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Metadata</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Data Type: </span>
                  <span className="font-medium">{formula.dataType}</span>
                </div>
                <div>
                  <span className="text-gray-500">Complexity: </span>
                  <span className="font-medium">{formula.metadata.complexity}</span>
                </div>
                <div>
                  <span className="text-gray-500">Industry Relevance: </span>
                  <span className="font-medium">{Math.round(formula.metadata.industryRelevance * 100)}%</span>
                </div>
                <div>
                  <span className="text-gray-500">Created: </span>
                  <span className="font-medium">{formula.metadata.createdAt.toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Formula Set</h2>
          <p className="text-gray-600">{formulaSet.name}</p>
        </div>
        
        <div className="flex items-center gap-2">
          {onExport && (
            <Button variant="outline" onClick={onExport}>
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          )}
        </div>
      </div>

      {/* Summary Stats */}
      <Card className="p-4">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
          <div>
            <span className="text-gray-500">Total Formulas: </span>
            <span className="font-medium">{formulaSet.formulas.length}</span>
          </div>
          <div>
            <span className="text-gray-500">Dependencies: </span>
            <span className="font-medium">{formulaSet.dependencies.length}</span>
          </div>
          <div>
            <span className="text-gray-500">Validation Score: </span>
            <span className="font-medium">{Math.round(formulaSet.metadata.validationScore * 100)}%</span>
          </div>
          <div>
            <span className="text-gray-500">Completeness: </span>
            <span className="font-medium">{Math.round(formulaSet.metadata.completenessScore * 100)}%</span>
          </div>
          <div>
            <span className="text-gray-500">Industry: </span>
            <span className="font-medium">{formulaSet.metadata.industry}</span>
          </div>
        </div>
      </Card>

      {/* Filters and Search */}
      <Card className="p-4">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <Input
              placeholder="Search formulas..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="max-w-md"
            />
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              variant={filterType === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilterType('all')}
            >
              All ({formulaSet.formulas.length})
            </Button>
            
            <Button
              variant={filterType === 'calculated' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilterType('calculated')}
            >
              Calculated ({formulaSet.formulas.filter(f => f.formulaType !== 'lookup').length})
            </Button>
            
            <Button
              variant={filterType === 'errors' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilterType('errors')}
              className="text-red-600"
            >
              Errors ({formulaSet.formulas.filter(f => f.validation.errors.length > 0).length})
            </Button>
            
            <Button
              variant={filterType === 'warnings' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilterType('warnings')}
              className="text-yellow-600"
            >
              Warnings ({formulaSet.formulas.filter(f => f.validation.warnings.length > 0).length})
            </Button>
          </div>
        </div>
      </Card>

      {/* Formula List */}
      <div className="space-y-4">
        {filteredFormulas.length === 0 ? (
          <Card className="p-8 text-center">
            <Calculator className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No formulas found</h3>
            <p className="text-gray-600">
              {searchQuery || filterType !== 'all' 
                ? 'Try adjusting your search or filter criteria'
                : 'No formulas available in this set'
              }
            </p>
          </Card>
        ) : (
          filteredFormulas.map(renderFormulaCard)
        )}
      </div>

      {/* Calculation Order */}
      {formulaSet.calculationOrder.length > 0 && (
        <Card className="p-4">
          <h3 className="font-semibold text-gray-900 mb-3">Calculation Order</h3>
          <div className="flex flex-wrap gap-2">
            {formulaSet.calculationOrder.map((itemId, index) => (
              <div key={itemId} className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs">
                  {index + 1}. {itemId}
                </Badge>
                {index < formulaSet.calculationOrder.length - 1 && (
                  <span className="text-gray-400">→</span>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}