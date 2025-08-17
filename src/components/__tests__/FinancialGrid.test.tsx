import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FinancialGrid } from '../FinancialGrid'
import { renderWithProviders, createMockAppConfig, createMockFinancialData } from '../../test/testUtils'

// Mock the financial data generator
vi.mock('../../utils/financialDataGenerator', () => ({
  generateFinancialData: vi.fn().mockReturnValue(createMockFinancialData())
}))

describe('FinancialGrid', () => {
  const mockConfig = createMockAppConfig()
  const mockOnBack = vi.fn()
  const mockOnStartOver = vi.fn()

  beforeEach(() => {
    mockOnBack.mockClear()
    mockOnStartOver.mockClear()
  })

  it('renders financial grid with data', async () => {
    renderWithProviders(
      <FinancialGrid 
        config={mockConfig}
        onBack={mockOnBack}
        onStartOver={mockOnStartOver}
      />
    )
    
    await waitFor(() => {
      expect(screen.getByText(/Total Revenue/i)).toBeInTheDocument()
      expect(screen.getByText(/Cost of Revenue/i)).toBeInTheDocument()
      expect(screen.getByText(/Gross Profit/i)).toBeInTheDocument()
    })
  })

  it('displays time period columns', async () => {
    renderWithProviders(
      <FinancialGrid 
        config={mockConfig}
        onBack={mockOnBack}
        onStartOver={mockOnStartOver}
      />
    )
    
    await waitFor(() => {
      expect(screen.getByText(/TTM/i)).toBeInTheDocument()
      expect(screen.getByText(/Q1 2024/i)).toBeInTheDocument()
      expect(screen.getByText(/Q2 2024/i)).toBeInTheDocument()
    })
  })

  it('shows cell values in the grid', async () => {
    renderWithProviders(
      <FinancialGrid 
        config={mockConfig}
        onBack={mockOnBack}
        onStartOver={mockOnStartOver}
      />
    )
    
    await waitFor(() => {
      expect(screen.getByText('10,000')).toBeInTheDocument()
      expect(screen.getByText('2,500')).toBeInTheDocument()
      expect(screen.getByText('6,500')).toBeInTheDocument()
    })
  })

  it('allows cell selection', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <FinancialGrid 
        config={mockConfig}
        onBack={mockOnBack}
        onStartOver={mockOnStartOver}
      />
    )
    
    await waitFor(() => {
      const cell = screen.getByText('10,000')
      expect(cell).toBeInTheDocument()
    })
    
    const cell = screen.getByText('10,000')
    await user.click(cell)
    
    // Check if cell is selected (this depends on your implementation)
    // You might need to check for specific CSS classes or attributes
  })

  it('opens explanation panel when cell is selected', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <FinancialGrid 
        config={mockConfig}
        onBack={mockOnBack}
        onStartOver={mockOnStartOver}
      />
    )
    
    await waitFor(() => {
      const cell = screen.getByText('10,000')
      expect(cell).toBeInTheDocument()
    })
    
    const cell = screen.getByText('10,000')
    await user.click(cell)
    
    // Check if explanation panel opens
    await waitFor(() => {
      expect(screen.getByText(/Cell Explanation/i)).toBeInTheDocument()
    })
  })

  it('supports range selection with shift+click', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <FinancialGrid 
        config={mockConfig}
        onBack={mockOnBack}
        onStartOver={mockOnStartOver}
      />
    )
    
    await waitFor(() => {
      const firstCell = screen.getByText('10,000')
      const secondCell = screen.getByText('2,500')
      expect(firstCell).toBeInTheDocument()
      expect(secondCell).toBeInTheDocument()
    })
    
    const firstCell = screen.getByText('10,000')
    const secondCell = screen.getByText('2,500')
    
    await user.click(firstCell)
    await user.keyboard('{Shift>}')
    await user.click(secondCell)
    await user.keyboard('{/Shift}')
    
    // Check if range is selected
    // This depends on your implementation
  })

  it('shows calculated cell indicators', async () => {
    renderWithProviders(
      <FinancialGrid 
        config={mockConfig}
        onBack={mockOnBack}
        onStartOver={mockOnStartOver}
      />
    )
    
    await waitFor(() => {
      // Gross Profit is a calculated field
      const grossProfitRow = screen.getByText(/Gross Profit/i)
      expect(grossProfitRow).toBeInTheDocument()
    })
    
    // Check for calculated cell indicators (depends on implementation)
    // You might look for specific CSS classes or icons
  })

  it('opens chat sidecar when chat button is clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <FinancialGrid 
        config={mockConfig}
        onBack={mockOnBack}
        onStartOver={mockOnStartOver}
      />
    )
    
    const chatButton = screen.getByRole('button', { name: /chat/i })
    await user.click(chatButton)
    
    await waitFor(() => {
      expect(screen.getByText(/AI Assistant/i)).toBeInTheDocument()
    })
  })

  it('calls onBack when back button is clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <FinancialGrid 
        config={mockConfig}
        onBack={mockOnBack}
        onStartOver={mockOnStartOver}
      />
    )
    
    const backButton = screen.getByRole('button', { name: /back/i })
    await user.click(backButton)
    
    expect(mockOnBack).toHaveBeenCalled()
  })

  it('calls onStartOver when start over button is clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <FinancialGrid 
        config={mockConfig}
        onBack={mockOnBack}
        onStartOver={mockOnStartOver}
      />
    )
    
    const startOverButton = screen.getByRole('button', { name: /start over/i })
    await user.click(startOverButton)
    
    expect(mockOnStartOver).toHaveBeenCalled()
  })

  it('displays proper formatting for financial values', async () => {
    renderWithProviders(
      <FinancialGrid 
        config={mockConfig}
        onBack={mockOnBack}
        onStartOver={mockOnStartOver}
      />
    )
    
    await waitFor(() => {
      // Check for proper number formatting (commas, etc.)
      expect(screen.getByText('10,000')).toBeInTheDocument()
      expect(screen.getByText('2,500')).toBeInTheDocument()
    })
  })

  it('handles different statement types correctly', async () => {
    const balanceSheetConfig = createMockAppConfig({ statementType: 'balance-sheet' })
    
    renderWithProviders(
      <FinancialGrid 
        config={balanceSheetConfig}
        onBack={mockOnBack}
        onStartOver={mockOnStartOver}
      />
    )
    
    // Should generate balance sheet specific data
    await waitFor(() => {
      // This depends on your balance sheet implementation
      expect(screen.getByText(/Assets|Liabilities|Equity/i)).toBeInTheDocument()
    })
  })

  it('shows loading state initially', () => {
    renderWithProviders(
      <FinancialGrid 
        config={mockConfig}
        onBack={mockOnBack}
        onStartOver={mockOnStartOver}
      />
    )
    
    // Check for loading indicator
    expect(screen.getByText(/Loading|Generating/i)).toBeInTheDocument()
  })

  it('handles keyboard navigation', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <FinancialGrid 
        config={mockConfig}
        onBack={mockOnBack}
        onStartOver={mockOnStartOver}
      />
    )
    
    await waitFor(() => {
      const firstCell = screen.getByText('10,000')
      expect(firstCell).toBeInTheDocument()
    })
    
    const firstCell = screen.getByText('10,000')
    await user.click(firstCell)
    
    // Test arrow key navigation
    await user.keyboard('{ArrowRight}')
    await user.keyboard('{ArrowDown}')
    
    // Check if navigation works (depends on implementation)
  })
})