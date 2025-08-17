import { useState } from 'react'
import { WelcomeScreen } from './WelcomeScreen'
import { ConfigurationScreen } from './ConfigurationScreen'
import { FinancialGrid } from './FinancialGrid'
import { DocumentWorkflowIntegration } from './DocumentWorkflowIntegration'

export type StatementType = 'income-statement' | 'balance-sheet' | 'cash-flow-statement' | 'saas-business-model'

export interface AppConfig {
  statementType: StatementType
  industry: string
  timeScale: string
  companySize: string
}

export function FinanceApp() {
  const [currentStep, setCurrentStep] = useState<'welcome' | 'config' | 'grid' | 'ai-workflow'>('welcome')
  const [selectedStatement, setSelectedStatement] = useState<StatementType | null>(null)
  const [config, setConfig] = useState<AppConfig | null>(null)
  const [generatedDocument, setGeneratedDocument] = useState<any>(null)

  const handleStatementSelect = (statement: StatementType) => {
    setSelectedStatement(statement)
    setCurrentStep('config')
  }

  const handleConfigComplete = (configuration: AppConfig) => {
    setConfig(configuration)
    setCurrentStep('grid')
  }

  const handleBack = () => {
    if (currentStep === 'config') {
      setCurrentStep('welcome')
      setSelectedStatement(null)
    } else if (currentStep === 'grid') {
      setCurrentStep('config')
    }
  }

  const handleStartOver = () => {
    setCurrentStep('welcome')
    setSelectedStatement(null)
    setConfig(null)
    setGeneratedDocument(null)
  }

  const handleAIDocumentGenerated = (document: any) => {
    setGeneratedDocument(document)
    setCurrentStep('ai-workflow')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {currentStep === 'welcome' && (
        <WelcomeScreen 
          onStatementSelect={handleStatementSelect}
          onAIDocumentGenerated={handleAIDocumentGenerated}
        />
      )}
      
      {currentStep === 'config' && selectedStatement && (
        <ConfigurationScreen 
          statementType={selectedStatement}
          onConfigComplete={handleConfigComplete}
          onBack={handleBack}
        />
      )}
      
      {currentStep === 'grid' && config && (
        <FinancialGrid 
          config={config}
          onBack={handleBack}
          onStartOver={handleStartOver}
        />
      )}

      {currentStep === 'ai-workflow' && (
        <DocumentWorkflowIntegration
          onBack={() => setCurrentStep('welcome')}
          onStartOver={handleStartOver}
        />
      )}
    </div>
  )
}