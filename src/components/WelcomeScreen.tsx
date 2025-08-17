import React, { useState } from 'react'
import { StatementType } from './FinanceApp'
import { TrendingUp, BarChart3, PieChart, Sparkles, Wand2, ArrowRight, Zap } from 'lucide-react'
import { StreamlinedGridGenerator } from './StreamlinedGridGenerator'
import { DeterministicGridGenerator } from './DeterministicGridGenerator'
import { FastGridGenerator } from './FastGridGenerator'

interface WelcomeScreenProps {
  onStatementSelect: (statement: StatementType) => void
  onAIDocumentGenerated?: (document: any) => void
}

export function WelcomeScreen({ onStatementSelect, onAIDocumentGenerated }: WelcomeScreenProps) {
  const [showAIGenerator, setShowAIGenerator] = useState<false | 'ai' | 'streamlined' | 'fast' | 'deterministic'>(false)
  const statements = [
    {
      id: 'income-statement' as StatementType,
      title: 'Income Statement',
      description: 'Track revenue, expenses, and profitability over time',
      icon: TrendingUp,
      color: 'from-emerald-500 to-teal-600',
      hoverColor: 'hover:from-emerald-600 hover:to-teal-700'
    },
    {
      id: 'balance-sheet' as StatementType,
      title: 'Balance Sheet',
      description: 'Analyze assets, liabilities, and equity positions',
      icon: BarChart3,
      color: 'from-blue-500 to-indigo-600',
      hoverColor: 'hover:from-blue-600 hover:to-indigo-700'
    },
    {
      id: 'cash-flow-statement' as StatementType,
      title: 'Cash Flow Statement',
      description: 'Track cash flows from operating, investing, and financing activities',
      icon: PieChart,
      color: 'from-purple-500 to-pink-600',
      hoverColor: 'hover:from-purple-600 hover:to-pink-700'
    },
    {
      id: 'saas-business-model' as StatementType,
      title: 'SaaS Business Model',
      description: 'Comprehensive SaaS financial model with MRR, ARR, and key metrics',
      icon: Sparkles,
      color: 'from-orange-500 to-red-600',
      hoverColor: 'hover:from-orange-600 hover:to-red-700'
    }
  ]

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-4xl w-full">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center mb-6">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-3 rounded-2xl">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-5xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent mb-4">
            Financial Statement Builder
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Create professional financial statements in minutes. Choose your statement type to get started with industry-specific templates.
          </p>
        </div>

        {/* AI Generator Prompt Box */}
        <div className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-3xl p-8 shadow-xl border border-purple-100 mb-8">
          <div className="text-center mb-6">
            <div className="flex items-center justify-center mb-4">
              <div className="p-3 bg-gradient-to-r from-purple-500 to-blue-500 rounded-xl">
                <Wand2 className="w-6 h-6 text-white" />
              </div>
            </div>
            <h2 className="text-2xl font-semibold text-gray-800 mb-2">
              🆕 Try AI Document Generator
            </h2>
            <p className="text-gray-600 mb-6">
              Describe any financial document you need in plain English, and I'll create it for you with formulas and calculations
            </p>
            <button
              onClick={() => setShowAIGenerator('ai')}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-8 py-3 rounded-xl font-medium transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl"
            >
              <Sparkles className="w-5 h-5" />
              Generate with AI
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          
          {/* Example prompts preview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div className="bg-white/60 p-3 rounded-lg">
              <p className="text-gray-700 italic">"Create a profitability analysis for my SaaS startup"</p>
            </div>
            <div className="bg-white/60 p-3 rounded-lg">
              <p className="text-gray-700 italic">"Generate a break-even analysis for manufacturing"</p>
            </div>
            <div className="bg-white/60 p-3 rounded-lg">
              <p className="text-gray-700 italic">"Build a cash flow forecast with seasonality"</p>
            </div>
          </div>
        </div>

        {/* FAST Generator - WORKS IMMEDIATELY */}
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-3xl p-8 shadow-xl border border-green-100 mb-8">
          <div className="text-center mb-6">
            <div className="flex items-center justify-center mb-4">
              <div className="p-3 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl">
                <Zap className="w-6 h-6 text-white" />
              </div>
            </div>
            <h2 className="text-2xl font-semibold text-gray-800 mb-2">
              ⚡ FAST Grid Generator - WORKS IMMEDIATELY!
            </h2>
            <p className="text-gray-600 mb-6">
              Template-based generation with instant results - no AI delays, no timeouts, just works!
            </p>
            <button
              onClick={() => setShowAIGenerator('fast')}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white px-8 py-3 rounded-xl font-medium transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl"
            >
              <Zap className="w-5 h-5" />
              Generate INSTANTLY
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Streamlined Generator */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-3xl p-8 shadow-xl border border-blue-100 mb-8">
          <div className="text-center mb-6">
            <div className="flex items-center justify-center mb-4">
              <div className="p-3 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-xl">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
            </div>
            <h2 className="text-2xl font-semibold text-gray-800 mb-2">
              🤖 AI-Powered Generator (Experimental)
            </h2>
            <p className="text-gray-600 mb-6">
              Uses Mistral 7B for custom generation - may take 2+ minutes due to AI processing
            </p>
            <button
              onClick={() => setShowAIGenerator('streamlined')}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-8 py-3 rounded-xl font-medium transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl"
            >
              <Sparkles className="w-5 h-5" />
              Try AI Generator
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Deterministic Generator - NO AI BULLSHIT */}
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-3xl p-8 shadow-xl border border-green-100 mb-8">
          <div className="text-center mb-6">
            <div className="flex items-center justify-center mb-4">
              <div className="p-3 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl">
                <Zap className="w-6 h-6 text-white" />
              </div>
            </div>
            <h2 className="text-2xl font-semibold text-gray-800 mb-2">
              🎯 Deterministic Grid Generator - GUARANTEED TO WORK!
            </h2>
            <p className="text-gray-600 mb-6">
              Uses predefined templates - NO AI timeouts, NO failures, ACTUALLY WORKS!
            </p>
            <button
              onClick={() => setShowAIGenerator('deterministic')}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white px-8 py-3 rounded-xl font-medium transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl"
            >
              <Zap className="w-5 h-5" />
              Generate Grid (GUARANTEED!)
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Traditional Templates */}
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl p-8 shadow-xl border border-white/20 mb-8">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-semibold text-gray-800 mb-2">
              Or choose a traditional template
            </h2>
            <p className="text-gray-600">
              Start with pre-built financial statement templates
            </p>
          </div>
        </div>

        {/* Suggestion Pills */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {statements.map((statement) => {
            const IconComponent = statement.icon
            return (
              <button
                key={statement.id}
                onClick={() => onStatementSelect(statement.id)}
                className={`group relative overflow-hidden bg-gradient-to-br ${statement.color} ${statement.hoverColor} 
                  rounded-2xl p-8 text-white shadow-lg hover:shadow-xl transform hover:scale-105 
                  transition-all duration-300 ease-out`}
              >
                {/* Background Pattern */}
                <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                
                {/* Content */}
                <div className="relative z-10">
                  <div className="flex items-center justify-center mb-4">
                    <div className="bg-white/20 p-3 rounded-xl group-hover:bg-white/30 transition-colors duration-300">
                      <IconComponent className="w-8 h-8" />
                    </div>
                  </div>
                  
                  <h3 className="text-xl font-bold mb-3">
                    {statement.title}
                  </h3>
                  
                  <p className="text-white/90 text-sm leading-relaxed">
                    {statement.description}
                  </p>
                  
                  {/* Hover Arrow */}
                  <div className="mt-4 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <span className="text-sm font-medium">Get Started</span>
                    <svg className="w-4 h-4 ml-2 transform group-hover:translate-x-1 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        {/* Footer */}
        <div className="text-center mt-12">
          <p className="text-gray-500 text-sm">
            Powered by AI • Built for Finance Professionals • Industry-Specific Templates
          </p>
        </div>
      </div>

      {/* AI Document Generator Modal */}
      {showAIGenerator === 'ai' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold mb-4">AI Document Generator</h3>
            <p className="text-gray-600 mb-4">
              Ready to create your financial document with AI? I'll guide you through the process step by step.
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => {
                  setShowAIGenerator(false)
                  if (onAIDocumentGenerated) {
                    // Trigger the AI workflow
                    onAIDocumentGenerated(null)
                  }
                }}
                className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 text-white py-2 px-4 rounded-lg hover:from-purple-700 hover:to-blue-700 transition-all duration-300 flex items-center justify-center space-x-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>Start AI Generator</span>
              </button>
              <button
                onClick={() => setShowAIGenerator(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FAST Generator Modal */}
      {showAIGenerator === 'fast' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-auto p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-semibold">⚡ FAST Grid Generator</h3>
              <button
                onClick={() => setShowAIGenerator(false)}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>
            <FastGridGenerator />
          </div>
        </div>
      )}

      {/* Streamlined Generator Modal */}
      {showAIGenerator === 'streamlined' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-auto p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-semibold">🤖 AI-Powered Grid Generator</h3>
              <button
                onClick={() => setShowAIGenerator(false)}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>
            <StreamlinedGridGenerator />
          </div>
        </div>
      )}
      {/* Deterministic Generator Modal - NO AI BULLSHIT */}
      {showAIGenerator === 'deterministic' && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-auto p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-semibold">🎯 Deterministic Grid Generator - GUARANTEED TO WORK!</h3>
              <button
                onClick={() => setShowAIGenerator(false)}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>
            <DeterministicGridGenerator />
          </div>
        </div>
      )}
    </div>
  )
}