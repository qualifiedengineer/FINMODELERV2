import React, { useState, useCallback, useEffect } from 'react'
import { 
  FileText, 
  Edit3, 
  Save, 
  Share2, 
  History, 
  Settings, 
  CheckCircle, 
  AlertTriangle,
  ArrowRight,
  Download,
  Upload,
  Copy,
  Star,
  BarChart3
} from 'lucide-react'
import { Button } from './ui/button'
import { Card } from './ui/card'
import { FinancialGrid } from './FinancialGrid'
import { DocumentGenerator } from './DocumentGenerator'
import { DocumentValidationPanel } from './DocumentValidationPanel'
import { DocumentCustomizationPanel } from './DocumentCustomizationPanel'
import { DocumentVersionControl } from './DocumentVersionControl'
import { DocumentAnalytics } from './DocumentAnalytics'
import { AppConfig } from './FinanceApp'

interface DocumentWorkflowIntegrationProps {
  onBack: () => void
  onStartOver: () => void
}

interface GeneratedDocument {
  id: string
  title: string
  type: string
  structure: any
  formulas: any
  grid: any
  confidence: number
  processingTime: number
  createdAt: Date
  updatedAt: Date
  version: number
  isTemplate: boolean
  tags: string[]
  metadata: DocumentMetadata
}

interface DocumentMetadata {
  industry: string
  complexity: 'basic' | 'intermediate' | 'advanced'
  lineItemCount: number
  formulaCount: number
  validationStatus: 'valid' | 'warning' | 'error'
  customizations: DocumentCustomization[]
}

interface DocumentCustomization {
  id: string
  type: 'line_item_added' | 'formula_modified' | 'structure_changed'
  description: string
  timestamp: Date
  userId?: string
}

type WorkflowStep = 'generate' | 'validate' | 'customize' | 'edit' | 'save' | 'share'

/**
 * Main component that integrates document generation with the existing financial grid system
 * Provides seamless transition from generation to editing with validation and customization
 */
