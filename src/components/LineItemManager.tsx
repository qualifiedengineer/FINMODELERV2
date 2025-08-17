import { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  Filter, 
  ChevronDown, 
  ChevronRight, 
  Calculator,
  Sparkles,
  GripVertical,
  Eye,
  EyeOff
} from 'lucide-react'
import { RootState } from '@/store/store'
import { addLineItem, updateLineItem, removeLineItem } from '@/store/slices/financialModelSlice'
import { LineItem, LineItemTemplate } from '@/types/financial'
import { ValidationUtils } from '@/lib/validation'
import { getLineItemsForTemplate } from '@/data/statementTemplates'
import { useToast } from '@/hooks/use-toast'

interface LineItemManagerProps {
  onLineItemsChange?: (lineItems: LineItem[]) => void
}

export function LineItemManager({ onLineItemsChange }: LineItemManagerProps) {
  const dispatch = useDispatch()
  const { toast } = useToast()
  const { currentModel } = useSelector((state: RootState) => state.financialModel)
  
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [showOnlyRequired, setShowOnlyRequired] = useState(false)
  const [showOnlyCustom, setShowOnlyCustom] = useState(false)
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set())
  const [editingItem, setEditingItem] = useState<string | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [aiSuggestions, setAiSuggestions] = useState<LineItemTemplate[]>([])
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false)
  const [draggedItem, setDraggedItem] = useState<string | null>(null)

  const lineItems = currentModel.lineItems || []
  const outputType = currentModel.config?.outputType

  // Get template suggestions
  useEffect(() => {
    if (outputType) {
      const templateItems = getLineItemsForTemplate(outputType)
      setAiSuggestions(templateItems)
    }
  }, [outputType])

  // Fetch AI-powered suggestions
  const fetchAISuggestions = async () => {
    if (!outputType) return
    
    setIsLoadingSuggestions(true)
    try {
      const response = await fetch('/api/models/suggest-line-items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          statementType: outputType,
          industry: 'general',
          companySize: 'medium'
        })
      })
      
      if (response.ok) {
        const suggestions = await response.json()
        setAiSuggestions(suggestions)
      }
    } catch (error) {
      console.error('Failed to fetch AI suggestions:', error)
    } finally {
      setIsLoadingSuggestions(false)
    }
  }

  // Group line items by category
  const groupedLineItems = lineItems.reduce((groups, item) => {
    const category = item.category || 'Uncategorized'
    if (!groups[category]) {
      groups[category] = []
    }
    groups[category].push(item)
    return groups
  }, {} as Record<string, LineItem[]>)

  // Filter line items
  const filteredGroups = Object.entries(groupedLineItems).reduce((filtered, [category, items]) => {
    const filteredItems = items.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           item.displayName.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory
      const matchesRequired = !showOnlyRequired || item.isRequired
      const matchesCustom = !showOnlyCustom || item.isCustom
      
      return matchesSearch && matchesCategory && matchesRequired && matchesCustom
    })
    
    if (filteredItems.length > 0) {
      filtered[category] = filteredItems.sort((a, b) => a.sortOrder - b.sortOrder)
    }
    
    return filtered
  }, {} as Record<string, LineItem[]>)

  const categories = Array.from(new Set(lineItems.map(item => item.category || 'Uncategorized')))

  const toggleCategory = (category: string) => {
    const newExpanded = new Set(expandedCategories)
    if (newExpanded.has(category)) {
      newExpanded.delete(category)
    } else {
      newExpanded.add(category)
    }
    setExpandedCategories(newExpanded)
  }

  const handleAddLineItem = (template?: LineItemTemplate) => {
    const newItem: LineItem = {
      id: `item_${Date.now()}`,
      name: template?.name || '',
      displayName: template?.displayName || '',
      category: template?.category || 'Custom',
      subcategory: template?.subcategory,
      isCustom: !template,
      formula: template?.defaultFormula,
      description: template?.description || '',
      dataType: template?.dataType || 'currency',
      dependencies: [],
      isCalculated: !!template?.defaultFormula,
      isRequired: template?.isRequired || false,
      sortOrder: lineItems.length + 1,
      formatting: {
        decimals: template?.dataType === 'currency' ? 2 : template?.dataType === 'percentage' ? 1 : 0,
        showCurrency: template?.dataType === 'currency',
        showPercentage: template?.dataType === 'percentage',
        negativeInParentheses: template?.dataType === 'currency'
      }
    }

    dispatch(addLineItem(newItem))
    onLineItemsChange?.([...lineItems, newItem])
    
    if (!template) {
      setEditingItem(newItem.id)
    }
    
    setShowAddForm(false)
    
    toast({
      title: "Line Item Added",
      description: `${newItem.displayName || 'New line item'} has been added to your model`
    })
  }

  const handleUpdateLineItem = (id: string, updates: Partial<LineItem>) => {
    const validation = ValidationUtils.validateLineItem({ ...lineItems.find(item => item.id === id), ...updates })
    
    if (!validation.isValid) {
      toast({
        title: "Validation Error",
        description: validation.errors[0]?.message || "Please fix the validation errors",
        variant: "destructive"
      })
      return
    }

    const updatedItem = { ...lineItems.find(item => item.id === id)!, ...updates }
    dispatch(updateLineItem(updatedItem))
    
    const updatedLineItems = lineItems.map(item => item.id === id ? updatedItem : item)
    onLineItemsChange?.(updatedLineItems)
    
    setEditingItem(null)
  }

  const handleRemoveLineItem = (id: string) => {
    const item = lineItems.find(item => item.id === id)
    if (!item) return

    dispatch(removeLineItem(id))
    onLineItemsChange?.(lineItems.filter(item => item.id !== id))
    
    toast({
      title: "Line Item Removed",
      description: `${item.displayName} has been removed from your model`
    })
  }

  const handleDragStart = (itemId: string) => {
    setDraggedItem(itemId)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault()
    
    if (!draggedItem || draggedItem === targetId) {
      setDraggedItem(null)
      return
    }

    const draggedIndex = lineItems.findIndex(item => item.id === draggedItem)
    const targetIndex = lineItems.findIndex(item => item.id === targetId)
    
    if (draggedIndex === -1 || targetIndex === -1) return

    const reorderedItems = [...lineItems]
    const [draggedItemObj] = reorderedItems.splice(draggedIndex, 1)
    reorderedItems.splice(targetIndex, 0, draggedItemObj)
    
    // Update sort orders
    reorderedItems.forEach((item, index) => {
      item.sortOrder = index + 1
      dispatch(updateLineItem(item))
    })

    onLineItemsChange?.(reorderedItems)
    setDraggedItem(null)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                Line Item Management
              </CardTitle>
              <CardDescription>
                Configure the line items for your {outputType} model
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={fetchAISuggestions} disabled={isLoadingSuggestions}>
                <Sparkles className="h-4 w-4 mr-1" />
                {isLoadingSuggestions ? 'Loading...' : 'AI Suggestions'}
              </Button>
              <Button size="sm" onClick={() => setShowAddForm(true)}>
                <Plus className="h-4 w-4 mr-1" />
                Add Line Item
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* Filters and Search */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search line items..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div className="flex gap-2">
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-40">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map(category => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="required-only"
                  checked={showOnlyRequired}
                  onCheckedChange={setShowOnlyRequired}
                />
                <Label htmlFor="required-only" className="text-sm">Required only</Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="custom-only"
                  checked={showOnlyCustom}
                  onCheckedChange={setShowOnlyCustom}
                />
                <Label htmlFor="custom-only" className="text-sm">Custom only</Label>
              </div>
            </div>
          </div>

          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-primary">{lineItems.length}</div>
              <div className="text-sm text-muted-foreground">Total Items</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {lineItems.filter(item => item.isRequired).length}
              </div>
              <div className="text-sm text-muted-foreground">Required</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {lineItems.filter(item => item.isCalculated).length}
              </div>
              <div className="text-sm text-muted-foreground">Calculated</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {lineItems.filter(item => item.isCustom).length}
              </div>
              <div className="text-sm text-muted-foreground">Custom</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Line Items by Category */}
      <div className="space-y-4">
        {Object.entries(filteredGroups).map(([category, items]) => (
          <Card key={category}>
            <CardHeader 
              className="cursor-pointer hover:bg-muted/50 transition-colors"
              onClick={() => toggleCategory(category)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {expandedCategories.has(category) ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                  <CardTitle className="text-lg">{category}</CardTitle>
                  <Badge variant="secondary">{items.length}</Badge>
                </div>
                <div className="flex gap-1">
                  {items.some(item => item.isRequired) && (
                    <Badge variant="outline" className="text-xs">Required</Badge>
                  )}
                  {items.some(item => item.isCalculated) && (
                    <Badge variant="outline" className="text-xs">Calculated</Badge>
                  )}
                </div>
              </div>
            </CardHeader>

            {expandedCategories.has(category) && (
              <CardContent className="pt-0">
                <div className="space-y-2">
                  {items.map((item) => (
                    <LineItemRow
                      key={item.id}
                      item={item}
                      isEditing={editingItem === item.id}
                      onEdit={() => setEditingItem(item.id)}
                      onSave={(updates) => handleUpdateLineItem(item.id, updates)}
                      onCancel={() => setEditingItem(null)}
                      onDelete={() => handleRemoveLineItem(item.id)}
                      onDragStart={() => handleDragStart(item.id)}
                      onDragOver={handleDragOver}
                      onDrop={(e) => handleDrop(e, item.id)}
                      isDragging={draggedItem === item.id}
                    />
                  ))}
                </div>
              </CardContent>
            )}
          </Card>
        ))}
      </div>

      {/* AI Suggestions Panel */}
      {aiSuggestions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              Suggested Line Items
            </CardTitle>
            <CardDescription>
              Based on your {outputType} model, here are recommended line items
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {aiSuggestions
                .filter(suggestion => !lineItems.some(item => item.name === suggestion.name))
                .slice(0, 6)
                .map((suggestion) => (
                  <Card 
                    key={suggestion.name}
                    className="cursor-pointer hover:shadow-md transition-all border-dashed"
                    onClick={() => handleAddLineItem(suggestion)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-medium">{suggestion.displayName}</h4>
                          <p className="text-sm text-muted-foreground mb-2">
                            {suggestion.description}
                          </p>
                          <div className="flex gap-2">
                            <Badge variant="outline" className="text-xs">
                              {suggestion.category}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {suggestion.dataType}
                            </Badge>
                            {suggestion.isRequired && (
                              <Badge variant="secondary" className="text-xs">Required</Badge>
                            )}
                          </div>
                        </div>
                        <Plus className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add Form Modal */}
      {showAddForm && (
        <AddLineItemForm
          onAdd={handleAddLineItem}
          onCancel={() => setShowAddForm(false)}
          categories={categories}
        />
      )}
    </div>
  )
}

// Individual Line Item Row Component
interface LineItemRowProps {
  item: LineItem
  isEditing: boolean
  onEdit: () => void
  onSave: (updates: Partial<LineItem>) => void
  onCancel: () => void
  onDelete: () => void
  onDragStart: () => void
  onDragOver: (e: React.DragEvent) => void
  onDrop: (e: React.DragEvent) => void
  isDragging: boolean
}

function LineItemRow({ 
  item, 
  isEditing, 
  onEdit, 
  onSave, 
  onCancel, 
  onDelete,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging
}: LineItemRowProps) {
  const [editForm, setEditForm] = useState(item)

  if (isEditing) {
    return (
      <Card className="border-primary">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-xs">Display Name</Label>
              <Input
                value={editForm.displayName}
                onChange={(e) => setEditForm({ ...editForm, displayName: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs">Internal Name</Label>
              <Input
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs">Category</Label>
              <Input
                value={editForm.category}
                onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs">Data Type</Label>
              <Select
                value={editForm.dataType}
                onValueChange={(value: any) => setEditForm({ ...editForm, dataType: value })}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="currency">Currency</SelectItem>
                  <SelectItem value="percentage">Percentage</SelectItem>
                  <SelectItem value="number">Number</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="md:col-span-2">
              <Label className="text-xs">Description</Label>
              <Textarea
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                className="mt-1"
                rows={2}
              />
            </div>
            {editForm.isCalculated && (
              <div className="md:col-span-2">
                <Label className="text-xs">Formula</Label>
                <Input
                  value={editForm.formula || ''}
                  onChange={(e) => setEditForm({ ...editForm, formula: e.target.value })}
                  className="mt-1"
                  placeholder="e.g., revenue - expenses"
                />
              </div>
            )}
            <div className="md:col-span-2 flex gap-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id={`required-${item.id}`}
                  checked={editForm.isRequired}
                  onCheckedChange={(checked) => setEditForm({ ...editForm, isRequired: !!checked })}
                />
                <Label htmlFor={`required-${item.id}`} className="text-sm">Required</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id={`calculated-${item.id}`}
                  checked={editForm.isCalculated}
                  onCheckedChange={(checked) => setEditForm({ ...editForm, isCalculated: !!checked })}
                />
                <Label htmlFor={`calculated-${item.id}`} className="text-sm">Calculated</Label>
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" size="sm" onClick={onCancel}>
              Cancel
            </Button>
            <Button size="sm" onClick={() => onSave(editForm)}>
              Save Changes
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card 
      className={`transition-all ${isDragging ? 'opacity-50' : 'hover:shadow-sm'}`}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 flex-1">
            <GripVertical className="h-4 w-4 text-muted-foreground cursor-move" />
            
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h4 className="font-medium">{item.displayName}</h4>
                <code className="text-xs bg-muted px-1 rounded">{item.name}</code>
                {item.isRequired && <Badge variant="secondary" className="text-xs">Required</Badge>}
                {item.isCalculated && <Badge variant="outline" className="text-xs">Calculated</Badge>}
                {item.isCustom && <Badge variant="outline" className="text-xs">Custom</Badge>}
              </div>
              
              <p className="text-sm text-muted-foreground">{item.description}</p>
              
              {item.formula && (
                <div className="mt-2 p-2 bg-muted rounded text-xs font-mono">
                  {item.formula}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {item.dataType}
            </Badge>
            
            <Button variant="ghost" size="sm" onClick={onEdit}>
              <Edit className="h-4 w-4" />
            </Button>
            
            <Button variant="ghost" size="sm" onClick={onDelete} className="text-destructive">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// Add Line Item Form Component
interface AddLineItemFormProps {
  onAdd: (template?: LineItemTemplate) => void
  onCancel: () => void
  categories: string[]
}

function AddLineItemForm({ onAdd, onCancel, categories }: AddLineItemFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    displayName: '',
    category: '',
    description: '',
    dataType: 'currency' as const,
    isRequired: false,
    isCalculated: false,
    formula: ''
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    const template: LineItemTemplate = {
      name: formData.name,
      displayName: formData.displayName,
      category: formData.category,
      description: formData.description,
      dataType: formData.dataType,
      isRequired: formData.isRequired,
      defaultFormula: formData.isCalculated ? formData.formula : undefined
    }
    
    onAdd(template)
  }

  return (
    <Card className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-background p-6 rounded-lg shadow-lg max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-semibold mb-4">Add New Line Item</h3>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Display Name *</Label>
              <Input
                value={formData.displayName}
                onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                placeholder="e.g., Total Revenue"
                required
              />
            </div>
            <div>
              <Label>Internal Name *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., total_revenue"
                required
              />
            </div>
            <div>
              <Label>Category *</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => setFormData({ ...formData, category: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map(category => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                  <SelectItem value="Custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Data Type</Label>
              <Select
                value={formData.dataType}
                onValueChange={(value: any) => setFormData({ ...formData, dataType: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="currency">Currency</SelectItem>
                  <SelectItem value="percentage">Percentage</SelectItem>
                  <SelectItem value="number">Number</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label>Description</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe what this line item represents..."
              rows={3}
            />
          </div>

          <div className="flex gap-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="new-required"
                checked={formData.isRequired}
                onCheckedChange={(checked) => setFormData({ ...formData, isRequired: !!checked })}
              />
              <Label htmlFor="new-required">Required</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="new-calculated"
                checked={formData.isCalculated}
                onCheckedChange={(checked) => setFormData({ ...formData, isCalculated: !!checked })}
              />
              <Label htmlFor="new-calculated">Calculated</Label>
            </div>
          </div>

          {formData.isCalculated && (
            <div>
              <Label>Formula</Label>
              <Input
                value={formData.formula}
                onChange={(e) => setFormData({ ...formData, formula: e.target.value })}
                placeholder="e.g., revenue - expenses"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit">
              Add Line Item
            </Button>
          </div>
        </form>
      </div>
    </Card>
  )
}