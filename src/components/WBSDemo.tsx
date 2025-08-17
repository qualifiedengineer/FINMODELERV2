import React, { useState } from 'react'
import { Button } from './ui/button'
import { Card } from './ui/card'
import { WBSGenerator } from './WBSGenerator'
import { WBSViewer } from './WBSViewer'
import { WBSStructure } from '../types/wbs'
import { Sparkles, Eye, Plus } from 'lucide-react'

/**
 * Demo component for WBS functionality
 */
export function WBSDemo() {
  const [currentView, setCurrentView] = useState<'menu' | 'generator' | 'viewer'>('menu')
  const [generatedStructure, setGeneratedStructure] = useState<WBSStructure | null>(null)

  // Handle structure generation
  const handleStructureGenerated = (structure: WBSStructure) => {
    setGeneratedStructure(structure)
    setCurrentView('viewer')
  }

  // Sample WBS structure for demo
  const sampleStructure: WBSStructure = {
    id: 'sample_wbs_1',
    documentType: 'profitability-analysis',
    title: 'Sample Profitability Analysis',
    description: 'A comprehensive profitability analysis for a SaaS company',
    industry: 'saas',
    complexity: 'intermediate',
    categories: [
      {
        id: 'cat_revenue',
        name: 'revenue',
        displayName: 'Revenue',
        description: 'Revenue streams and income sources',
        level: 1,
        parentId: undefined,
        children: [],
        lineItems: [
          {
            id: 'li_mrr',
            name: 'monthly_recurring_revenue',
            displayName: 'Monthly Recurring Revenue (MRR)',
            description: 'Predictable monthly revenue from subscriptions',
            dataType: 'currency',
            isCalculated: true,
            isRequired: true,
            category: 'cat_revenue',
            order: 1,
            level: 1,
            formula: 'Active_Customers * Average_Subscription_Price',
            dependencies: ['Active_Customers', 'Average_Subscription_Price'],
            validationRules: [
              {
                id: 'val_mrr_req',
                type: 'required',
                message: 'MRR is required for SaaS analysis',
                params: {},
                severity: 'error'
              }
            ],
            formatting: [
              {
                id: 'fmt_mrr_curr',
                type: 'currency',
                decimals: 2,
                showCurrency: true,
                currencySymbol: '$',
                thousandsSeparator: true
              }
            ],
            industryRelevance: 1.0,
            complexityLevel: 'intermediate',
            examples: ['$50,000', '$125,000', '$250,000']
          },
          {
            id: 'li_arr',
            name: 'annual_recurring_revenue',
            displayName: 'Annual Recurring Revenue (ARR)',
            description: 'Annualized recurring revenue',
            dataType: 'currency',
            isCalculated: true,
            isRequired: true,
            category: 'cat_revenue',
            order: 2,
            level: 1,
            formula: 'MRR * 12',
            dependencies: ['monthly_recurring_revenue'],
            validationRules: [],
            formatting: [
              {
                id: 'fmt_arr_curr',
                type: 'currency',
                decimals: 0,
                showCurrency: true,
                currencySymbol: '$',
                thousandsSeparator: true
              }
            ],
            industryRelevance: 1.0,
            complexityLevel: 'basic',
            examples: ['$600,000', '$1,500,000', '$3,000,000']
          }
        ],
        order: 1,
        isCollapsible: true,
        isExpanded: true,
        categoryType: 'section',
        industrySpecific: true,
        required: true
      },
      {
        id: 'cat_costs',
        name: 'costs',
        displayName: 'Costs',
        description: 'Cost structure and expenses',
        level: 1,
        parentId: undefined,
        children: [],
        lineItems: [
          {
            id: 'li_cac',
            name: 'customer_acquisition_cost',
            displayName: 'Customer Acquisition Cost (CAC)',
            description: 'Average cost to acquire a new customer',
            dataType: 'currency',
            isCalculated: true,
            isRequired: true,
            category: 'cat_costs',
            order: 1,
            level: 1,
            formula: 'Sales_Marketing_Spend / New_Customers_Acquired',
            dependencies: ['Sales_Marketing_Spend', 'New_Customers_Acquired'],
            validationRules: [],
            formatting: [
              {
                id: 'fmt_cac_curr',
                type: 'currency',
                decimals: 2,
                showCurrency: true,
                currencySymbol: '$',
                thousandsSeparator: true
              }
            ],
            industryRelevance: 0.9,
            complexityLevel: 'intermediate',
            examples: ['$150', '$300', '$500']
          }
        ],
        order: 2,
        isCollapsible: true,
        isExpanded: true,
        categoryType: 'section',
        industrySpecific: true,
        required: true
      }
    ],
    metadata: {
      generatedAt: new Date(),
      generatedBy: 'ai',
      industry: 'saas',
      documentType: 'profitability-analysis',
      complexity: 'intermediate',
      estimatedCompletionTime: 45,
      totalLineItems: 3,
      calculatedFields: 3,
      requiredFields: 3,
      confidence: 0.85,
      customizations: []
    },
    validation: {
      isValid: true,
      errors: [],
      warnings: [
        {
          id: 'warn_ltv_missing',
          type: 'best_practice',
          message: 'Consider adding Customer Lifetime Value (LTV) for complete SaaS analysis',
          location: { path: 'revenue' },
          impact: 'medium',
          recommendation: 'Add LTV calculation to better understand customer value'
        }
      ],
      suggestions: [
        {
          id: 'sug_ltv_cac_ratio',
          type: 'add_item',
          title: 'Add LTV/CAC Ratio',
          description: 'Include LTV/CAC ratio for SaaS unit economics',
          benefit: 'Better understanding of customer economics',
          effort: 'low',
          priority: 8,
          autoApplicable: true
        }
      ],
      completeness: 0.75,
      consistency: 0.9,
      industryAlignment: 0.85
    },
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date()
  }

  // Render menu
  const renderMenu = () => (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-2 mb-4">
          <div className="p-3 bg-gradient-to-r from-purple-500 to-blue-500 rounded-xl">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
        </div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
          WBS Generator Demo
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          Explore the Work Breakdown Structure generation capabilities
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6">
          <div className="text-center space-y-4">
            <div className="p-3 bg-blue-100 rounded-full w-fit mx-auto">
              <Plus className="w-8 h-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900">Generate New WBS</h3>
            <p className="text-gray-600">
              Create a new Work Breakdown Structure using AI-powered generation
            </p>
            <Button
              onClick={() => setCurrentView('generator')}
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Generate WBS
            </Button>
          </div>
        </Card>

        <Card className="p-6">
          <div className="text-center space-y-4">
            <div className="p-3 bg-green-100 rounded-full w-fit mx-auto">
              <Eye className="w-8 h-8 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900">View Sample WBS</h3>
            <p className="text-gray-600">
              Explore a sample SaaS profitability analysis structure
            </p>
            <Button
              onClick={() => {
                setGeneratedStructure(sampleStructure)
                setCurrentView('viewer')
              }}
              variant="outline"
              className="w-full"
            >
              <Eye className="w-4 h-4 mr-2" />
              View Sample
            </Button>
          </div>
        </Card>
      </div>

      <Card className="p-6 bg-blue-50 border-blue-200">
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-blue-900">Features Demonstrated</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-medium text-blue-800">Generation Features</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• AI-powered structure creation</li>
                <li>• Industry-specific templates</li>
                <li>• Configurable complexity levels</li>
                <li>• Formula generation</li>
                <li>• Validation rules</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="font-medium text-blue-800">Management Features</h4>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Interactive structure viewer</li>
                <li>• Validation and error checking</li>
                <li>• Export/import capabilities</li>
                <li>• Structure optimization</li>
                <li>• Industry standards alignment</li>
              </ul>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      {currentView === 'menu' && renderMenu()}
      
      {currentView === 'generator' && (
        <WBSGenerator
          onStructureGenerated={handleStructureGenerated}
          onClose={() => setCurrentView('menu')}
        />
      )}
      
      {currentView === 'viewer' && generatedStructure && (
        <div className="max-w-6xl mx-auto p-6">
          <div className="mb-6">
            <Button
              variant="outline"
              onClick={() => setCurrentView('menu')}
            >
              ← Back to Menu
            </Button>
          </div>
          
          <WBSViewer
            structure={generatedStructure}
            onEdit={(structure) => {
              console.log('Edit structure:', structure)
            }}
            onExport={(structure) => {
              console.log('Export structure:', structure)
            }}
          />
        </div>
      )}
    </div>
  )
}