const fs = require('fs')
const path = require('path')

console.log('🧪 Testing AI Document Generation Components...\n')

function checkFile(filePath, description) {
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf8')
      console.log(`✅ ${description} exists (${content.length} characters)`)
      return content
    } else {
      console.log(`❌ ${description} not found at ${filePath}`)
      return null
    }
  } catch (error) {
    console.log(`❌ Error checking ${description}:`, error.message)
    return null
  }
}

function checkForContent(content, searchTerms, description) {
  if (!content) return
  
  console.log(`   Checking ${description}:`)
  searchTerms.forEach(term => {
    const found = content.includes(term)
    console.log(`     - ${term}: ${found ? '✅' : '❌'}`)
  })
}

// Test 1: DocumentWorkflowIntegration
console.log('1️⃣ DocumentWorkflowIntegration Component')
const workflowContent = checkFile('src/components/DocumentWorkflowIntegration.tsx', 'DocumentWorkflowIntegration')
checkForContent(workflowContent, [
  'DocumentGenerator',
  'DocumentValidationPanel', 
  'DocumentCustomizationPanel',
  'WorkflowStep',
  'handleDocumentGenerated'
], 'workflow features')

// Test 2: DocumentGenerator
console.log('\n2️⃣ DocumentGenerator Component')
const generatorContent = checkFile('src/components/DocumentGenerator.tsx', 'DocumentGenerator')
checkForContent(generatorContent, [
  'Textarea',
  'industry',
  'complexity',
  'Generate',
  'onDocumentGenerated'
], 'generator features')

// Test 3: WelcomeScreen AI Integration
console.log('\n3️⃣ WelcomeScreen AI Integration')
const welcomeContent = checkFile('src/components/WelcomeScreen.tsx', 'WelcomeScreen')
checkForContent(welcomeContent, [
  'Generate with AI',
  'showAIGenerator',
  'onAIDocumentGenerated',
  'Sparkles',
  'Start AI Generator'
], 'AI integration features')

// Test 4: FinanceApp Workflow
console.log('\n4️⃣ FinanceApp Workflow Integration')
const appContent = checkFile('src/components/FinanceApp.tsx', 'FinanceApp')
checkForContent(appContent, [
  'ai-workflow',
  'DocumentWorkflowIntegration',
  'handleAIDocumentGenerated',
  'currentStep'
], 'workflow integration')

// Test 5: UI Components
console.log('\n5️⃣ UI Components')
const buttonContent = checkFile('src/components/ui/button.tsx', 'Button component')
const cardContent = checkFile('src/components/ui/card.tsx', 'Card component')
const textareaContent = checkFile('src/components/ui/textarea.tsx', 'Textarea component')

if (buttonContent) {
  const hasCorrectImport = buttonContent.includes('../../lib/utils')
  console.log(`   Button import fix: ${hasCorrectImport ? '✅' : '❌'}`)
}

// Test 6: Supporting Components
console.log('\n6️⃣ Supporting Components')
checkFile('src/components/DocumentValidationPanel.tsx', 'DocumentValidationPanel')
checkFile('src/components/DocumentCustomizationPanel.tsx', 'DocumentCustomizationPanel')
checkFile('src/components/DocumentVersionControl.tsx', 'DocumentVersionControl')
checkFile('src/components/DocumentAnalytics.tsx', 'DocumentAnalytics')

console.log('\n🎉 Component check completed!')
console.log('\n📋 Summary:')
console.log('   ✅ = Component/feature is implemented')
console.log('   ❌ = Component/feature is missing or needs attention')
console.log('\n💡 Next steps:')
console.log('   1. Ensure all components show ✅')
console.log('   2. Test the frontend by clicking "Generate with AI"')
console.log('   3. Verify backend API integration when services are running')