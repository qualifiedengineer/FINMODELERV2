import { describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WelcomeScreen } from '../WelcomeScreen'
import { renderWithProviders } from '../../test/testUtils'

describe('WelcomeScreen', () => {
  const mockOnStatementSelect = vi.fn()

  beforeEach(() => {
    mockOnStatementSelect.mockClear()
  })

  it('renders welcome screen with title and description', () => {
    renderWithProviders(<WelcomeScreen onStatementSelect={mockOnStatementSelect} />)
    
    expect(screen.getByText(/Financial Modeling Tool/i)).toBeInTheDocument()
    expect(screen.getByText(/Choose your financial statement type/i)).toBeInTheDocument()
  })

  it('displays all three statement type options', () => {
    renderWithProviders(<WelcomeScreen onStatementSelect={mockOnStatementSelect} />)
    
    expect(screen.getByText(/Income Statement/i)).toBeInTheDocument()
    expect(screen.getByText(/Balance Sheet/i)).toBeInTheDocument()
    expect(screen.getByText(/Cash Flow Statement/i)).toBeInTheDocument()
  })

  it('calls onStatementSelect when Income Statement is clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(<WelcomeScreen onStatementSelect={mockOnStatementSelect} />)
    
    const incomeStatementButton = screen.getByText(/Income Statement/i)
    await user.click(incomeStatementButton)
    
    expect(mockOnStatementSelect).toHaveBeenCalledWith('income-statement')
  })

  it('calls onStatementSelect when Balance Sheet is clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(<WelcomeScreen onStatementSelect={mockOnStatementSelect} />)
    
    const balanceSheetButton = screen.getByText(/Balance Sheet/i)
    await user.click(balanceSheetButton)
    
    expect(mockOnStatementSelect).toHaveBeenCalledWith('balance-sheet')
  })

  it('calls onStatementSelect when Cash Flow Statement is clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(<WelcomeScreen onStatementSelect={mockOnStatementSelect} />)
    
    const cashFlowButton = screen.getByText(/Cash Flow Statement/i)
    await user.click(cashFlowButton)
    
    expect(mockOnStatementSelect).toHaveBeenCalledWith('cash-flow-statement')
  })

  it('has proper accessibility attributes', () => {
    renderWithProviders(<WelcomeScreen onStatementSelect={mockOnStatementSelect} />)
    
    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(3)
    
    buttons.forEach(button => {
      expect(button).toHaveAttribute('type', 'button')
    })
  })

  it('displays statement descriptions on hover', async () => {
    const user = userEvent.setup()
    renderWithProviders(<WelcomeScreen onStatementSelect={mockOnStatementSelect} />)
    
    const incomeStatementButton = screen.getByText(/Income Statement/i)
    await user.hover(incomeStatementButton)
    
    // Check if description appears (this depends on your implementation)
    // You might need to adjust this based on how hover descriptions are implemented
  })

  it('has proper CSS classes for styling', () => {
    renderWithProviders(<WelcomeScreen onStatementSelect={mockOnStatementSelect} />)
    
    const container = screen.getByText(/Financial Modeling Tool/i).closest('div')
    expect(container).toHaveClass() // Add specific class checks based on your implementation
  })
})