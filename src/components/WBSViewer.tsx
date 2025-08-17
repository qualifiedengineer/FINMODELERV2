import React, { useState, useCallback } from 'react'
import {
  ChevronDown,
  ChevronRight,
  Edit3,
  Trash2,
  Plus,
  Calculator,
  AlertTriangle,
  CheckCircle,
  Info,
  Copy,
  Download,
  Upload
} from 'lucide-react'
import { Button } from './ui/button'
import { Card } from './ui/card'
import { Badge } from './ui/badge'
import {
  WBSStructure,
  WBSCategory,
  WBSLineItem,
  WBSValidationError,
  WBSValidationWarning
} from '../types/wbs'

interface WBSViewerProps {
  structure: WBSStructure
  onEdit?: (structure: WBSStructure) => void
  onExport?: (structure: WBSStructure) => void
  onDelete?: (structure: WBSStructure) => void
  readonly?: boolean
}

/**
 * Component for viewing and managing WBS structures
 */
export function WBSViewer({ 
  structure, 
  onEdit, 
  onExport, 
  onDelete, 
  readonly = false 
}: WBSViewerProps) {
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    new Set(structure.categories.filter(cat => cat.isExpanded).map(cat => cat.id))
  )
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set())

  // Toggle category expansion
  const toggleCategory = useCallback((categoryId: string) => {
    setExpandedCategories(prev => {
      const newSet = new Set(prev)
      if (newSet.has(categoryId)) {
        newSet.delete(categoryId)
      } else {
        newSet.add(categoryId)
      }
      return newSet
    })
  }, [])

  // Toggle item selection
  const toggleSelection = useCallback((itemId: string) => {
    setSelectedItems(prev => {
      const newSet = new Set(prev)
      if (newSet.has(itemId)) {
        newSet.delete(itemId)
      } else {
        newSet.add(itemId)
      }
      return newSet
    })
  }, [])

  // Get validation status color
  const getValidationStatusColor = (structure: WBSStructure) => {
    if (structure.validation.errors.length > 0) return 'text-red-600'
    if (structure.validation.warnings.length > 0) return 'text-yellow-600'
    return 'text-green-600'
  }

  // Get validation status icon
  const getValidationStatusIcon = (structure: WBSStructure) => {
    if (structure.validation.errors.length > 0) return <AlertTriangle className="w-4 h-4" />
    if (structure.validation.warnings.length > 0) return <Info className="w-4 h-4" />
    return <CheckCircle className="w-4 h-4" />
  }

  // Render line item
  const renderLineItem = (item: WBSLineItem, categoryId: string) => {
    const isSelected = selectedItems.has(item.id)
    
    return (
      <div
        key={item.id}
        className={`
          flex items-center justify-between p-3 border rounded-lg transition-colors
          ${isSelected ? 'bg-blue-50 border-blue-200' : 'bg-white border-gray-200 hover:bg-gray-50'}
          ${item.level > 1 ? `ml-${(item.level - 1) * 4}` : ''}
        `}
        onClick={() => !readonly && toggleSelection(item.id)}
      >
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h4 className="font-medium text-gray-900">{item.displayName}</h4>
            
            {/* Data type badge */}
            <Badge variant="outline" className="text-xs">
              {item.dataType}
            </Badge>
            
            {/* Calculated field indicator */}
            {item.isCalculated && (
              <Badge variant="secondary" className="text-xs">
                <Calculator className="w-3 h-3 mr-1" />
                Calculated
              </Badge>
            )}
            
            {/* Required field indicator */}
            {item.isRequired && (
              <Badge variant="destructive" className="text-xs">
                Required
              </Badge>
            )}
            
            {/* Industry relevance indicator */}
            {item.industryRelevance > 0.8 && (
              <Badge variant="default" className="text-xs bg-purple-100 text-purple-700">
                Industry Specific
              </Badge>
            )}
          </div>
          
          {item.description && (
            <p className="text-sm text-gray-600 mt-1">{item.description}</p>
          )}
          
          {item.formula && (
            <div className="mt-2 p-2 bg-gray-100 rounded text-sm font-mono">
              <span className="text-gray-500">Formula: </span>
              <span className="text-gray-900">{item.formula}</span>
            </div>
          )}
          
          {item.examples && item.examples.length > 0 && (
            <div className="mt-2">
              <span className="text-xs text-gray-500">Examples: </span>
              <span className="text-xs text-gray-700">{item.examples.join(', ')}</span>
            </div>
          )}
        </div>
        
        {!readonly && (
          <div className="flex items-center gap-1 ml-4">
            <Button variant="ghost" size="sm">
              <Edit3 className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm">
              <Copy className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>
    )
  }

  // Render category
  const renderCategory = (category: WBSCategory) => {
    const isExpanded = expandedCategories.has(category.id)
    
    return (
      <div key={category.id} className="mb-4">
        <div
          className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-100"
          onClick={() => toggleCategory(category.id)}
        >
          <div className="flex items-center gap-3">
            {category.isCollapsible && (
              isExpanded ? 
                <ChevronDown className="w-5 h-5 text-gray-500" /> : 
                <ChevronRight className="w-5 h-5 text-gray-500" />
            )}
            
            <div>
              <h3 className="font-semibold text-gray-900">{category.displayName}</h3>
              {category.description && (
                <p className="text-sm text-gray-600">{category.description}</p>
              )}
            </div>
            
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">
                {category.categoryType}
              </Badge>
              
              {category.required && (
                <Badge variant="destructive" className="text-xs">
                  Required
                </Badge>
              )}
              
              {category.industrySpecific && (
                <Badge variant="default" className="text-xs bg-purple-100 text-purple-700">
                  Industry Specific
                </Badge>
              )}
              
              <Badge variant="secondary" className="text-xs">
                {category.lineItems.length} items
              </Badge>
            </div>
          </div>
          
          {!readonly && (
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm">
                <Plus className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm">
                <Edit3 className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
        
        {isExpanded && (
          <div className="mt-3 space-y-2">
            {category.lineItems.map(item => renderLineItem(item, category.id))}
            
            {category.children.map(child => renderCategory(child))}
            
            {!readonly && (
              <Button
                variant="outline"
                size="sm"
                className="w-full mt-3 border-dashed"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Line Item
              </Button>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-bold text-gray-900">{structure.title}</h1>
            
            {/* Validation status */}
            <div className={`flex items-center gap-1 ${getValidationStatusColor(structure)}`}>
              {getValidationStatusIcon(structure)}
              <span className="text-sm font-medium">
                {structure.validation.isValid ? 'Valid' : 'Issues Found'}
              </span>
            </div>
          </div>
          
          <p className="text-gray-600 mb-4">{structure.description}</p>
          
          {/* Metadata */}
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span>Industry: <strong>{structure.industry}</strong></span>
            <span>Complexity: <strong>{structure.complexity}</strong></span>
            <span>Line Items: <strong>{structure.metadata.totalLineItems}</strong></span>
            <span>Confidence: <strong>{Math.round(structure.metadata.confidence * 100)}%</strong></span>
          </div>
        </div>
        
        {/* Actions */}
        {!readonly && (
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => onExport?.(structure)}>
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
            <Button variant="outline">
              <Upload className="w-4 h-4 mr-2" />
              Import
            </Button>
            <Button onClick={() => onEdit?.(structure)}>
              <Edit3 className="w-4 h-4 mr-2" />
              Edit
            </Button>
          </div>
        )}
      </div>

      {/* Validation Issues */}
      {(structure.validation.errors.length > 0 || structure.validation.warnings.length > 0) && (
        <Card className="p-4">
          <h3 className="font-semibold text-gray-900 mb-3">Validation Issues</h3>
          
          {/* Errors */}
          {structure.validation.errors.map((error: WBSValidationError) => (
            <div key={error.id} className="flex items-start gap-2 mb-2 p-2 bg-red-50 border border-red-200 rounded">
              <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm text-red-800">{error.message}</p>
                {error.suggestedFix && (
                  <p className="text-xs text-red-600 mt-1">Suggestion: {error.suggestedFix}</p>
                )}
              </div>
            </div>
          ))}
          
          {/* Warnings */}
          {structure.validation.warnings.map((warning: WBSValidationWarning) => (
            <div key={warning.id} className="flex items-start gap-2 mb-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
              <Info className="w-4 h-4 text-yellow-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm text-yellow-800">{warning.message}</p>
                {warning.recommendation && (
                  <p className="text-xs text-yellow-600 mt-1">Recommendation: {warning.recommendation}</p>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}

      {/* Categories */}
      <div className="space-y-4">
        {structure.categories.map(category => renderCategory(category))}
      </div>

      {/* Add Category Button */}
      {!readonly && (
        <Button
          variant="outline"
          size="lg"
          className="w-full border-dashed"
        >
          <Plus className="w-5 h-5 mr-2" />
          Add Category
        </Button>
      )}

      {/* Statistics */}
      <Card className="p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Structure Statistics</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{structure.categories.length}</div>
            <div className="text-sm text-gray-500">Categories</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{structure.metadata.totalLineItems}</div>
            <div className="text-sm text-gray-500">Line Items</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600">{structure.metadata.calculatedFields}</div>
            <div className="text-sm text-gray-500">Calculated Fields</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600">{structure.metadata.requiredFields}</div>
            <div className="text-sm text-gray-500">Required Fields</div>
          </div>
        </div>
        
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Completeness: </span>
              <span className="font-medium">{Math.round(structure.validation.completeness * 100)}%</span>
            </div>
            <div>
              <span className="text-gray-500">Consistency: </span>
              <span className="font-medium">{Math.round(structure.validation.consistency * 100)}%</span>
            </div>
            <div>
              <span className="text-gray-500">Industry Alignment: </span>
              <span className="font-medium">{Math.round(structure.validation.industryAlignment * 100)}%</span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}