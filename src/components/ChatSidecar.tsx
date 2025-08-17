import { useState, useRef, useEffect } from 'react'
import { Send, X, Bot, User, Lightbulb, TrendingUp, Plus, Calendar, Clock, CheckCircle, AlertCircle, Wifi, WifiOff } from 'lucide-react'
import { AppConfig } from './FinanceApp'
import { processUserRequest } from '../utils/chatProcessor'
import { processMultiTurnRequest } from '../utils/multiTurnChatProcessor'
import { ollamaHealthMonitor, OllamaHealthStatus } from '../utils/ollamaHealthMonitor'

interface ChatMessage {
  id: string
  type: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  actions?: ChatAction[]
  intent?: string
  confidence?: number
}

interface ChatAction {
  type: 'time_scale_change' | 'data_modification' | 'forecast_generation'
  payload: any
  executed: boolean
  description?: string
}

interface ChatSidecarProps {
  isOpen: boolean
  onClose: () => void
  data: any
  onDataUpdate: (newData: any) => void
  config: AppConfig
}

export function ChatSidecar({ isOpen, onClose, data, onDataUpdate, config }: ChatSidecarProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      type: 'assistant',
      content: `Hi! I'm your enhanced AI finance assistant with multi-turn conversation capabilities and intelligent context management. I can help you with your ${config.statementType.replace('-', ' ')} in several ways:\n\n• **Time Scale Operations**: "Switch to quarterly view" or "Change to monthly periods"\n• **Data Analysis**: "What does this trend mean?" or "Analyze my revenue growth"\n• **Data Modifications**: "Increase revenue by 10%" or "Add marketing expenses"\n• **Forecasting**: "Project next 4 quarters with 5% growth"\n• **Model Validation**: "Check my calculations" or "Validate data integrity"\n\nI maintain context across our conversation and learn from our interactions. Feel free to ask follow-up questions! What would you like to explore?`,
      timestamp: new Date(),
      intent: 'welcome',
      confidence: 1.0
    }
  ])
  const [inputValue, setInputValue] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [conversationContext, setConversationContext] = useState<any>({})
  const [healthStatus, setHealthStatus] = useState<OllamaHealthStatus | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Monitor Ollama health status
  useEffect(() => {
    const unsubscribe = ollamaHealthMonitor.onHealthChange((status) => {
      setHealthStatus(status)
    })

    // Get initial health status
    ollamaHealthMonitor.getHealthStatusCached().then(setHealthStatus)

    return unsubscribe
  }, [])

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isProcessing) return

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: inputValue.trim(),
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    const currentInput = inputValue.trim()
    setInputValue('')
    setIsProcessing(true)

    try {
      // Use enhanced multi-turn chat processing
      const response = await processMultiTurnRequestLocal(currentInput, messages, data, config)
      
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: response.message,
        timestamp: new Date(),
        actions: response.actions || [],
        intent: response.intent,
        confidence: response.confidence
      }

      setMessages(prev => [...prev, assistantMessage])
      
      // Update conversation context
      setConversationContext(prev => ({
        ...prev,
        lastIntent: response.intent,
        lastActions: response.actions
      }))
      
      // Execute any actions
      if (response.actions && response.actions.length > 0) {
        await executeActions(response.actions, assistantMessage.id)
      }
      
      if (response.updatedData) {
        onDataUpdate(response.updatedData)
      }
    } catch (error) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        type: 'assistant',
        content: 'I apologize, but I encountered an error processing your request. Please try rephrasing your question or request.',
        timestamp: new Date(),
        intent: 'error',
        confidence: 0.1
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsProcessing(false)
    }
  }

  const processMultiTurnRequestLocal = async (
    userInput: string,
    conversationHistory: ChatMessage[],
    currentData: any,
    config: AppConfig
  ) => {
    try {
      // Use the enhanced multi-turn processor
      return await processMultiTurnRequest(userInput, conversationHistory, currentData, config)
    } catch (error) {
      console.error('Multi-turn chat error:', error)
      // Fallback to original processor
      return await processUserRequest(userInput, currentData, config)
    }
  }

  const executeActions = async (actions: ChatAction[], messageId: string) => {
    for (const action of actions) {
      try {
        switch (action.type) {
          case 'time_scale_change':
            await handleTimeScaleAction(action, messageId)
            break
          case 'data_modification':
            await handleDataModificationAction(action, messageId)
            break
          case 'forecast_generation':
            await handleForecastAction(action, messageId)
            break
        }
      } catch (error) {
        console.error(`Error executing action ${action.type}:`, error)
      }
    }
  }

  const handleTimeScaleAction = async (action: ChatAction, messageId: string) => {
    const { newTimeScale } = action.payload
    
    // Update the message to show action is being executed
    setMessages(prev => prev.map(msg => 
      msg.id === messageId 
        ? {
            ...msg,
            actions: msg.actions?.map(a => 
              a.type === action.type ? { ...a, executed: true } : a
            )
          }
        : msg
    ))

    // Simulate time scale change (this would integrate with your existing time scale logic)
    const updatedData = await simulateTimeScaleChange(newTimeScale, data, config)
    if (updatedData) {
      onDataUpdate(updatedData)
    }
  }

  const handleDataModificationAction = async (action: ChatAction, messageId: string) => {
    const { field, amount, operation } = action.payload
    
    setMessages(prev => prev.map(msg => 
      msg.id === messageId 
        ? {
            ...msg,
            actions: msg.actions?.map(a => 
              a.type === action.type ? { ...a, executed: true } : a
            )
          }
        : msg
    ))

    // Simulate data modification
    const updatedData = await simulateDataModification(field, amount, operation, data)
    if (updatedData) {
      onDataUpdate(updatedData)
    }
  }

  const handleForecastAction = async (action: ChatAction, messageId: string) => {
    const { growthRate, method } = action.payload
    
    setMessages(prev => prev.map(msg => 
      msg.id === messageId 
        ? {
            ...msg,
            actions: msg.actions?.map(a => 
              a.type === action.type ? { ...a, executed: true } : a
            )
          }
        : msg
    ))

    // Use existing forecast logic
    const response = await processUserRequest(`Project with ${growthRate}% growth`, data, config)
    if (response.updatedData) {
      onDataUpdate(response.updatedData)
    }
  }

  // Simulation functions (these would integrate with your existing logic)
  const simulateTimeScaleChange = async (newTimeScale: string, currentData: any, config: AppConfig) => {
    // Use the time scale engine for intelligent conversion
    try {
      const { timeScaleEngine } = await import('../utils/timeScaleEngine')
      
      // Determine current time scale from data columns
      const currentScale = currentData.columns.some((col: string) => col.includes('Q')) ? 'Quarterly' :
                          currentData.columns.some((col: string) => /Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec/.test(col)) ? 'Monthly' : 'Annual'
      
      const convertedData = timeScaleEngine.convertTimeScale(
        currentData,
        currentScale as any,
        newTimeScale as any,
        config.statementType,
        config.timeScale
      )
      
      return convertedData
    } catch (error) {
      console.error('Time scale conversion error:', error)
      // Fallback to original logic
      const response = await processUserRequest(`Change to ${newTimeScale.toLowerCase()}`, currentData, config)
      return response.updatedData
    }
  }

  const simulateDataModification = async (field: string, amount: number, operation: string, currentData: any) => {
    // This would implement the data modification logic
    const updatedData = JSON.parse(JSON.stringify(currentData))
    
    // Find the field and modify it
    const fieldRow = updatedData.rows.find((row: any) => 
      row.name.toLowerCase().includes(field.toLowerCase())
    )
    
    if (fieldRow) {
      fieldRow.values = fieldRow.values.map((value: number) => {
        if (operation === 'increase') {
          return value * (1 + amount / 100)
        } else if (operation === 'decrease') {
          return value * (1 - amount / 100)
        }
        return value
      })
    }
    
    return updatedData
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const quickActions = [
    {
      icon: TrendingUp,
      text: 'Project with 5% growth',
      action: () => setInputValue('Project future periods with 5% quarterly growth')
    },
    {
      icon: Calendar,
      text: 'Switch to quarterly',
      action: () => setInputValue('Switch to quarterly view')
    },
    {
      icon: Plus,
      text: 'Increase revenue by 10%',
      action: () => setInputValue('Increase revenue by 10%')
    },
    {
      icon: Lightbulb,
      text: 'Analyze trends',
      action: () => setInputValue('What trends do you see in my financial data?')
    },
    {
      icon: CheckCircle,
      text: 'Validate calculations',
      action: () => setInputValue('Please validate my financial model calculations')
    },
    {
      icon: AlertCircle,
      text: 'Check data integrity',
      action: () => setInputValue('Check my data for any inconsistencies or errors')
    }
  ]

  if (!isOpen) return null

  return (
    <div className="fixed right-0 top-0 h-full w-96 bg-white border-l border-gray-200 shadow-2xl z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-purple-50 to-blue-50">
        <div className="flex items-center">
          <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-2 rounded-lg mr-3">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="font-semibold text-gray-900">AI Assistant</h3>
              {healthStatus && (
                <div className="flex items-center">
                  {healthStatus.available ? (
                    <Wifi className="w-3 h-3 text-green-500" />
                  ) : (
                    <WifiOff className="w-3 h-3 text-red-500" />
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center space-x-2">
              <p className="text-sm text-gray-600">Enhanced multi-turn conversations</p>
              {healthStatus && !healthStatus.available && (
                <span className="text-xs text-red-600 bg-red-50 px-2 py-1 rounded">
                  Offline mode
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          {healthStatus && healthStatus.available && (
            <div className="text-xs text-gray-500">
              {Math.round(healthStatus.performance.averageResponseTime)}ms avg
            </div>
          )}
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="p-4 border-b border-gray-100 bg-gray-50">
        <h4 className="text-sm font-medium text-gray-700 mb-3">Quick Actions</h4>
        <div className="grid grid-cols-2 gap-2">
          {quickActions.map((action, index) => {
            const IconComponent = action.icon
            return (
              <button
                key={index}
                onClick={action.action}
                className="flex items-center p-2 text-xs bg-white hover:bg-blue-50 border border-gray-200 rounded-lg transition-colors text-left"
              >
                <IconComponent className="w-3 h-3 mr-2 text-blue-600 flex-shrink-0" />
                <span className="text-gray-700 leading-tight">{action.text}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`flex items-start space-x-2 max-w-[85%] ${
              message.type === 'user' ? 'flex-row-reverse space-x-reverse' : ''
            }`}>
              <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                message.type === 'user' 
                  ? 'bg-blue-600' 
                  : 'bg-gradient-to-r from-purple-600 to-blue-600'
              }`}>
                {message.type === 'user' ? (
                  <User className="w-4 h-4 text-white" />
                ) : (
                  <Bot className="w-4 h-4 text-white" />
                )}
              </div>
              
              <div className="flex flex-col space-y-2">
                <div className={`rounded-2xl px-4 py-3 ${
                  message.type === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                  
                  {/* Show intent and confidence for assistant messages */}
                  {message.type === 'assistant' && message.intent && message.intent !== 'welcome' && (
                    <div className="flex items-center space-x-2 mt-2 text-xs text-gray-500">
                      <span className="bg-gray-200 px-2 py-1 rounded">
                        {message.intent.replace('_', ' ')}
                      </span>
                      {message.confidence && (
                        <span className="text-gray-400">
                          {Math.round(message.confidence * 100)}% confident
                        </span>
                      )}
                    </div>
                  )}
                  
                  <p className={`text-xs mt-2 ${
                    message.type === 'user' ? 'text-blue-100' : 'text-gray-500'
                  }`}>
                    {message.timestamp.toLocaleTimeString([], { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </p>
                </div>
                
                {/* Show actions if present */}
                {message.actions && message.actions.length > 0 && (
                  <div className="space-y-1">
                    {message.actions.map((action, index) => (
                      <div
                        key={index}
                        className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-xs ${
                          action.executed 
                            ? 'bg-green-50 text-green-700 border border-green-200' 
                            : 'bg-yellow-50 text-yellow-700 border border-yellow-200'
                        }`}
                      >
                        {action.executed ? (
                          <CheckCircle className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        <span>
                          {action.executed ? 'Executed: ' : 'Action: '}
                          {action.type.replace('_', ' ')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        
        {isProcessing && (
          <div className="flex justify-start">
            <div className="flex items-start space-x-2">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="bg-gray-100 rounded-2xl px-4 py-3">
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-200 bg-white">
        <div className="flex items-end space-x-2">
          <div className="flex-1">
            <textarea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask me to modify your financial model..."
              className="w-full p-3 border border-gray-300 rounded-xl resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={2}
              disabled={isProcessing}
            />
          </div>
          <button
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || isProcessing}
            className={`p-3 rounded-xl transition-colors ${
              inputValue.trim() && !isProcessing
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
        
        <p className="text-xs text-gray-500 mt-2 text-center">
          Press Enter to send • Shift+Enter for new line
        </p>
      </div>
    </div>
  )
}