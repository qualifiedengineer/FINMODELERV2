import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChatSidecar } from '../ChatSidecar'
import { renderWithProviders, createMockAppConfig, createMockFinancialData, mockFetch } from '../../test/testUtils'

describe('ChatSidecar', () => {
  const mockConfig = createMockAppConfig()
  const mockData = createMockFinancialData()
  const mockOnClose = vi.fn()
  const mockOnDataUpdate = vi.fn()
  const mockOnTimeScaleChange = vi.fn()

  beforeEach(() => {
    mockOnClose.mockClear()
    mockOnDataUpdate.mockClear()
    mockOnTimeScaleChange.mockClear()
    
    // Mock successful chat API response
    mockFetch({
      message: 'I can help you with your financial model. What would you like to do?',
      actions: []
    })
  })

  it('renders chat sidecar when open', () => {
    renderWithProviders(
      <ChatSidecar
        isOpen={true}
        onClose={mockOnClose}
        data={mockData}
        onDataUpdate={mockOnDataUpdate}
        onTimeScaleChange={mockOnTimeScaleChange}
        config={mockConfig}
      />
    )
    
    expect(screen.getByText(/AI Assistant/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/Ask me anything/i)).toBeInTheDocument()
  })

  it('does not render when closed', () => {
    renderWithProviders(
      <ChatSidecar
        isOpen={false}
        onClose={mockOnClose}
        data={mockData}
        onDataUpdate={mockOnDataUpdate}
        onTimeScaleChange={mockOnTimeScaleChange}
        config={mockConfig}
      />
    )
    
    expect(screen.queryByText(/AI Assistant/i)).not.toBeInTheDocument()
  })

  it('displays welcome message initially', () => {
    renderWithProviders(
      <ChatSidecar
        isOpen={true}
        onClose={mockOnClose}
        data={mockData}
        onDataUpdate={mockOnDataUpdate}
        onTimeScaleChange={mockOnTimeScaleChange}
        config={mockConfig}
      />
    )
    
    expect(screen.getByText(/Hello! I'm your AI financial modeling assistant/i)).toBeInTheDocument()
  })

  it('shows quick action buttons', () => {
    renderWithProviders(
      <ChatSidecar
        isOpen={true}
        onClose={mockOnClose}
        data={mockData}
        onDataUpdate={mockOnDataUpdate}
        onTimeScaleChange={mockOnTimeScaleChange}
        config={mockConfig}
      />
    )
    
    expect(screen.getByText(/Generate Projections/i)).toBeInTheDocument()
    expect(screen.getByText(/Add Sub-rows/i)).toBeInTheDocument()
    expect(screen.getByText(/Switch Time Scale/i)).toBeInTheDocument()
  })

  it('sends message when user types and presses enter', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <ChatSidecar
        isOpen={true}
        onClose={mockOnClose}
        data={mockData}
        onDataUpdate={mockOnDataUpdate}
        onTimeScaleChange={mockOnTimeScaleChange}
        config={mockConfig}
      />
    )
    
    const input = screen.getByPlaceholderText(/Ask me anything/i)
    await user.type(input, 'What is the revenue growth rate?')
    await user.keyboard('{Enter}')
    
    await waitFor(() => {
      expect(screen.getByText(/What is the revenue growth rate?/i)).toBeInTheDocument()
    })
  })

  it('sends message when send button is clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <ChatSidecar
        isOpen={true}
        onClose={mockOnClose}
        data={mockData}
        onDataUpdate={mockOnDataUpdate}
        onTimeScaleChange={mockOnTimeScaleChange}
        config={mockConfig}
      />
    )
    
    const input = screen.getByPlaceholderText(/Ask me anything/i)
    await user.type(input, 'Show me the profit margins')
    
    const sendButton = screen.getByRole('button', { name: /send/i })
    await user.click(sendButton)
    
    await waitFor(() => {
      expect(screen.getByText(/Show me the profit margins/i)).toBeInTheDocument()
    })
  })

  it('displays AI response after sending message', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <ChatSidecar
        isOpen={true}
        onClose={mockOnClose}
        data={mockData}
        onDataUpdate={mockOnDataUpdate}
        onTimeScaleChange={mockOnTimeScaleChange}
        config={mockConfig}
      />
    )
    
    const input = screen.getByPlaceholderText(/Ask me anything/i)
    await user.type(input, 'Help me understand revenue')
    await user.keyboard('{Enter}')
    
    await waitFor(() => {
      expect(screen.getByText(/I can help you with your financial model/i)).toBeInTheDocument()
    })
  })

  it('shows loading indicator while processing message', async () => {
    const user = userEvent.setup()
    
    // Mock delayed response
    mockFetch(
      new Promise(resolve => 
        setTimeout(() => resolve({
          message: 'Response after delay',
          actions: []
        }), 1000)
      )
    )
    
    renderWithProviders(
      <ChatSidecar
        isOpen={true}
        onClose={mockOnClose}
        data={mockData}
        onDataUpdate={mockOnDataUpdate}
        onTimeScaleChange={mockOnTimeScaleChange}
        config={mockConfig}
      />
    )
    
    const input = screen.getByPlaceholderText(/Ask me anything/i)
    await user.type(input, 'Test message')
    await user.keyboard('{Enter}')
    
    expect(screen.getByText(/Thinking/i)).toBeInTheDocument()
  })

  it('handles quick action button clicks', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <ChatSidecar
        isOpen={true}
        onClose={mockOnClose}
        data={mockData}
        onDataUpdate={mockOnDataUpdate}
        onTimeScaleChange={mockOnTimeScaleChange}
        config={mockConfig}
      />
    )
    
    const projectionsButton = screen.getByText(/Generate Projections/i)
    await user.click(projectionsButton)
    
    await waitFor(() => {
      expect(screen.getByText(/Generate Projections/i)).toBeInTheDocument()
    })
  })

  it('executes time scale change actions', async () => {
    const user = userEvent.setup()
    
    // Mock response with time scale change action
    mockFetch({
      message: 'I\'ll switch to monthly view for you.',
      actions: [{
        type: 'time_scale_change',
        payload: { newTimeScale: 'Monthly' }
      }]
    })
    
    renderWithProviders(
      <ChatSidecar
        isOpen={true}
        onClose={mockOnClose}
        data={mockData}
        onDataUpdate={mockOnDataUpdate}
        onTimeScaleChange={mockOnTimeScaleChange}
        config={mockConfig}
      />
    )
    
    const input = screen.getByPlaceholderText(/Ask me anything/i)
    await user.type(input, 'Switch to monthly view')
    await user.keyboard('{Enter}')
    
    await waitFor(() => {
      expect(mockOnTimeScaleChange).toHaveBeenCalledWith('Monthly')
    })
  })

  it('executes data modification actions', async () => {
    const user = userEvent.setup()
    
    // Mock response with data modification action
    mockFetch({
      message: 'I\'ve increased the revenue by 10%.',
      actions: [{
        type: 'data_modification',
        payload: { 
          updatedData: {
            ...mockData,
            rows: mockData.rows.map(row => 
              row.name === 'Total Revenue' 
                ? { ...row, values: row.values.map(v => v * 1.1) }
                : row
            )
          }
        }
      }]
    })
    
    renderWithProviders(
      <ChatSidecar
        isOpen={true}
        onClose={mockOnClose}
        data={mockData}
        onDataUpdate={mockOnDataUpdate}
        onTimeScaleChange={mockOnTimeScaleChange}
        config={mockConfig}
      />
    )
    
    const input = screen.getByPlaceholderText(/Ask me anything/i)
    await user.type(input, 'Increase revenue by 10%')
    await user.keyboard('{Enter}')
    
    await waitFor(() => {
      expect(mockOnDataUpdate).toHaveBeenCalled()
    })
  })

  it('closes chat when close button is clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <ChatSidecar
        isOpen={true}
        onClose={mockOnClose}
        data={mockData}
        onDataUpdate={mockOnDataUpdate}
        onTimeScaleChange={mockOnTimeScaleChange}
        config={mockConfig}
      />
    )
    
    const closeButton = screen.getByRole('button', { name: /close/i })
    await user.click(closeButton)
    
    expect(mockOnClose).toHaveBeenCalled()
  })

  it('maintains conversation history', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <ChatSidecar
        isOpen={true}
        onClose={mockOnClose}
        data={mockData}
        onDataUpdate={mockOnDataUpdate}
        onTimeScaleChange={mockOnTimeScaleChange}
        config={mockConfig}
      />
    )
    
    const input = screen.getByPlaceholderText(/Ask me anything/i)
    
    // Send first message
    await user.type(input, 'First message')
    await user.keyboard('{Enter}')
    
    await waitFor(() => {
      expect(screen.getByText(/First message/i)).toBeInTheDocument()
    })
    
    // Send second message
    await user.clear(input)
    await user.type(input, 'Second message')
    await user.keyboard('{Enter}')
    
    await waitFor(() => {
      expect(screen.getByText(/First message/i)).toBeInTheDocument()
      expect(screen.getByText(/Second message/i)).toBeInTheDocument()
    })
  })

  it('handles API errors gracefully', async () => {
    const user = userEvent.setup()
    mockFetch(null, 500) // Mock API error
    
    renderWithProviders(
      <ChatSidecar
        isOpen={true}
        onClose={mockOnClose}
        data={mockData}
        onDataUpdate={mockOnDataUpdate}
        onTimeScaleChange={mockOnTimeScaleChange}
        config={mockConfig}
      />
    )
    
    const input = screen.getByPlaceholderText(/Ask me anything/i)
    await user.type(input, 'Test message')
    await user.keyboard('{Enter}')
    
    await waitFor(() => {
      expect(screen.getByText(/Sorry, I encountered an error/i)).toBeInTheDocument()
    })
  })

  it('prevents sending empty messages', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <ChatSidecar
        isOpen={true}
        onClose={mockOnClose}
        data={mockData}
        onDataUpdate={mockOnDataUpdate}
        onTimeScaleChange={mockOnTimeScaleChange}
        config={mockConfig}
      />
    )
    
    const input = screen.getByPlaceholderText(/Ask me anything/i)
    await user.keyboard('{Enter}')
    
    // Should not send empty message
    expect(screen.queryByText(/^\s*$/)).not.toBeInTheDocument()
  })

  it('scrolls to bottom when new messages are added', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <ChatSidecar
        isOpen={true}
        onClose={mockOnClose}
        data={mockData}
        onDataUpdate={mockOnDataUpdate}
        onTimeScaleChange={mockOnTimeScaleChange}
        config={mockConfig}
      />
    )
    
    const input = screen.getByPlaceholderText(/Ask me anything/i)
    await user.type(input, 'Test scroll behavior')
    await user.keyboard('{Enter}')
    
    // Check if chat container scrolls to bottom
    // This might require checking scroll position or using test-specific attributes
  })
})