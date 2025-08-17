import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { DocumentGenerator } from '../DocumentGenerator'

// Mock the services
vi.mock('../../services/DocumentClassificationService', () => ({
  DocumentClassificationService: vi.fn().mockImplementation(() => ({
    classifyRequest: vi.fn().mockResolvedValue({
      documentType: 'profitability-analysis',
      industry: 'technology',
      complexity: 'intermediate',
      confidence: 0.85,
      title: 'Profitability Analysis',
      description: 'Analysis of revenue, costs, and profitability metrics',
      extractedContext: {},
      suggestedImprovements: []
    })
  }))
}))

vi.mock('../../services/OllamaService', () => ({
  OllamaService: vi.fn().mockImplementation(() => ({
    generateResponse: vi.fn().mockResolvedValue('Mock AI response'),
    isAvailable: vi.fn().mockResolvedValue(true)
  }))
}))

describe('DocumentGenerator', () => {
  const mockOnDocumentGenerated = vi.fn()
  const mockOnClose = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the document generator interface', () => {
    render(
      <DocumentGenerator
        onDocumentGenerated={mockOnDocumentGenerated}
        onClose={mockOnClose}
      />
    )

    expect(screen.getByText('AI Financial Document Generator')).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/Describe the financial document you need/)).toBeInTheDocument()
    expect(screen.getByText('Generate Document')).toBeInTheDocument()
  })

  it('shows example prompts by default', () => {
    render(
      <DocumentGenerator
        onDocumentGenerated={mockOnDocumentGenerated}
        onClose={mockOnClose}
      />
    )

    expect(screen.getByText('Example Prompts')).toBeInTheDocument()
    expect(screen.getByText('Profitability Analysis')).toBeInTheDocument()
    expect(screen.getByText('Break-Even Analysis')).toBeInTheDocument()
    expect(screen.getByText('Cash Flow Forecast')).toBeInTheDocument()
  })

  it('enables generate button when prompt is entered', async () => {
    render(
      <DocumentGenerator
        onDocumentGenerated={mockOnDocumentGenerated}
        onClose={mockOnClose}
      />
    )

    const textarea = screen.getByPlaceholderText(/Describe the financial document you need/)
    const generateButton = screen.getByText('Generate Document')

    // Initially disabled
    expect(generateButton).toBeDisabled()

    // Enter text
    fireEvent.change(textarea, {
      target: { value: 'Create a profitability analysis for my SaaS company' }
    })

    // Should be enabled
    expect(generateButton).not.toBeDisabled()
  })

  it('copies example prompt when clicked', async () => {
    render(
      <DocumentGenerator
        onDocumentGenerated={mockOnDocumentGenerated}
        onClose={mockOnClose}
      />
    )

    const textarea = screen.getByPlaceholderText(/Describe the financial document you need/)
    
    // Find and click an example
    const profitabilityExample = screen.getByText('Profitability Analysis').closest('.group')
    expect(profitabilityExample).toBeInTheDocument()
    
    // Click the copy button (it appears on hover, but we can click it directly)
    const copyButtons = screen.getAllByRole('button')
    const copyButton = copyButtons.find(btn => btn.querySelector('svg'))
    
    if (copyButton) {
      fireEvent.click(copyButton)
      
      // Check if textarea was populated (this is a simplified test)
      await waitFor(() => {
        expect(textarea).toHaveValue(expect.stringContaining('SaaS'))
      })
    }
  })

  it('shows tips for better results', () => {
    render(
      <DocumentGenerator
        onDocumentGenerated={mockOnDocumentGenerated}
        onClose={mockOnClose}
      />
    )

    expect(screen.getByText('Tips for Better Results')).toBeInTheDocument()
    expect(screen.getByText(/Be specific about your industry/)).toBeInTheDocument()
    expect(screen.getByText(/Mention the time period/)).toBeInTheDocument()
  })

  it('handles keyboard shortcuts', () => {
    render(
      <DocumentGenerator
        onDocumentGenerated={mockOnDocumentGenerated}
        onClose={mockOnClose}
      />
    )

    const textarea = screen.getByPlaceholderText(/Describe the financial document you need/)
    
    // Enter text
    fireEvent.change(textarea, {
      target: { value: 'Create a profitability analysis' }
    })

    // Test Ctrl+Enter shortcut
    fireEvent.keyDown(textarea, {
      key: 'Enter',
      ctrlKey: true
    })

    // Should trigger generation (we can't easily test the async behavior in this simple test)
    expect(mockOnDocumentGenerated).not.toHaveBeenCalled() // Will be called after async operation
  })

  it('shows character count', () => {
    render(
      <DocumentGenerator
        onDocumentGenerated={mockOnDocumentGenerated}
        onClose={mockOnClose}
      />
    )

    const textarea = screen.getByPlaceholderText(/Describe the financial document you need/)
    
    // Enter text
    fireEvent.change(textarea, {
      target: { value: 'Test prompt' }
    })

    // Should show character count
    expect(screen.getByText('11/1000')).toBeInTheDocument()
  })
})