import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FinanceApp } from '../../components/FinanceApp'
import { renderWithProviders, mockFetch } from '../testUtils'

// Mock the financial data generator
vi.mock('../../utils/financialDataGenerator', () => ({
  generateFinancialData: vi.fn().mockReturnValue({
    columns: ['TTM', 'Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024'],
    rows: [
      {
        name: 'Total Revenue',
        values: [10000, 2500, 2600, 2700, 2800],
        isCalculated: false,
        isTotal: true,
        category: 'revenue',
        description: 'Total sales revenue'
      },
      {
        name: 'Cost of Revenue',
        values: [6500, 1625, 1690, 1755, 1820],
        isCalculated: false,
        isTotal: false,
        category: 'cogs',
        description: 'Direct costs'
      },
      {
        name: 'Gross Profit',
        values: [3500, 875, 910, 945, 980],
        isCalculated: true,
        isTotal: true,
        category: 'gross_profit',
        formula: 'Total Revenue - Cost of Revenue',
        description: 'Revenue minus costs'
      }
    ]
  })
}))

describe('End-to-End User Workflows', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    
    // Mock successful API responses
    mockFetch({
      explanation: 'This cell represents quarterly revenue',
      insights: ['Strong performance', 'Above industry average']
    })
  })

  describe('Complete Income Statement Workflow', () => {
    it('should complete full income statement creation workflow', async () => {
      const user = userEvent.setup()
      renderWithProviders(<FinanceApp />)

      // Step 1: Welcome screen - select Income Statement
      expect(screen.getByText(/Financial Modeling Tool/i)).toBeInTheDocument()
      
      const incomeStatementButton = screen.getByText(/Income Statement/i)
      await user.click(incomeStatementButton)

      // Step 2: Configuration screen
      await waitFor(() => {
        expect(screen.getByText(/Configure Your Income Statement/i)).toBeInTheDocument()
      })

      // Select industry
      const industrySelect = screen.getByRole('combobox', { name: /industry/i })
      await user.click(industrySelect)
      await user.click(screen.getByText(/Technology/i))

      // Select time scale
      const timeScaleSelect = screen.getByRole('combobox', { name: /time scale/i })
      await user.click(timeScaleSelect)
      await user.click(screen.getByText(/Quarterly/i))

      // Select company size
      const companySizeSelect = screen.getByRole('combobox', { name: /company size/i })
      await user.click(companySizeSelect)
      await user.click(screen.getByText(/Medium/i))

      // Continue to grid
      const continueButton = screen.getByRole('button', { name: /continue/i })
      await user.click(continueButton)

      // Step 3: Financial grid should appear
      await waitFor(() => {
        expect(screen.getByText(/Total Revenue/i)).toBeInTheDocument()
        expect(screen.getByText(/Cost of Revenue/i)).toBeInTheDocument()
        expect(screen.getByText(/Gross Profit/i)).toBeInTheDocument()
      })

      // Verify time periods are displayed
      expect(screen.getByText(/TTM/i)).toBeInTheDocument()
      expect(screen.getByText(/Q1 2024/i)).toBeInTheDocument()

      // Verify values are displayed
      expect(screen.getByText('10,000')).toBeInTheDocument()
      expect(screen.getByText('2,500')).toBeInTheDocument()
    })

    it('should allow cell selection and explanation viewing', async () => {
      const user = userEvent.setup()
      renderWithProviders(<FinanceApp />)

      // Navigate to grid (abbreviated)
      const incomeStatementButton = screen.getByText(/Income Statement/i)
      await user.click(incomeStatementButton)

      await waitFor(() => {
        expect(screen.getByText(/Configure Your Income Statement/i)).toBeInTheDocument()
      })

      // Quick configuration
      const industrySelect = screen.getByRole('combobox', { name: /industry/i })
      await user.click(industrySelect)
      await user.click(screen.getByText(/Technology/i))

      const timeScaleSelect = screen.getByRole('combobox', { name: /time scale/i })
      await user.click(timeScaleSelect)
      await user.click(screen.getByText(/Quarterly/i))

      const companySizeSelect = screen.getByRole('combobox', { name: /company size/i })
      await user.click(companySizeSelect)
      await user.click(screen.getByText(/Medium/i))

      const continueButton = screen.getByRole('button', { name: /continue/i })
      await user.click(continueButton)

      // Wait for grid to load
      await waitFor(() => {
        expect(screen.getByText('10,000')).toBeInTheDocument()
      })

      // Click on a cell
      const revenueCell = screen.getByText('10,000')
      await user.click(revenueCell)

      // Explanation panel should appear
      await waitFor(() => {
        expect(screen.getByText(/Cell Explanation/i)).toBeInTheDocument()
        expect(screen.getByText(/This cell represents quarterly revenue/i)).toBeInTheDocument()
      })
    })

    it('should support chat interaction workflow', async () => {
      const user = userEvent.setup()
      
      // Mock chat response
      mockFetch({
        message: 'I can help you analyze your revenue trends. Your Q1-Q4 revenue shows consistent growth.',
        actions: []
      })

      renderWithProviders(<FinanceApp />)

      // Navigate to grid (abbreviated)
      const incomeStatementButton = screen.getByText(/Income Statement/i)
      await user.click(incomeStatementButton)

      await waitFor(() => {
        expect(screen.getByText(/Configure Your Income Statement/i)).toBeInTheDocument()
      })

      // Quick configuration
      const industrySelect = screen.getByRole('combobox', { name: /industry/i })
      await user.click(industrySelect)
      await user.click(screen.getByText(/Technology/i))

      const timeScaleSelect = screen.getByRole('combobox', { name: /time scale/i })
      await user.click(timeScaleSelect)
      await user.click(screen.getByText(/Quarterly/i))

      const companySizeSelect = screen.getByRole('combobox', { name: /company size/i })
      await user.click(companySizeSelect)
      await user.click(screen.getByText(/Medium/i))

      const continueButton = screen.getByRole('button', { name: /continue/i })
      await user.click(continueButton)

      // Wait for grid and open chat
      await waitFor(() => {
        expect(screen.getByText('10,000')).toBeInTheDocument()
      })

      const chatButton = screen.getByRole('button', { name: /chat/i })
      await user.click(chatButton)

      // Chat should open
      await waitFor(() => {
        expect(screen.getByText(/AI Assistant/i)).toBeInTheDocument()
      })

      // Send a message
      const chatInput = screen.getByPlaceholderText(/Ask me anything/i)
      await user.type(chatInput, 'Analyze my revenue trends')
      await user.keyboard('{Enter}')

      // Should see the response
      await waitFor(() => {
        expect(screen.getByText(/I can help you analyze your revenue trends/i)).toBeInTheDocument()
      })
    })
  })

  describe('Balance Sheet Workflow', () => {
    it('should complete balance sheet creation workflow', async () => {
      const user = userEvent.setup()
      renderWithProviders(<FinanceApp />)

      // Select Balance Sheet
      const balanceSheetButton = screen.getByText(/Balance Sheet/i)
      await user.click(balanceSheetButton)

      // Configuration
      await waitFor(() => {
        expect(screen.getByText(/Configure Your Balance Sheet/i)).toBeInTheDocument()
      })

      // Quick configuration
      const industrySelect = screen.getByRole('combobox', { name: /industry/i })
      await user.click(industrySelect)
      await user.click(screen.getByText(/Healthcare/i))

      const timeScaleSelect = screen.getByRole('combobox', { name: /time scale/i })
      await user.click(timeScaleSelect)
      await user.click(screen.getByText(/Annual/i))

      const companySizeSelect = screen.getByRole('combobox', { name: /company size/i })
      await user.click(companySizeSelect)
      await user.click(screen.getByText(/Large/i))

      const continueButton = screen.getByRole('button', { name: /continue/i })
      await user.click(continueButton)

      // Should show balance sheet grid
      await waitFor(() => {
        expect(screen.getByText(/Assets|Liabilities|Equity/i)).toBeInTheDocument()
      })
    })
  })

  describe('Cash Flow Statement Workflow', () => {
    it('should complete cash flow statement creation workflow', async () => {
      const user = userEvent.setup()
      renderWithProviders(<FinanceApp />)

      // Select Cash Flow Statement
      const cashFlowButton = screen.getByText(/Cash Flow Statement/i)
      await user.click(cashFlowButton)

      // Configuration
      await waitFor(() => {
        expect(screen.getByText(/Configure Your Cash Flow Statement/i)).toBeInTheDocument()
      })

      // Quick configuration
      const industrySelect = screen.getByRole('combobox', { name: /industry/i })
      await user.click(industrySelect)
      await user.click(screen.getByText(/Manufacturing/i))

      const timeScaleSelect = screen.getByRole('combobox', { name: /time scale/i })
      await user.click(timeScaleSelect)
      await user.click(screen.getByText(/Monthly/i))

      const companySizeSelect = screen.getByRole('combobox', { name: /company size/i })
      await user.click(companySizeSelect)
      await user.click(screen.getByText(/Small/i))

      const continueButton = screen.getByRole('button', { name: /continue/i })
      await user.click(continueButton)

      // Should show cash flow grid
      await waitFor(() => {
        expect(screen.getByText(/Operating Activities|Investing Activities|Financing Activities/i)).toBeInTheDocument()
      })
    })
  })

  describe('Navigation and Error Handling', () => {
    it('should handle back navigation correctly', async () => {
      const user = userEvent.setup()
      renderWithProviders(<FinanceApp />)

      // Go to configuration
      const incomeStatementButton = screen.getByText(/Income Statement/i)
      await user.click(incomeStatementButton)

      await waitFor(() => {
        expect(screen.getByText(/Configure Your Income Statement/i)).toBeInTheDocument()
      })

      // Go back to welcome
      const backButton = screen.getByRole('button', { name: /back/i })
      await user.click(backButton)

      // Should be back at welcome screen
      await waitFor(() => {
        expect(screen.getByText(/Financial Modeling Tool/i)).toBeInTheDocument()
        expect(screen.getByText(/Choose your financial statement type/i)).toBeInTheDocument()
      })
    })

    it('should handle start over functionality', async () => {
      const user = userEvent.setup()
      renderWithProviders(<FinanceApp />)

      // Complete workflow to grid
      const incomeStatementButton = screen.getByText(/Income Statement/i)
      await user.click(incomeStatementButton)

      await waitFor(() => {
        expect(screen.getByText(/Configure Your Income Statement/i)).toBeInTheDocument()
      })

      // Quick configuration
      const industrySelect = screen.getByRole('combobox', { name: /industry/i })
      await user.click(industrySelect)
      await user.click(screen.getByText(/Technology/i))

      const timeScaleSelect = screen.getByRole('combobox', { name: /time scale/i })
      await user.click(timeScaleSelect)
      await user.click(screen.getByText(/Quarterly/i))

      const companySizeSelect = screen.getByRole('combobox', { name: /company size/i })
      await user.click(companySizeSelect)
      await user.click(screen.getByText(/Medium/i))

      const continueButton = screen.getByRole('button', { name: /continue/i })
      await user.click(continueButton)

      // Wait for grid
      await waitFor(() => {
        expect(screen.getByText('10,000')).toBeInTheDocument()
      })

      // Start over
      const startOverButton = screen.getByRole('button', { name: /start over/i })
      await user.click(startOverButton)

      // Should be back at welcome screen
      await waitFor(() => {
        expect(screen.getByText(/Financial Modeling Tool/i)).toBeInTheDocument()
      })
    })

    it('should handle API errors gracefully', async () => {
      const user = userEvent.setup()
      
      // Mock API error
      mockFetch(null, 500)
      
      renderWithProviders(<FinanceApp />)

      // Navigate to grid
      const incomeStatementButton = screen.getByText(/Income Statement/i)
      await user.click(incomeStatementButton)

      await waitFor(() => {
        expect(screen.getByText(/Configure Your Income Statement/i)).toBeInTheDocument()
      })

      // Quick configuration
      const industrySelect = screen.getByRole('combobox', { name: /industry/i })
      await user.click(industrySelect)
      await user.click(screen.getByText(/Technology/i))

      const timeScaleSelect = screen.getByRole('combobox', { name: /time scale/i })
      await user.click(timeScaleSelect)
      await user.click(screen.getByText(/Quarterly/i))

      const companySizeSelect = screen.getByRole('combobox', { name: /company size/i })
      await user.click(companySizeSelect)
      await user.click(screen.getByText(/Medium/i))

      const continueButton = screen.getByRole('button', { name: /continue/i })
      await user.click(continueButton)

      // Wait for grid to load
      await waitFor(() => {
        expect(screen.getByText('10,000')).toBeInTheDocument()
      })

      // Try to get cell explanation (should fail gracefully)
      const revenueCell = screen.getByText('10,000')
      await user.click(revenueCell)

      // Should show error message but not crash
      await waitFor(() => {
        expect(screen.getByText(/Unable to generate explanation|AI service is currently unavailable/i)).toBeInTheDocument()
      })
    })
  })

  describe('Accessibility and Keyboard Navigation', () => {
    it('should support keyboard navigation through the workflow', async () => {
      const user = userEvent.setup()
      renderWithProviders(<FinanceApp />)

      // Tab to first button and press Enter
      await user.tab()
      await user.keyboard('{Enter}')

      // Should navigate to configuration
      await waitFor(() => {
        expect(screen.getByText(/Configure Your Income Statement/i)).toBeInTheDocument()
      })

      // Tab through configuration options
      await user.tab() // Industry dropdown
      await user.keyboard('{Enter}')
      await user.keyboard('{ArrowDown}') // Select first option
      await user.keyboard('{Enter}')

      await user.tab() // Time scale dropdown
      await user.keyboard('{Enter}')
      await user.keyboard('{ArrowDown}')
      await user.keyboard('{Enter}')

      await user.tab() // Company size dropdown
      await user.keyboard('{Enter}')
      await user.keyboard('{ArrowDown}')
      await user.keyboard('{Enter}')

      await user.tab() // Continue button
      await user.keyboard('{Enter}')

      // Should reach the grid
      await waitFor(() => {
        expect(screen.getByText(/Total Revenue/i)).toBeInTheDocument()
      })
    })

    it('should have proper ARIA labels and roles', async () => {
      renderWithProviders(<FinanceApp />)

      // Check for proper button roles
      const buttons = screen.getAllByRole('button')
      expect(buttons.length).toBeGreaterThan(0)

      // Check for proper headings
      const headings = screen.getAllByRole('heading')
      expect(headings.length).toBeGreaterThan(0)

      // Check for proper form controls when in configuration
      const user = userEvent.setup()
      const incomeStatementButton = screen.getByText(/Income Statement/i)
      await user.click(incomeStatementButton)

      await waitFor(() => {
        const comboboxes = screen.getAllByRole('combobox')
        expect(comboboxes.length).toBe(3) // Industry, Time Scale, Company Size
      })
    })
  })

  describe('Performance and Loading States', () => {
    it('should show loading states during data generation', async () => {
      const user = userEvent.setup()
      renderWithProviders(<FinanceApp />)

      // Navigate to grid
      const incomeStatementButton = screen.getByText(/Income Statement/i)
      await user.click(incomeStatementButton)

      await waitFor(() => {
        expect(screen.getByText(/Configure Your Income Statement/i)).toBeInTheDocument()
      })

      // Quick configuration
      const industrySelect = screen.getByRole('combobox', { name: /industry/i })
      await user.click(industrySelect)
      await user.click(screen.getByText(/Technology/i))

      const timeScaleSelect = screen.getByRole('combobox', { name: /time scale/i })
      await user.click(timeScaleSelect)
      await user.click(screen.getByText(/Quarterly/i))

      const companySizeSelect = screen.getByRole('combobox', { name: /company size/i })
      await user.click(companySizeSelect)
      await user.click(screen.getByText(/Medium/i))

      const continueButton = screen.getByRole('button', { name: /continue/i })
      await user.click(continueButton)

      // Should show loading state initially
      expect(screen.getByText(/Loading|Generating/i)).toBeInTheDocument()

      // Then show the actual data
      await waitFor(() => {
        expect(screen.getByText('10,000')).toBeInTheDocument()
      })
    })
  })
})