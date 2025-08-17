# Testing Documentation

## Overview

This document outlines the comprehensive testing strategy implemented for the Financial Modeling Tool. The testing suite includes unit tests, integration tests, end-to-end tests, performance tests, and memory leak detection.

## Test Structure

```
src/test/
├── basic/                  # Basic functionality tests
├── integration/           # Integration tests for AI services
├── e2e/                   # End-to-end user workflow tests
├── performance/           # Performance and load tests
├── memory/               # Memory leak detection tests
├── testUtils.tsx         # Shared testing utilities
├── setup.ts              # Test environment setup
└── README.md             # This documentation
```

## Test Categories

### 1. Unit Tests (`src/components/__tests__/`, `src/utils/__tests__/`, `src/lib/__tests__/`)

**Purpose**: Test individual components and functions in isolation.

**Coverage**:
- React components (WelcomeScreen, ConfigurationScreen, FinancialGrid, etc.)
- Utility functions (financial data generation, time scale conversion)
- Library functions (validation, formula engine, error handling)

**Key Features**:
- Component rendering and user interactions
- Props validation and state management
- Function input/output validation
- Error handling and edge cases

### 2. Integration Tests (`src/test/integration/`)

**Purpose**: Test interactions between different parts of the system, especially AI services.

**Coverage**:
- AI service integration (Ollama, cell explanations, chat processing)
- API endpoint interactions
- Service health monitoring
- Multi-turn conversation handling

**Key Features**:
- Mock API responses and error scenarios
- Service availability testing
- Context management and conversation flow
- Performance under load

### 3. End-to-End Tests (`src/test/e2e/`)

**Purpose**: Test complete user workflows from start to finish.

**Coverage**:
- Complete financial statement creation workflows
- User navigation and interaction flows
- Cross-component data flow
- Error recovery and graceful degradation

**Key Features**:
- Full application workflow testing
- User interaction simulation
- Accessibility compliance
- Cross-browser compatibility considerations

### 4. Performance Tests (`src/test/performance/`)

**Purpose**: Ensure the application performs well under various conditions.

**Coverage**:
- Data generation performance
- Time scale conversion efficiency
- Large dataset handling
- Concurrent operation performance

**Key Features**:
- Execution time benchmarks
- Memory usage monitoring
- Stress testing with large datasets
- Concurrent operation handling

### 5. Memory Leak Tests (`src/test/memory/`)

**Purpose**: Detect and prevent memory leaks in the application.

**Coverage**:
- Component lifecycle memory management
- Event listener cleanup
- Promise and async operation cleanup
- Large object creation and disposal

**Key Features**:
- Memory usage tracking over time
- Garbage collection verification
- Circular reference detection
- Resource cleanup validation

## Test Utilities

### `testUtils.tsx`

Provides shared utilities for testing:

- **`renderWithProviders`**: Custom render function for React components
- **`createMockAppConfig`**: Factory for creating mock application configurations
- **`createMockFinancialData`**: Factory for creating mock financial data
- **`mockFetch`**: Utility for mocking API responses
- **`createMockOllamaService`**: Mock Ollama service for testing

### Mock Data Generators

```typescript
// Example usage
const mockConfig = createMockAppConfig({
  statementType: 'income-statement',
  industry: 'Technology',
  timeScale: 'Quarterly',
  companySize: 'Medium'
})

const mockData = createMockFinancialData({
  columns: ['TTM', 'Q1 2024', 'Q2 2024'],
  rows: [/* financial data rows */]
})
```

## Running Tests

### Individual Test Categories

```bash
# Run unit tests only
npm run test:unit

# Run integration tests
npm run test:integration

# Run end-to-end tests
npm run test:e2e

# Run backend tests
npm run test:backend

# Run performance tests
npm run test:performance

# Run memory leak tests
npm run test:memory
```

### All Tests

```bash
# Run all tests
npm run test:all

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch

# Run tests with UI
npm run test:ui
```

## Test Configuration

### Vitest Configuration (`vitest.config.ts`)

```typescript
export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
})
```

### Test Setup (`src/test/setup.ts`)

- Configures jest-dom matchers for enhanced assertions
- Sets up cleanup after each test
- Provides global test utilities

## Continuous Integration

### GitHub Actions Workflow (`.github/workflows/test.yml`)

The CI pipeline includes:

1. **Test Matrix**: Tests across Node.js 18.x and 20.x
2. **Linting**: ESLint validation
3. **Type Checking**: TypeScript compilation
4. **Unit Tests**: Component and utility testing
5. **Integration Tests**: Service integration validation
6. **E2E Tests**: Complete workflow testing
7. **Coverage**: Code coverage reporting
8. **Performance**: Performance regression detection
9. **Security**: Dependency vulnerability scanning

### Test Stages

```yaml
jobs:
  test:           # Main test suite
  backend-test:   # Backend-specific tests
  performance-test: # Performance validation
  security-test:  # Security scanning
```

## Best Practices

### Writing Tests

1. **Descriptive Names**: Use clear, descriptive test names
2. **Arrange-Act-Assert**: Follow the AAA pattern
3. **Single Responsibility**: Each test should verify one thing
4. **Mock External Dependencies**: Use mocks for external services
5. **Test Edge Cases**: Include boundary conditions and error scenarios

### Component Testing

```typescript
describe('ComponentName', () => {
  it('should render with required props', () => {
    renderWithProviders(<ComponentName prop="value" />)
    expect(screen.getByText('Expected Text')).toBeInTheDocument()
  })

  it('should handle user interactions', async () => {
    const user = userEvent.setup()
    const mockHandler = vi.fn()
    
    renderWithProviders(<ComponentName onAction={mockHandler} />)
    
    await user.click(screen.getByRole('button'))
    expect(mockHandler).toHaveBeenCalled()
  })
})
```

### Service Testing

```typescript
describe('ServiceName', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should handle successful responses', async () => {
    mockFetch({ data: 'success' })
    
    const result = await serviceFunction()
    expect(result).toEqual({ data: 'success' })
  })

  it('should handle errors gracefully', async () => {
    mockFetch(null, 500)
    
    const result = await serviceFunction()
    expect(result.error).toBeDefined()
  })
})
```

## Coverage Goals

- **Unit Tests**: 90%+ line coverage
- **Integration Tests**: All API endpoints and service interactions
- **E2E Tests**: All major user workflows
- **Performance Tests**: All data-intensive operations
- **Memory Tests**: All long-running operations

## Debugging Tests

### Common Issues

1. **Component Not Found**: Check if component is properly imported and rendered
2. **Async Operations**: Use `waitFor` for async operations
3. **Mock Issues**: Ensure mocks are properly configured and cleared
4. **Environment Issues**: Verify test environment setup

### Debugging Tools

```bash
# Run specific test file
npm run test -- ComponentName.test.tsx

# Run tests in debug mode
npm run test -- --reporter=verbose

# Run tests with UI for interactive debugging
npm run test:ui
```

## Future Enhancements

1. **Visual Regression Testing**: Screenshot comparison for UI changes
2. **Accessibility Testing**: Automated a11y validation
3. **Cross-Browser Testing**: Automated testing across different browsers
4. **Load Testing**: Automated performance testing under load
5. **Contract Testing**: API contract validation

## Maintenance

- **Regular Updates**: Keep testing dependencies up to date
- **Coverage Monitoring**: Monitor and maintain test coverage
- **Performance Baselines**: Update performance benchmarks as needed
- **Test Cleanup**: Remove obsolete tests and update outdated ones

This comprehensive testing strategy ensures the Financial Modeling Tool maintains high quality, performance, and reliability across all features and use cases.