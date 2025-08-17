import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CellExplanationPanel } from '../CellExplanationPanel'
import { renderWithProviders, createMockAppConfig, mockFetch } from '../../test/testUtils'

describe('CellExplanationPanel', () => {
  const mockConfig = createMockAppConfig()
  const mockOnClose = vi.fn()
  
  const mockSelectedCell = {
    rowIndex: 0,
    colIndex: 1,
    rowData: {
      name: 'Total Revenue',
      values: [10000, 2500, 2600, 2700, 2800],
      isCalculated: false,
      isTotal: true,
      category: 'revenue',
      description: 'Total sales revenue'
    },
    columnName: 'Q1 2024',
    value: 2500
  }

  const mockSelectedRange = {
    startRow: 0,
    endRow: 1,
    startCol: 1,
    endCol: 2,
    cells: [mockSelectedCell]
  }

  beforeEach(() => {
    mockOnClose.mockClear()
    // Mock successful API response
    mockFetch({
      explanation: 'This represents the total revenue for Q1 2024',
      insights: ['Revenue shows strong growth', 'Seasonal patterns visible']
    })
  })

  it('renders explanation panel for single cell selection', async () => {
    renderWithProviders(
      <CellExplanationPanel
        selectedCell={mockSelectedCell}
        selectedRange={null}
        config={mockConfig}
        onClose={mockOnClose}
      />
    )
    
    expect(screen.getByText(/Cell Explanation/i)).toBeInTheDocument()
    expect(screen.getByText(/Total Revenue/i)).toBeInTheDocument()
    expect(screen.getByText(/Q1 2024/i)).toBeInTheDocument()
    expect(screen.getByText(/2,500/i)).toBeInTheDocument()
  })

  it('renders explanation panel for range selection', async () => {
    renderWithProviders(
      <CellExplanationPanel
        selectedCell={null}
        selectedRange={mockSelectedRange}
        config={mockConfig}
        onClose={mockOnClose}
      />
    )
    
    expect(screen.getByText(/Range Analysis/i)).toBeInTheDocument()
  })

  it('displays loading state while fetching explanation', () => {
    renderWithProviders(
      <CellExplanationPanel
        selectedCell={mockSelectedCell}
        selectedRange={null}
        config={mockConfig}
        onClose={mockOnClose}
      />
    )
    
    expect(screen.getByText(/Loading explanation/i)).toBeInTheDocument()
  })

  it('displays AI-generated explanation when available', async () => {
    renderWithProviders(
      <CellExplanationPanel
        selectedCell={mockSelectedCell}
        selectedRange={null}
        config={mockConfig}
        onClose={mockOnClose}
      />
    )
    
    await waitFor(() => {
      expect(screen.getByText(/This represents the total revenue for Q1 2024/i)).toBeInTheDocument()
    })
  })

  it('displays insights when available', async () => {
    renderWithProviders(
      <CellExplanationPanel
        selectedCell={mockSelectedCell}
        selectedRange={null}
        config={mockConfig}
        onClose={mockOnClose}
      />
    )
    
    await waitFor(() => {
      expect(screen.getByText(/Revenue shows strong growth/i)).toBeInTheDocument()
      expect(screen.getByText(/Seasonal patterns visible/i)).toBeInTheDocument()
    })
  })

  it('shows formula for calculated cells', async () => {
    const calculatedCell = {
      ...mockSelectedCell,
      rowData: {
        ...mockSelectedCell.rowData,
        name: 'Gross Profit',
        isCalculated: true,
        formula: 'Total Revenue - Cost of Revenue'
      }
    }

    renderWithProviders(
      <CellExplanationPanel
        selectedCell={calculatedCell}
        selectedRange={null}
        config={mockConfig}
        onClose={mockOnClose}
      />
    )
    
    await waitFor(() => {
      expect(screen.getByText(/Formula/i)).toBeInTheDocument()
      expect(screen.getByText(/Total Revenue - Cost of Revenue/i)).toBeInTheDocument()
    })
  })

  it('handles API errors gracefully', async () => {
    mockFetch(null, 500) // Mock API error
    
    renderWithProviders(
      <CellExplanationPanel
        selectedCell={mockSelectedCell}
        selectedRange={null}
        config={mockConfig}
        onClose={mockOnClose}
      />
    )
    
    await waitFor(() => {
      expect(screen.getByText(/Unable to generate explanation/i)).toBeInTheDocument()
    })
  })

  it('shows fallback explanation when AI is unavailable', async () => {
    mockFetch({ error: 'AI service unavailable' }, 503)
    
    renderWithProviders(
      <CellExplanationPanel
        selectedCell={mockSelectedCell}
        selectedRange={null}
        config={mockConfig}
        onClose={mockOnClose}
      />
    )
    
    await waitFor(() => {
      expect(screen.getByText(/AI service is currently unavailable/i)).toBeInTheDocument()
    })
  })

  it('closes panel when close button is clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <CellExplanationPanel
        selectedCell={mockSelectedCell}
        selectedRange={null}
        config={mockConfig}
        onClose={mockOnClose}
      />
    )
    
    const closeButton = screen.getByRole('button', { name: /close/i })
    await user.click(closeButton)
    
    expect(mockOnClose).toHaveBeenCalled()
  })

  it('closes panel when clicking outside', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <CellExplanationPanel
        selectedCell={mockSelectedCell}
        selectedRange={null}
        config={mockConfig}
        onClose={mockOnClose}
      />
    )
    
    const backdrop = screen.getByTestId('modal-backdrop')
    await user.click(backdrop)
    
    expect(mockOnClose).toHaveBeenCalled()
  })

  it('closes panel when pressing Escape key', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <CellExplanationPanel
        selectedCell={mockSelectedCell}
        selectedRange={null}
        config={mockConfig}
        onClose={mockOnClose}
      />
    )
    
    await user.keyboard('{Escape}')
    
    expect(mockOnClose).toHaveBeenCalled()
  })

  it('displays cell metadata correctly', async () => {
    renderWithProviders(
      <CellExplanationPanel
        selectedCell={mockSelectedCell}
        selectedRange={null}
        config={mockConfig}
        onClose={mockOnClose}
      />
    )
    
    expect(screen.getByText(/Total sales revenue/i)).toBeInTheDocument()
    expect(screen.getByText(/revenue/i)).toBeInTheDocument() // category
  })

  it('handles range analysis correctly', async () => {
    const multiCellRange = {
      ...mockSelectedRange,
      cells: [
        mockSelectedCell,
        { ...mockSelectedCell, value: 2600, columnName: 'Q2 2024' }
      ]
    }

    renderWithProviders(
      <CellExplanationPanel
        selectedCell={null}
        selectedRange={multiCellRange}
        config={mockConfig}
        onClose={mockOnClose}
      />
    )
    
    await waitFor(() => {
      expect(screen.getByText(/Range Analysis/i)).toBeInTheDocument()
      expect(screen.getByText(/2 cells selected/i)).toBeInTheDocument()
    })
  })

  it('shows proper formatting for large numbers', async () => {
    const largeValueCell = {
      ...mockSelectedCell,
      value: 1000000
    }

    renderWithProviders(
      <CellExplanationPanel
        selectedCell={largeValueCell}
        selectedRange={null}
        config={mockConfig}
        onClose={mockOnClose}
      />
    )
    
    expect(screen.getByText(/1,000,000/i)).toBeInTheDocument()
  })

  it('handles zero and negative values correctly', async () => {
    const negativeValueCell = {
      ...mockSelectedCell,
      value: -500
    }

    renderWithProviders(
      <CellExplanationPanel
        selectedCell={negativeValueCell}
        selectedRange={null}
        config={mockConfig}
        onClose={mockOnClose}
      />
    )
    
    expect(screen.getByText(/-500/i)).toBeInTheDocument()
  })
})