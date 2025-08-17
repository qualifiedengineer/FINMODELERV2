import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ConfigurationScreen } from '../ConfigurationScreen'
import { renderWithProviders, createMockAppConfig } from '../../test/testUtils'

describe('ConfigurationScreen', () => {
  const mockOnConfigComplete = vi.fn()
  const mockOnBack = vi.fn()

  beforeEach(() => {
    mockOnConfigComplete.mockClear()
    mockOnBack.mockClear()
  })

  it('renders configuration screen with proper title', () => {
    renderWithProviders(
      <ConfigurationScreen 
        statementType="income-statement"
        onConfigComplete={mockOnConfigComplete}
        onBack={mockOnBack}
      />
    )
    
    expect(screen.getByText(/Configure Your Income Statement/i)).toBeInTheDocument()
  })

  it('displays all configuration options', () => {
    renderWithProviders(
      <ConfigurationScreen 
        statementType="income-statement"
        onConfigComplete={mockOnConfigComplete}
        onBack={mockOnBack}
      />
    )
    
    expect(screen.getByText(/Industry/i)).toBeInTheDocument()
    expect(screen.getByText(/Time Scale/i)).toBeInTheDocument()
    expect(screen.getByText(/Company Size/i)).toBeInTheDocument()
  })

  it('shows industry dropdown options when clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <ConfigurationScreen 
        statementType="income-statement"
        onConfigComplete={mockOnConfigComplete}
        onBack={mockOnBack}
      />
    )
    
    const industrySelect = screen.getByRole('combobox', { name: /industry/i })
    await user.click(industrySelect)
    
    await waitFor(() => {
      expect(screen.getByText(/Technology/i)).toBeInTheDocument()
      expect(screen.getByText(/Healthcare/i)).toBeInTheDocument()
      expect(screen.getByText(/Financial Services/i)).toBeInTheDocument()
    })
  })

  it('shows time scale options when clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <ConfigurationScreen 
        statementType="income-statement"
        onConfigComplete={mockOnConfigComplete}
        onBack={mockOnBack}
      />
    )
    
    const timeScaleSelect = screen.getByRole('combobox', { name: /time scale/i })
    await user.click(timeScaleSelect)
    
    await waitFor(() => {
      expect(screen.getByText(/Monthly/i)).toBeInTheDocument()
      expect(screen.getByText(/Quarterly/i)).toBeInTheDocument()
      expect(screen.getByText(/Annual/i)).toBeInTheDocument()
    })
  })

  it('shows company size options when clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <ConfigurationScreen 
        statementType="income-statement"
        onConfigComplete={mockOnConfigComplete}
        onBack={mockOnBack}
      />
    )
    
    const companySizeSelect = screen.getByRole('combobox', { name: /company size/i })
    await user.click(companySizeSelect)
    
    await waitFor(() => {
      expect(screen.getByText(/Startup/i)).toBeInTheDocument()
      expect(screen.getByText(/Small Business/i)).toBeInTheDocument()
      expect(screen.getByText(/Mid-Market/i)).toBeInTheDocument()
      expect(screen.getByText(/Enterprise/i)).toBeInTheDocument()
    })
  })

  it('enables continue button when all fields are selected', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <ConfigurationScreen 
        statementType="income-statement"
        onConfigComplete={mockOnConfigComplete}
        onBack={mockOnBack}
      />
    )
    
    // Initially continue button should be disabled
    const continueButton = screen.getByRole('button', { name: /continue/i })
    expect(continueButton).toBeDisabled()
    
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
    
    // Now continue button should be enabled
    await waitFor(() => {
      expect(continueButton).toBeEnabled()
    })
  })

  it('calls onConfigComplete with correct config when continue is clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <ConfigurationScreen 
        statementType="income-statement"
        onConfigComplete={mockOnConfigComplete}
        onBack={mockOnBack}
      />
    )
    
    // Select all options
    const industrySelect = screen.getByRole('combobox', { name: /industry/i })
    await user.click(industrySelect)
    await user.click(screen.getByText(/Technology/i))
    
    const timeScaleSelect = screen.getByRole('combobox', { name: /time scale/i })
    await user.click(timeScaleSelect)
    await user.click(screen.getByText(/Quarterly/i))
    
    const companySizeSelect = screen.getByRole('combobox', { name: /company size/i })
    await user.click(companySizeSelect)
    await user.click(screen.getByText(/Medium/i))
    
    // Click continue
    const continueButton = screen.getByRole('button', { name: /continue/i })
    await user.click(continueButton)
    
    expect(mockOnConfigComplete).toHaveBeenCalledWith({
      statementType: 'income-statement',
      industry: 'Technology',
      timeScale: 'Quarterly',
      companySize: 'Medium'
    })
  })

  it('calls onBack when back button is clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <ConfigurationScreen 
        statementType="income-statement"
        onConfigComplete={mockOnConfigComplete}
        onBack={mockOnBack}
      />
    )
    
    const backButton = screen.getByRole('button', { name: /back/i })
    await user.click(backButton)
    
    expect(mockOnBack).toHaveBeenCalled()
  })

  it('displays different titles for different statement types', () => {
    const { rerender } = renderWithProviders(
      <ConfigurationScreen 
        statementType="balance-sheet"
        onConfigComplete={mockOnConfigComplete}
        onBack={mockOnBack}
      />
    )
    
    expect(screen.getByText(/Configure Your Balance Sheet/i)).toBeInTheDocument()
    
    rerender(
      <ConfigurationScreen 
        statementType="cash-flow-statement"
        onConfigComplete={mockOnConfigComplete}
        onBack={mockOnBack}
      />
    )
    
    expect(screen.getByText(/Configure Your Cash Flow Statement/i)).toBeInTheDocument()
  })

  it('shows configuration preview when options are selected', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <ConfigurationScreen 
        statementType="income-statement"
        onConfigComplete={mockOnConfigComplete}
        onBack={mockOnBack}
      />
    )
    
    // Select industry
    const industrySelect = screen.getByRole('combobox', { name: /industry/i })
    await user.click(industrySelect)
    await user.click(screen.getByText(/Technology/i))
    
    // Check if preview shows selected option
    await waitFor(() => {
      expect(screen.getByText(/Technology/i)).toBeInTheDocument()
    })
  })
})