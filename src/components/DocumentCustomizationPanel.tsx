import React, { useState, useCallback } from 'react'
import { 
  Plus, 
  Minus, 
  Edit3, 
  Save, 
  ArrowRight,
  Settings,
  Calculator,
  FileText,
  Trash2,
  Copy,
  Move,
  ChevronDown,
  ChevronRight
} from 'lucide-react'
import { Button } from './ui/button'
import { Card } from './ui/card'

interface DocumentCustomizationPanelProps {
  document: any
  onCustomizationComplete: (customization: any) => void
  onStartEditing: () => void
}

interface LineItem {
  id: string
  name: string
  displayName: string
  dataType: string
  isCalculated: boolean
  isRequired: boolean
  category: string
  formula?: string
  description?: string
}

interface Category {
  id: string
  name: string
  displayName: string
  lineItems: LineItem[]
  isExpanded: boolean
}

/**
 * Document Customization Panel
 * Allows users to modify the generated document structure before editing
 */
export function DocumentCustomizationPanel({ 
  document, 
  onCustomizationComplete, 
  onStartEditing 
}: DocumentCustomizationPanelProps) {
  const [categories, setCategories] = useState<Category[]>(
    document.structure?.categories?.map((cat: any) => ({
      ...cat,
      isExpanded: true
    })) || []
  )
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set())
  const [isEditing, setIsEditing] = useState<string | null>(null)
  const [editingValue, setEditingValue] = useState('')
  const [customizations, setCustomizations] = useState<any[]>([])

  // Toggle category expansion
  const toggleCategory = useCallback((categoryId: string) => {
    setCategories(prev => prev.map(cat => 
      cat.id === categoryId 
        ? { ...cat, isExpanded: !cat.isExpanded }
        : cat
    ))
  }, [])

  // Select/deselect items
  const toggleItemSelection = useCallback((itemId: string) => {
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

  // Add new line item
  const addLineItem = useCallback((categoryId: string) => {
    const newItem: LineItem = {
      id: `li_custom_${Date.now()}`,
      name: `custom_item_${Date.now()}`,
      displayName: 'New Line Item',
      dataType: 'currency',
      isCalculated: false,
      isRequired: false,
      category: categoryId,
      description: 'Custom line item'
    }

    setCategories(prev => prev.map(cat => 
      cat.id === categoryId 
        ? { ...cat, lineItems: [...cat.lineItems, newItem] }
        : cat
    ))

    const customization = {
      id: `custom_${Date.now()}`,
      type: 'line_item_added',
      description: `Added line item: ${newItem.displayName}`,
      timestamp: new Date(),
      details: { categoryId, lineItem: newItem }
    }

    setCustomizations(prev => [...prev, customization])
    onCustomizationComplete(customization)
  }, [onCustomizationComplete])

  // Remove selected items
  const removeSelectedItems = useCallback(() => {
    if (selectedItems.size === 0) return

    const itemsToRemove = Array.from(selectedItems)
    
    setCategories(prev => prev.map(cat => ({
      ...cat,
      lineItems: cat.lineItems.filter(item => !selectedItems.has(item.id))
    })))

    const customization = {
      id: `custom_${Date.now()}`,
      type: 'line_items_removed',
      description: `Removed ${itemsToRemove.length} line items`,
      timestamp: new Date(),
      details: { removedItems: itemsToRemove }
    }

    setCustomizations(prev => [...prev, customization])
    onCustomizationComplete(customization)
    setSelectedItems(new Set())
  }, [selectedItems, onCustomizationComplete])

  // Start editing item name
  const startEditing = useCallback((itemId: string, currentValue: string) => {
    setIsEditing(itemId)
    setEditingValue(currentValue)
  }, [])

  // Save edited item name
  const saveEdit = useCallback(() => {
    if (!isEditing) return

    setCategories(prev => prev.map(cat => ({
      ...cat,
      lineItems: cat.lineItems.map(item => 
        item.id === isEditing 
          ? { ...item, displayName: editingValue }
          : item
      )
    })))

    const customization = {
      id: `custom_${Date.now()}`,
      type: 'line_item_modified',
      description: `Modified line item name to: ${editingValue}`,
      timestamp: new Date(),
      details: { itemId: isEditing, newName: editingValue }
    }

    setCustomizations(prev => [...prev, customization])
    onCustomizationComplete(customization)
    
    setIsEditing(null)
    setEditingValue('')
  }, [isEditing, editingValue, onCustomizationComplete])

  // Cancel editing
  const cancelEdit = useCallback(() => {
    setIsEditing(null)
    setEditingValue('')
  }, [])

  // Toggle calculated status
  const toggleCalculated = useCallback((itemId: string) => {
    setCategories(prev => prev.map(cat => ({
      ...cat,
      lineItems: cat.lineItems.map(item => 
        item.id === itemId 
          ? { ...item, isCalculated: !item.isCalculated }
          : item
      )
    })))

    const customization = {
      id: `custom_${Date.now()}`,
      type: 'formula_modified',
      description: `Toggled calculated status for line item`,
      timestamp: new Date(),
      details: { itemId }
    }

    setCustomizations(prev => [...prev, customization])
    onCustomizationComplete(customization)
  }, [onCustomizationComplete])

  // Add new category
  const addCategory = useCallback(() => {
    const newCategory: Category = {
      id: `cat_custom_${Date.now()}`,
      name: `custom_category_${Date.now()}`,
      displayName: 'New Category',
      lineItems: [],
      isExpanded: true
    }

    setCategories(prev => [...prev, newCategory])

    const customization = {
      id: `custom_${Date.now()}`,
      type: 'structure_changed',
      description: `Added category: ${newCategory.displayName}`,
      timestamp: new Date(),
      details: { category: newCategory }
    }

    setCustomizations(prev => [...prev, customization])
    onCustomizationComplete(customization)
  }, [onCustomizationComplete])

  const totalLineItems = categories.reduce((sum, cat) => sum + cat.lineItems.length, 0)
  const calculatedItems = categories.reduce((sum, cat) => 
    sum + cat.lineItems.filter(item => item.isCalculated).length, 0
  )

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Customize Document Structure
            </h2>
            <p className="text-gray-600">
              Modify the generated structure before editing your financial model
            </p>
          </div>
          
          <div className="flex items-center space-x-3">
            <Button variant="outline" onClick={addCategory}>
              <Plus className="w-4 h-4 mr-2" />
              Add Category
            </Button>
            
            <Button onClick={onStartEditing}>
              Start Editing
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="flex items-center space-x-2">
              <FileText className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-medium text-blue-800">Categories</span>
            </div>
            <p className="text-lg font-semibold text-blue-900 mt-1">{categories.length}</p>
          </div>
          
          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
            <div className="flex items-center space-x-2">
              <Settings className="w-4 h-4 text-green-600" />
              <span className="text-sm font-medium text-green-800">Line Items</span>
            </div>
            <p className="text-lg font-semibold text-green-900 mt-1">{totalLineItems}</p>
          </div>
          
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
            <div className="flex items-center space-x-2">
              <Calculator className="w-4 h-4 text-purple-600" />
              <span className="text-sm font-medium text-purple-800">Calculated</span>
            </div>
            <p className="text-lg font-semibold text-purple-900 mt-1">{calculatedItems}</p>
          </div>
          
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
            <div className="flex items-center space-x-2">
              <Edit3 className="w-4 h-4 text-orange-600" />
              <span className="text-sm font-medium text-orange-800">Customizations</span>
            </div>
            <p className="text-lg font-semibold text-orange-900 mt-1">{customizations.length}</p>
          </div>
        </div>
      </Card>

      {/* Toolbar */}
      {selectedItems.size > 0 && (
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">
              {selectedItems.size} item{selectedItems.size !== 1 ? 's' : ''} selected
            </span>
            
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" onClick={() => setSelectedItems(new Set())}>
                Clear Selection
              </Button>
              <Button variant="outline" size="sm" onClick={removeSelectedItems}>
                <Trash2 className="w-4 h-4 mr-1" />
                Remove Selected
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Structure Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Structure */}
        <div className="lg:col-span-2 space-y-4">
          {categories.map((category) => (
            <Card key={category.id} className="overflow-hidden">
              {/* Category Header */}
              <div className="bg-gray-50 border-b p-4">
                <div className="flex items-center justify-between w-full">
                  <button
                    onClick={() => toggleCategory(category.id)}
                    className="flex items-center space-x-3 flex-1 text-left"
                  >
                    {category.isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-gray-500" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-gray-500" />
                    )}
                    <h3 className="font-semibold text-gray-900">{category.displayName}</h3>
                    <span className="text-sm text-gray-500">
                      ({category.lineItems.length} items)
                    </span>
                  </button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      addLineItem(category.id)
                    }}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Item
                  </Button>
                </div>
              </div>

              {/* Category Content */}
              {category.isExpanded && (
                <div className="p-4">
                  {category.lineItems.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No line items in this category</p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-2"
                        onClick={() => addLineItem(category.id)}
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        Add First Item
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {category.lineItems.map((item) => (
                        <div
                          key={item.id}
                          className={`flex items-center space-x-3 p-3 border rounded-lg transition-colors ${
                            selectedItems.has(item.id)
                              ? 'bg-blue-50 border-blue-200'
                              : 'bg-white border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          {/* Selection Checkbox */}
                          <input
                            type="checkbox"
                            checked={selectedItems.has(item.id)}
                            onChange={() => toggleItemSelection(item.id)}
                            className="rounded border-gray-300"
                          />

                          {/* Item Content */}
                          <div className="flex-1 min-w-0">
                            {isEditing === item.id ? (
                              <div className="flex items-center space-x-2">
                                <input
                                  type="text"
                                  value={editingValue}
                                  onChange={(e) => setEditingValue(e.target.value)}
                                  className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm"
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') saveEdit()
                                    if (e.key === 'Escape') cancelEdit()
                                  }}
                                  autoFocus
                                />
                                <Button size="sm" onClick={saveEdit}>
                                  <Save className="w-3 h-3" />
                                </Button>
                                <Button variant="outline" size="sm" onClick={cancelEdit}>
                                  ×
                                </Button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                  <span className="font-medium text-gray-900">
                                    {item.displayName}
                                  </span>
                                  
                                  <div className="flex items-center space-x-2">
                                    <span className={`px-2 py-1 text-xs rounded-full ${
                                      item.dataType === 'currency' 
                                        ? 'bg-green-100 text-green-700'
                                        : item.dataType === 'percentage'
                                          ? 'bg-blue-100 text-blue-700'
                                          : 'bg-gray-100 text-gray-700'
                                    }`}>
                                      {item.dataType}
                                    </span>
                                    
                                    {item.isCalculated && (
                                      <span className="px-2 py-1 text-xs bg-purple-100 text-purple-700 rounded-full">
                                        calculated
                                      </span>
                                    )}
                                    
                                    {item.isRequired && (
                                      <span className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded-full">
                                        required
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center space-x-1">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => startEditing(item.id, item.displayName)}
                                  >
                                    <Edit3 className="w-3 h-3" />
                                  </Button>
                                  
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => toggleCalculated(item.id)}
                                    title="Toggle calculated status"
                                  >
                                    <Calculator className="w-3 h-3" />
                                  </Button>
                                </div>
                              </div>
                            )}
                            
                            {item.description && (
                              <p className="text-sm text-gray-500 mt-1">{item.description}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Card>
          ))}

          {categories.length === 0 && (
            <Card className="p-8 text-center">
              <FileText className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                No Categories Found
              </h3>
              <p className="text-gray-600 mb-4">
                Start by adding a category to organize your line items.
              </p>
              <Button onClick={addCategory}>
                <Plus className="w-4 h-4 mr-2" />
                Add First Category
              </Button>
            </Card>
          )}
        </div>

        {/* Customization History */}
        <div className="space-y-4">
          <Card className="p-4">
            <h3 className="font-semibold text-gray-900 mb-3">Customization History</h3>
            
            {customizations.length === 0 ? (
              <p className="text-sm text-gray-500">No customizations yet</p>
            ) : (
              <div className="space-y-2">
                {customizations.slice(-5).map((customization) => (
                  <div key={customization.id} className="text-sm p-2 bg-gray-50 rounded">
                    <p className="font-medium text-gray-900">{customization.type.replace('_', ' ')}</p>
                    <p className="text-gray-600">{customization.description}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {customization.timestamp.toLocaleTimeString()}
                    </p>
                  </div>
                ))}
                
                {customizations.length > 5 && (
                  <p className="text-xs text-gray-500 text-center">
                    +{customizations.length - 5} more customizations
                  </p>
                )}
              </div>
            )}
          </Card>

          {/* Quick Actions */}
          <Card className="p-4">
            <h3 className="font-semibold text-gray-900 mb-3">Quick Actions</h3>
            <div className="space-y-2">
              <Button variant="outline" size="sm" className="w-full justify-start">
                <Copy className="w-4 h-4 mr-2" />
                Duplicate Selected
              </Button>
              <Button variant="outline" size="sm" className="w-full justify-start">
                <Move className="w-4 h-4 mr-2" />
                Move to Category
              </Button>
              <Button variant="outline" size="sm" className="w-full justify-start">
                <Calculator className="w-4 h-4 mr-2" />
                Add Formula
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {/* Footer Actions */}
      <Card className="p-6">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600">
            {customizations.length > 0 
              ? `${customizations.length} customizations applied. Ready to start editing.`
              : 'No customizations made. You can proceed to editing or make changes above.'
            }
          </div>
          
          <div className="flex items-center space-x-3">
            <Button variant="outline">
              Reset to Original
            </Button>
            
            <Button onClick={onStartEditing}>
              Start Editing
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}