export function DocumentWorkflowIntegration({ onBack, onStartOver }: DocumentWorkflowIntegrationProps) {
  const [currentStep, setCurrentStep] = useState<WorkflowStep>('generate')
  const [generatedDocument, setGeneratedDocument] = useState<GeneratedDocument | null>(null)
  const [validationResults, setValidationResults] = useState<any>(null)
  const [customizations, setCustomizations] = useState<DocumentCustomization[]>([])
  const [isEditing, setIsEditing] = useState(false)
  const [showAnalytics, setShowAnalytics] = useState(false)
  const [documentVersions, setDocumentVersions] = useState<GeneratedDocument[]>([])

  // Handle document generation completion
  const handleDocumentGenerated = useCallback(async (document: any) => {
    const generatedDoc: GeneratedDocument = {
      id: document.id || `doc_${Date.now()}`,
      title: document.title,
      type: document.type,
      structure: document.structure,
      formulas: document.formulas,
      grid: document.grid,
      confidence: document.confidence,
      processingTime: document.processingTime,
      createdAt: new Date(),
      updatedAt: new Date(),
      version: 1,
      isTemplate: false,
      tags: [],
      metadata: {
        industry: document.classification?.industry || 'general',
        complexity: document.classification?.complexity || 'intermediate',
        lineItemCount: document.grid?.rows?.length || document.structure?.lineItems?.length || 0,
        formulaCount: document.formulas?.formulas?.length || document.grid?.rows?.filter((row: any) => row.formula)?.length || 0,
        validationStatus: 'valid',
        customizations: []
      }
    }

    console.log('Generated document structure:', {
      hasGrid: !!document.grid,
      gridRows: document.grid?.rows?.length || 0,
      hasStructure: !!document.structure,
      structureLineItems: document.structure?.lineItems?.length || 0,
      hasFormulas: !!document.formulas,
      formulaCount: document.formulas?.formulas?.length || 0,
      calculatedLineItemCount: generatedDoc.metadata.lineItemCount,
      calculatedFormulaCount: generatedDoc.metadata.formulaCount
    })
    
    setGeneratedDocument(generatedDoc)
    
    // Automatically validate the generated document
    await validateDocument(generatedDoc)
    
    // Move to validation step
    setCurrentStep('validate')
    
    // Track analytics
    trackDocumentGeneration(generatedDoc)
  }, [])

  // Validate generated document
  const validateDocument = useCallback(async (document: GeneratedDocument) => {
    try {
      // Perform comprehensive validation
      const validation = await performDocumentValidation(document)
      setValidationResults(validation)
      
      // Update document metadata
      const updatedDocument = {
        ...document,
        metadata: {
          ...document.metadata,
          validationStatus: validation.status
        }
      }
      setGeneratedDocument(updatedDocument)
      
    } catch (error) {
      console.error('Document validation failed:', error)
      setValidationResults({
        status: 'error',
        errors: ['Validation failed. Please try regenerating the document.']
      })
    }
  }, [])

  // Handle document customization
  const handleDocumentCustomized = useCallback((customization: DocumentCustomization) => {
    setCustomizations(prev => [...prev, customization])
    
    if (generatedDocument) {
      const updatedDocument = {
        ...generatedDocument,
        metadata: {
          ...generatedDocument.metadata,
          customizations: [...generatedDocument.metadata.customizations, customization]
        },
        updatedAt: new Date()
      }
      setGeneratedDocument(updatedDocument)
    }
  }, [generatedDocument])

  // Convert generated document to AppConfig for FinancialGrid
  const convertToAppConfig = useCallback((document: GeneratedDocument): AppConfig => {
    return {
      statementType: mapDocumentTypeToStatementType(document.type),
      industry: document.metadata.industry,
      timeScale: 'Annual', // Default, can be customized
      companySize: 'Mid-Market' // Default, can be customized
    }
  }, [])

  // Convert generated document to financial grid data
  const convertToGridData = useCallback((document: GeneratedDocument) => {
    if (!document.grid) {
      // Generate default grid structure from WBS
      return generateGridFromWBS(document.structure)
    }
    return document.grid
  }, [])

  // Handle transition to editing mode
  const handleStartEditing = useCallback(() => {
    setIsEditing(true)
    setCurrentStep('edit')
  }, [])

  // Handle document save
  const handleSaveDocument = useCallback(async () => {
    if (!generatedDocument) return

    try {
      // Save document to local storage or backend
      await saveDocument(generatedDocument)
      
      // Update version history
      setDocumentVersions(prev => [...prev, generatedDocument])
      
      // Track analytics
      trackDocumentSave(generatedDocument)
      
      setCurrentStep('save')
    } catch (error) {
      console.error('Failed to save document:', error)
    }
  }, [generatedDocument])

  // Handle document sharing
  const handleShareDocument = useCallback(async () => {
    if (!generatedDocument) return

    try {
      // Generate shareable link or export
      const shareData = await generateShareableDocument(generatedDocument)
      
      // Copy to clipboard or open share dialog
      await navigator.clipboard.writeText(shareData.url)
      
      // Track analytics
      trackDocumentShare(generatedDocument)
      
      alert('Document link copied to clipboard!')
    } catch (error) {
      console.error('Failed to share document:', error)
    }
  }, [generatedDocument])

  // Handle template creation
  const handleCreateTemplate = useCallback(async () => {
    if (!generatedDocument) return

    try {
      const template = {
        ...generatedDocument,
        id: `template_${Date.now()}`,
        isTemplate: true,
        title: `${generatedDocument.title} Template`
      }

      await saveTemplate(template)
      trackTemplateCreation(template)
      
      alert('Template created successfully!')
    } catch (error) {
      console.error('Failed to create template:', error)
    }
  }, [generatedDocument])

  // Render workflow steps
  const renderWorkflowSteps = () => {
    const steps = [
      { id: 'generate', name: 'Generate', icon: FileText, completed: !!generatedDocument },
      { id: 'validate', name: 'Validate', icon: CheckCircle, completed: !!validationResults },
      { id: 'customize', name: 'Customize', icon: Settings, completed: customizations.length > 0 },
      { id: 'edit', name: 'Edit', icon: Edit3, completed: isEditing },
      { id: 'save', name: 'Save', icon: Save, completed: false },
      { id: 'share', name: 'Share', icon: Share2, completed: false }
    ]

    return (
      <div className="flex items-center justify-center space-x-4 mb-8">
        {steps.map((step, index) => {
          const Icon = step.icon
          const isActive = currentStep === step.id
          const isCompleted = step.completed
          
          return (
            <div key={step.id} className="flex items-center">
              <div className={`
                flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all
                ${isActive 
                  ? 'bg-blue-600 border-blue-600 text-white' 
                  : isCompleted 
                    ? 'bg-green-600 border-green-600 text-white'
                    : 'bg-gray-100 border-gray-300 text-gray-500'
                }
              `}>
                <Icon className="w-5 h-5" />
              </div>
              <span className={`ml-2 text-sm font-medium ${
                isActive ? 'text-blue-600' : isCompleted ? 'text-green-600' : 'text-gray-500'
              }`}>
                {step.name}
              </span>
              {index < steps.length - 1 && (
                <ArrowRight className="w-4 h-4 text-gray-400 mx-4" />
              )}
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button variant="outline" onClick={onBack}>
                ← Back
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  {generatedDocument ? generatedDocument.title : 'AI Document Generator'}
                </h1>
                <p className="text-gray-600">
                  {generatedDocument 
                    ? `${generatedDocument.type} • Version ${generatedDocument.version}`
                    : 'Create and customize financial documents with AI'
                  }
                </p>
              </div>
            </div>
            
            <div className="flex items-center space-x-3">
              {generatedDocument && (
                <>
                  <Button variant="outline" onClick={() => setShowAnalytics(true)}>
                    <BarChart3 className="w-4 h-4 mr-2" />
                    Analytics
                  </Button>
                  <Button variant="outline" onClick={handleCreateTemplate}>
                    <Star className="w-4 h-4 mr-2" />
                    Save as Template
                  </Button>
                  <Button variant="outline" onClick={handleShareDocument}>
                    <Share2 className="w-4 h-4 mr-2" />
                    Share
                  </Button>
                  <Button onClick={handleSaveDocument}>
                    <Save className="w-4 h-4 mr-2" />
                    Save
                  </Button>
                </>
              )}
              <Button variant="outline" onClick={onStartOver}>
                Start Over
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Workflow Steps */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        {renderWorkflowSteps()}
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 pb-6">
        {currentStep === 'generate' && (
          <DocumentGenerator
            onDocumentGenerated={handleDocumentGenerated}
            onClose={onBack}
          />
        )}

        {currentStep === 'validate' && generatedDocument && validationResults && (
          <DocumentValidationPanel
            document={generatedDocument}
            validationResults={validationResults}
            onValidationComplete={() => setCurrentStep('customize')}
            onRegenerate={() => setCurrentStep('generate')}
          />
        )}

        {currentStep === 'customize' && generatedDocument && (
          <DocumentCustomizationPanel
            document={generatedDocument}
            onCustomizationComplete={handleDocumentCustomized}
            onStartEditing={handleStartEditing}
          />
        )}

        {currentStep === 'edit' && generatedDocument && (
          <div className="space-y-6">
            {/* Document Info Panel */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    {generatedDocument.title}
                  </h3>
                  <p className="text-gray-600">
                    Generated with {Math.round(generatedDocument.confidence * 100)}% confidence
                  </p>
                </div>
                <div className="flex items-center space-x-2">
                  <span className={`
                    px-3 py-1 rounded-full text-sm font-medium
                    ${generatedDocument.metadata.validationStatus === 'valid' 
                      ? 'bg-green-100 text-green-700'
                      : generatedDocument.metadata.validationStatus === 'warning'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-red-100 text-red-700'
                    }
                  `}>
                    {generatedDocument.metadata.validationStatus}
                  </span>
                  <span className="text-sm text-gray-500">
                    {generatedDocument.metadata.lineItemCount} line items
                  </span>
                </div>
              </div>
            </Card>

            {/* Financial Grid */}
            <FinancialGrid
              config={convertToAppConfig(generatedDocument)}
              onBack={() => setCurrentStep('customize')}
              onStartOver={onStartOver}
            />
          </div>
        )}

        {currentStep === 'save' && (
          <Card className="p-8 text-center">
            <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
            <h3 className="text-2xl font-semibold text-gray-900 mb-2">
              Document Saved Successfully!
            </h3>
            <p className="text-gray-600 mb-6">
              Your financial document has been saved and is ready to use.
            </p>
            <div className="flex items-center justify-center space-x-4">
              <Button onClick={handleStartEditing}>
                <Edit3 className="w-4 h-4 mr-2" />
                Continue Editing
              </Button>
              <Button variant="outline" onClick={handleShareDocument}>
                <Share2 className="w-4 h-4 mr-2" />
                Share Document
              </Button>
              <Button variant="outline" onClick={onStartOver}>
                Create New Document
              </Button>
            </div>
          </Card>
        )}
      </div>

      {/* Version Control Panel */}
      {documentVersions.length > 0 && (
        <DocumentVersionControl
          versions={documentVersions}
          currentDocument={generatedDocument}
          onVersionSelect={(version) => setGeneratedDocument(version)}
        />
      )}

      {/* Analytics Panel */}
      {showAnalytics && generatedDocument && (
        <DocumentAnalytics
          document={generatedDocument}
          onClose={() => setShowAnalytics(false)}
        />
      )}
    </div>
  )
}

// Helper functions
function mapDocumentTypeToStatementType(documentType: string): any {
  const mapping: Record<string, any> = {
    'profitability-analysis': 'income-statement',
    'break-even-analysis': 'income-statement',
    'cash-flow-forecast': 'cash-flow-statement',
    'roi-analysis': 'income-statement',
    'budget-variance': 'income-statement',
    'sensitivity-analysis': 'income-statement'
  }
  
  return mapping[documentType] || 'income-statement'
}

function generateGridFromWBS(structure: any) {
  // Convert WBS structure to grid format
  return {
    columns: ['TTM', '2024', '2025', '2026', '2027'],
    rows: structure?.lineItems?.map((item: any) => ({
      name: item.name,
      values: [0, 0, 0, 0, 0],
      isCalculated: item.isCalculated,
      formula: item.formula,
      category: item.category
    })) || []
  }
}

async function performDocumentValidation(document: GeneratedDocument) {
  // Simulate validation logic
  await new Promise(resolve => setTimeout(resolve, 1000))
  
  const errors = []
  const warnings = []
  
  // Check for missing formulas
  if (document.metadata.formulaCount === 0) {
    warnings.push('No formulas detected. Consider adding calculations.')
  }
  
  // Check for empty structure
  if (document.metadata.lineItemCount === 0) {
    errors.push('Document structure is empty.')
  }
  
  return {
    status: errors.length > 0 ? 'error' : warnings.length > 0 ? 'warning' : 'valid',
    errors,
    warnings,
    suggestions: [
      'Consider adding more detailed line items',
      'Review formula dependencies',
      'Validate industry-specific requirements'
    ]
  }
}

async function saveDocument(document: GeneratedDocument) {
  // Save to localStorage for now - can be enhanced with backend API
  const savedDocuments = JSON.parse(localStorage.getItem('savedDocuments') || '[]')
  savedDocuments.push(document)
  localStorage.setItem('savedDocuments', JSON.stringify(savedDocuments))
}

async function saveTemplate(template: GeneratedDocument) {
  // Save template to localStorage
  const savedTemplates = JSON.parse(localStorage.getItem('savedTemplates') || '[]')
  savedTemplates.push(template)
  localStorage.setItem('savedTemplates', JSON.stringify(savedTemplates))
}

async function generateShareableDocument(document: GeneratedDocument) {
  // Generate shareable link or export data
  return {
    url: `${window.location.origin}/shared/${document.id}`,
    exportData: JSON.stringify(document, null, 2)
  }
}

// Analytics tracking functions
function trackDocumentGeneration(document: GeneratedDocument) {
  console.log('Document generated:', document.type, document.confidence)
}

function trackDocumentSave(document: GeneratedDocument) {
  console.log('Document saved:', document.id)
}

function trackDocumentShare(document: GeneratedDocument) {
  console.log('Document shared:', document.id)
}

function trackTemplateCreation(template: GeneratedDocument) {
  console.log('Template created:', template.id)
}