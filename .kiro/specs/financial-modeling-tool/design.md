# Design Document

## Overview

The financial modeling tool is implemented as a modern web application with a React frontend, Node.js backend, and Ollama AI integration. The system provides a Google Sheets-like interface for financial modeling with intelligent cell explanations, AI-powered chat assistance, and comprehensive data generation capabilities. The tool supports three primary financial statement types (Income Statement, Balance Sheet, and Cash Flow Statement) with advanced time scale management and accurate period calculations. The architecture emphasizes user experience, performance, and reliable AI integration with graceful fallbacks.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    A[React Frontend] --> B[Node.js Backend API]
    B --> C[Ollama AI Service]
    B --> D[SQLite Database]
    A --> E[Local Data Processing]
    C --> F[mistral:7b Model]
    E --> G[Financial Data Generator]
    E --> H[Cell Explanation Engine]
```

### Technology Stack

- **Frontend**: React 18 with TypeScript, Vite for development
- **Styling**: Tailwind CSS with custom components
- **Backend**: Node.js with Express and TypeScript
- **AI Engine**: Ollama with mistral:7b model
- **Database**: SQLite for local data persistence
- **Icons**: Lucide React for consistent iconography
- **State Management**: React hooks with local state management

## Components and Interfaces

### 1. Main Application Flow (FinanceApp)

**Purpose**: Orchestrates the main application flow from welcome to configuration to grid.

**Key Features**:

- Multi-step wizard interface
- State management for application flow
- Configuration persistence

**Interface**:

```typescript
export interface AppConfig {
  statementType: StatementType;
  industry: string;
  timeScale: string;
  companySize: string;
}

export type StatementType =
  | "income-statement"
  | "balance-sheet"
  | "cash-flow-statement";
```

### 2. Welcome Screen

**Purpose**: Provides an engaging entry point with animated suggestion pills for statement selection.

**Key Features**:

- Animated suggestion pills with hover effects for Income Statement, Balance Sheet, and Cash Flow Statement
- Modern gradient design
- Clear statement type descriptions
- Responsive layout

**Interface**:

```typescript
interface WelcomeScreenProps {
  onStatementSelect: (statement: StatementType) => void;
}
```

### 3. Configuration Screen

**Purpose**: Collects industry, time scale, and company size configuration with real-time preview.

**Key Features**:

- Dropdown selections for all configuration options
- Real-time preview of selected options
- Validation and completion checking
- Back navigation support

**Interface**:

```typescript
interface ConfigurationScreenProps {
  statementType: StatementType;
  onConfigComplete: (config: AppConfig) => void;
  onBack: () => void;
}
```

### 4. Financial Grid

**Purpose**: Main spreadsheet interface with cell selection, AI explanations, and chat integration.

**Key Features**:

- Excel-like grid with sticky headers
- Cell selection (single and range)
- Hover indicators for calculated cells
- Integration with chat sidecar
- Professional table styling with borders and hover effects

**Interface**:

```typescript
interface FinancialGridProps {
  config: AppConfig;
  onBack: () => void;
  onStartOver: () => void;
}

interface SelectedCell {
  rowIndex: number;
  colIndex: number;
  rowData: any;
  columnName: string;
  value: number;
}

interface SelectedRange {
  startRow: number;
  endRow: number;
  startCol: number;
  endCol: number;
  cells: SelectedCell[];
}
```

### 5. Cell Explanation Panel

**Purpose**: Displays AI-powered explanations for selected cells with modern modal design.

**Key Features**:

- Modern modal with gradient header
- AI-generated explanations with fallback
- Key insights and contextual information
- Range analysis for multi-cell selections
- Formula display for calculated cells

**Interface**:

```typescript
interface CellExplanationPanelProps {
  selectedCell: SelectedCell | null;
  selectedRange: SelectedRange | null;
  config: AppConfig;
  onClose: () => void;
}

interface ExplanationResult {
  explanation: string;
  insights: string[];
}
```

### 6. Ollama-Powered Chat Interface

**Purpose**: Multi-turn conversational AI assistant for financial modeling operations and data analysis.

**Key Features**:

- Multi-turn conversation with context retention
- Natural language time scale operations ("switch to quarterly", "show monthly data")
- Data analysis and insights through conversation
- Direct model modifications via chat commands
- Integration with local Ollama instance using financial modeling prompts

**Interface**:

```typescript
interface ChatInterfaceProps {
  isOpen: boolean;
  onClose: () => void;
  data: FinancialData;
  onDataUpdate: (data: FinancialData) => void;
  onTimeScaleChange: (newTimeScale: string) => void;
  config: AppConfig;
}

interface ChatMessage {
  id: string;
  type: "user" | "assistant" | "system";
  content: string;
  timestamp: Date;
  actions?: ChatAction[];
}

interface ChatAction {
  type: "time_scale_change" | "data_modification" | "forecast_generation";
  payload: any;
  executed: boolean;
}

interface ConversationContext {
  currentModel: FinancialData;
  recentChanges: ModelChange[];
  userIntent: string;
  conversationHistory: ChatMessage[];
}
```

### 7. Auto-Forecasting Engine

**Purpose**: Intelligent forecasting system that generates future projections based on historical data updates.

**Key Features**:

- Contextual forecast button that appears when historical data is updated
- Industry-specific growth rate application
- Seasonal adjustment factors
- Trend analysis and projection
- Batch forecasting for multiple related fields

**Interface**:

```typescript
interface AutoForecastProps {
  updatedCell: SelectedCell;
  historicalData: FinancialData;
  config: AppConfig;
  onForecastGenerated: (forecastedData: FinancialData) => void;
}

interface ForecastEngine {
  generateForecast(
    historicalData: number[],
    periods: number,
    options: ForecastOptions
  ): ForecastResult;

  applySeasonality(
    data: number[],
    industry: string,
    lineItem: string
  ): number[];

  calculateGrowthRates(
    historicalData: number[],
    industry: string
  ): GrowthPattern;
}

interface ForecastOptions {
  industry: string;
  companySize: string;
  lineItemType: "revenue" | "expense" | "balance_sheet" | "cash_flow";
  seasonalityEnabled: boolean;
  growthRateOverride?: number;
}

interface ForecastResult {
  projectedValues: number[];
  methodology: string;
  assumptions: string[];
  confidence: number;
  seasonalFactors?: number[];
}
```

### 8. Proportional Time Scale Engine

**Purpose**: Handles intelligent data transformation when switching between time scales while maintaining financial accuracy.

**Key Features**:

- Flow vs. point-in-time data differentiation
- Proportional scaling with appropriate rounding
- Financial statement integrity preservation
- Seasonal adjustment application
- Relationship maintenance between calculated fields

**Interface**:

```typescript
interface TimeScaleEngine {
  convertTimeScale(
    data: FinancialData,
    fromScale: TimeScale,
    toScale: TimeScale,
    statementType: StatementType
  ): FinancialData;

  scaleFlowData(
    values: number[],
    fromScale: TimeScale,
    toScale: TimeScale,
    seasonalFactors?: number[]
  ): number[];

  scalePointInTimeData(
    values: number[],
    fromScale: TimeScale,
    toScale: TimeScale
  ): number[];

  maintainFinancialIntegrity(
    data: FinancialData,
    statementType: StatementType
  ): FinancialData;
}

interface TimeScaleConversion {
  sourceScale: TimeScale;
  targetScale: TimeScale;
  conversionFactor: number;
  aggregationMethod: "sum" | "average" | "end_of_period";
  seasonalAdjustment: boolean;
}

type TimeScale = "monthly" | "quarterly" | "annual";

interface ScalingRule {
  lineItemPattern: RegExp;
  dataType: "flow" | "point_in_time";
  scalingMethod: "proportional" | "interpolated" | "end_of_period";
  seasonalityApplied: boolean;
}
```

### 7. Financial Data Generator

**Purpose**: Generates realistic, industry-specific financial data based on configuration.

**Key Features**:

- Industry-specific line items and values
- Realistic growth rates and patterns
- Calculated field relationships
- Time period adaptation
- Company size scaling

**Interface**:

```typescript
interface SpreadsheetData {
  columns: string[];
  rows: SpreadsheetRow[];
}

interface SpreadsheetRow {
  name: string;
  values: number[];
  isCalculated: boolean;
  isTotal: boolean;
  category: string;
  formula?: string;
  description?: string;
}
```

### 8. Cell Explanation Generator

**Purpose**: Provides AI-powered and local explanations for financial data cells.

**Key Features**:

- Ollama integration with mistral:7b
- Contextual prompt generation
- Local fallback explanations
- Industry-specific insights
- Range analysis capabilities

**Interface**:

```typescript
export async function generateCellExplanation(
  selectedCell: SelectedCell | null,
  selectedRange: SelectedRange | null,
  config: AppConfig
): Promise<ExplanationResult>;
```

### 9. Ollama Chat Processor

**Purpose**: Processes multi-turn conversations with Ollama for financial modeling operations and analysis.

**Key Features**:

- Natural language understanding for financial operations
- Context-aware conversation management
- Direct integration with Ollama API
- Intent classification and action execution
- Conversation memory and context retention

**Interface**:

```typescript
interface OllamaChatProcessor {
  processConversation(
    userInput: string,
    context: ConversationContext,
    config: AppConfig
  ): Promise<ChatProcessorResponse>;

  classifyIntent(
    userInput: string,
    context: ConversationContext
  ): Promise<UserIntent>;

  executeAction(
    intent: UserIntent,
    context: ConversationContext
  ): Promise<ActionResult>;

  maintainContext(
    newMessage: ChatMessage,
    context: ConversationContext
  ): ConversationContext;
}

interface ChatProcessorResponse {
  message: string;
  actions: ChatAction[];
  updatedData?: FinancialData;
  contextUpdate?: Partial<ConversationContext>;
}

interface UserIntent {
  type:
    | "time_scale_change"
    | "data_query"
    | "data_modification"
    | "analysis_request"
    | "forecast_request";
  parameters: Record<string, any>;
  confidence: number;
}

interface ActionResult {
  success: boolean;
  result?: any;
  error?: string;
  confirmationMessage: string;
}
```

## Data Models

### Financial Data Structure

```typescript
interface FinancialData {
  columns: string[]; // Time periods (TTM, 2024, 2025, etc.)
  rows: FinancialRow[];
}

interface FinancialRow {
  name: string; // Line item name
  values: number[]; // Values for each time period
  isCalculated: boolean; // Whether this row is calculated
  isTotal: boolean; // Whether this is a total/summary row
  category: string; // Category for grouping
  formula?: string; // Formula for calculated rows
  description?: string; // Description of the line item
  indent?: boolean; // Whether to indent (for sub-items)
  hasChildren?: boolean; // Whether this item has sub-items
}
```

### Configuration Data

```typescript
interface AppConfiguration {
  statementType: "income-statement" | "balance-sheet" | "cash-flow-statement";
  industry: string; // Selected industry
  timeScale: string; // Time scale for projections
  companySize: string; // Company size category
}
```

### Time Scale Management

The system implements intelligent time scale management that calculates the correct number of periods based on the projection range:

```typescript
const generateTimePeriods = (
  timeScale: string,
  originalProjectionRange?: string
): string[] => {
  // Determines number of years from original projection range
  // Calculates correct periods:
  // - Monthly: numberOfYears × 12 months
  // - Quarterly: numberOfYears × 4 quarters
  // - Annual: numberOfYears years
};
```

**Period Calculation Examples**:

- **5-Year Projection + Monthly**: TTM + 60 months (Jan 2025 - Dec 2029)
- **5-Year Projection + Quarterly**: TTM + 20 quarters (Q1 2025 - Q4 2029)
- **3-Year Projection + Monthly**: TTM + 36 months (Jan 2025 - Dec 2027)
- **3-Year Projection + Quarterly**: TTM + 12 quarters (Q1 2025 - Q4 2027)

## Backend Architecture

### API Endpoints

```typescript
// Analysis endpoints
POST /api/analysis/generate     // AI explanation generation
POST /api/analysis/chat        // Multi-turn chat processing
GET  /api/analysis/status      // AI service status

// Ollama integration endpoints
POST /api/ollama/chat          // Direct Ollama conversation
POST /api/ollama/analyze       // Financial data analysis
GET  /api/ollama/status        // Ollama service health check

// Forecasting endpoints
POST /api/forecast/generate    // Auto-forecast generation
POST /api/forecast/batch       // Batch forecasting for multiple fields
POST /api/forecast/validate    // Validate forecast parameters

// Time scale endpoints
POST /api/timescale/convert    // Convert data between time scales
POST /api/timescale/validate   // Validate time scale conversion
GET  /api/timescale/rules      // Get scaling rules for statement type

// Model endpoints (for future expansion)
POST /api/models/save          // Save financial models
GET  /api/models/list          // List saved models
GET  /api/models/:id           // Load specific model
```

### Enhanced Ollama Service Integration

```typescript
class OllamaService {
  constructor(
    model: string = "mistral:7b",
    fallbackModel: string = "mistral:7b"
  );

  // Core conversation methods
  async generateResponse(prompt: string, options?: any): Promise<string>;
  async processConversation(
    messages: ChatMessage[],
    context: ConversationContext
  ): Promise<string>;

  // Financial analysis methods
  async explainFormula(formula: string, context: any): Promise<any>;
  async analyzeFinancials(data: FinancialData): Promise<AnalysisResult>;
  async generateForecast(
    historicalData: number[],
    options: ForecastOptions
  ): Promise<ForecastResult>;

  // Time scale operations
  async processTimeScaleRequest(
    request: string,
    currentData: FinancialData,
    config: AppConfig
  ): Promise<TimeScaleActionResult>;

  // Data modification methods
  async processDataModification(
    request: string,
    currentData: FinancialData
  ): Promise<DataModificationResult>;

  // Service management
  async isAvailable(): Promise<boolean>;
  async getModelInfo(): Promise<ModelInfo>;
  async warmupModel(): Promise<void>;
}

interface AnalysisResult {
  insights: string[];
  trends: TrendAnalysis[];
  recommendations: string[];
  keyMetrics: Record<string, number>;
}

interface TimeScaleActionResult {
  action: "convert" | "display" | "analyze";
  newTimeScale?: string;
  convertedData?: FinancialData;
  message: string;
}

interface DataModificationResult {
  success: boolean;
  modifiedData?: FinancialData;
  changes: DataChange[];
  message: string;
}
```

### Database Schema

```sql
-- Future expansion for model persistence
CREATE TABLE financial_models (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  config JSON NOT NULL,
  data JSON NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user_sessions (
  id TEXT PRIMARY KEY,
  session_data JSON,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME
);
```

## Error Handling

### AI Integration Error Handling

- Graceful fallback to local explanations when Ollama is unavailable
- Timeout handling for AI requests (30 second default)
- Retry mechanisms with exponential backoff
- User-friendly error messages

### Data Validation

- Numeric validation for financial inputs
- Range validation for reasonable financial values
- Formula syntax validation
- Configuration completeness checking

### Frontend Error Boundaries

- React error boundaries for component-level error handling
- Graceful degradation when components fail
- User notification system for errors
- Automatic error reporting and logging

## Formula Validation & Testing

### Comprehensive Formula Validation

The system supports four primary financial statement templates with complete formula validation:

#### 1. Income Statement Template (11 sections)

- **Revenue**: Product Revenue + Service Revenue → Total Revenue
- **COGS**: Direct Materials + Direct Labor + Overhead → Total COGS
- **Gross Profit**: Total Revenue - Total COGS
- **Operating Expenses**: SG&A + R&D + Depreciation → Total OpEx
- **Operating Income**: Gross Profit - Total OpEx
- **Non-Operating**: Interest Income - Interest Expense + Other Gains/Losses
- **Pretax Income**: Operating Income + Net Non-Operating
- **Tax Provision**: Income tax calculation
- **Net Income**: Pretax Income - Tax Provision
- **Earnings Allocation**: Net Income - Preferred Dividends → Net Income to Common
- **EPS**: Basic EPS = Net Income to Common / Weighted Avg Shares

#### 2. Cash Flow Statement Template (4 sections)

- **Operating Activities**: Net Income + D&A + Stock Compensation + Working Capital Changes
- **Investing Activities**: CapEx + Acquisitions + Asset Sales + Securities
- **Financing Activities**: Debt Transactions + Equity Transactions + Dividends
- **Net Cash Movement**: Beginning Cash + Net Change = Ending Cash

#### 3. Balance Sheet Template (4 sections)

- **Assets**: Current Assets (Cash + AR + Inventory + Prepaid) + Non-Current Assets (PP&E + Intangibles + Investments)
- **Liabilities**: Current Liabilities (AP + Short-term Debt + Accrued) + Non-Current Liabilities (Long-term Debt + Deferred Tax)
- **Equity**: Common Stock + Retained Earnings + Additional Paid-In Capital - Treasury Stock
- **Balance Check**: Total Assets = Total Liabilities + Total Equity

#### 4. SaaS Business Model Template (21 sections)

- **Customer Metrics**: Starting + New - Churned = Ending Customers
- **Pricing**: Average Subscription Price + Expansion Revenue
- **Revenue**: MRR = Ending Customers × Avg Price; ARR = MRR × 12; Total = MRR + Expansion
- **COGS**: Hosting & Infrastructure + Support & Success
- **Operating Expenses**: Sales & Marketing + R&D + G&A
- **Financial Statements**: Complete Income Statement, Cash Flow, and Balance Sheet
- **Key SaaS Metrics**: CAC, LTV, LTV/CAC ratio, Churn rates, Revenue retention

### Formula Validation Rules

1. **Mathematical Accuracy**: All formulas follow standard accounting principles
2. **Balance Sheet Integrity**: Total Assets must equal Total Liabilities + Stockholders Equity
3. **Cash Flow Reconciliation**: Ending cash balance must match Balance Sheet cash position
4. **Time Hierarchy Consistency**: Values distribute/aggregate correctly across time periods
5. **Real-time Validation**: All calculations update automatically when dependencies change
6. **SaaS Metrics Validation**: Customer math, MRR/ARR calculations, and unit economics consistency

### Cross-Statement Validation

- **Cash Flow → Balance Sheet**: Ending Cash Balance must match Cash & Equivalents
- **Income Statement → Cash Flow**: Net Income flows to Operating Activities
- **Income Statement → Balance Sheet**: Net Income updates Retained Earnings
- **SaaS Model Integration**: All three statements maintain consistency with customer metrics

## Testing Strategy

### Formula Testing

- **Unit Tests**: Each formula validated with known inputs/outputs
- **Integration Tests**: Cross-statement validation (Cash Flow → Balance Sheet)
- **Time Hierarchy Tests**: Distribution and aggregation accuracy
- **Edge Case Tests**: Division by zero, negative values, large numbers

### Component Testing

- Unit tests for all React components
- Integration tests for data flow
- AI service mocking for reliable testing
- Snapshot testing for UI consistency

### Backend Testing

- API endpoint testing
- Ollama service integration testing
- Database operation testing
- Error handling validation

### End-to-End Testing

- Complete user workflow testing
- Cross-browser compatibility
- Performance testing under load
- AI integration reliability testing

## Performance Considerations

### Frontend Optimization

- React.memo for expensive components
- useCallback for event handlers
- Debounced updates for real-time calculations
- Virtual scrolling for large datasets (future)

### Backend Optimization

- Response caching for AI requests
- Database query optimization
- Connection pooling for Ollama
- Background processing for complex operations

### AI Integration Optimization

- Request batching where possible
- Response caching based on input similarity
- Streaming responses for long explanations
- Local model deployment for better performance

## Security Considerations

### Data Protection

- Local-first architecture (no cloud data transmission)
- Input sanitization for all user inputs
- SQL injection prevention
- XSS protection in dynamic content

### AI Safety

- Prompt injection prevention
- Response validation and sanitization
- Rate limiting for AI requests
- Sandboxed execution environment

## Deployment Architecture

### Development Environment

- Vite dev server for frontend
- Node.js with tsx for backend development
- Local Ollama installation
- SQLite for local development database

### Production Considerations

- Static asset optimization
- API rate limiting
- Health monitoring
- Graceful shutdown handling
- Docker containerization (future)

## Dynamic Financial Document Generation Architecture

### Natural Language Processing Engine

The system incorporates an advanced NLP engine that processes user requests for financial documents and generates appropriate structures dynamically.

```mermaid
graph TB
    A[User Natural Language Input] --> B[NLP Parser]
    B --> C[Intent Classification]
    C --> D[Context Extraction]
    D --> E[Document Type Identification]
    E --> F[WBS Generation Engine]
    F --> G[Formula Generation Engine]
    G --> H[Grid Creation Engine]
    H --> I[Editable Financial Grid]
```

### Components and Interfaces

#### 1. Natural Language Document Request Interface

**Purpose**: Captures and processes user requests for financial documents in natural language.

**Key Features**:
- Multi-line prompt input with suggestions
- Real-time intent preview
- Context-aware autocomplete
- Industry and business type detection

**Interface**:
```typescript
interface DocumentRequest {
  prompt: string
  context?: {
    industry?: string
    businessType?: string
    timeframe?: string
    complexity?: 'basic' | 'intermediate' | 'advanced'
  }
  preferences?: {
    currency?: string
    units?: string
    decimalPlaces?: number
  }
}

interface DocumentRequestProcessor {
  processRequest(request: DocumentRequest): Promise<DocumentStructure>
  validateRequest(prompt: string): ValidationResult
  suggestImprovements(prompt: string): string[]
  extractContext(prompt: string): RequestContext
}
```

#### 2. Dynamic WBS Generation Engine

**Purpose**: Creates hierarchical Work Breakdown Structures for financial documents based on AI analysis.

**Key Features**:
- Hierarchical category creation
- Industry-specific line item generation
- Standard financial structure templates
- Custom structure adaptation

**Interface**:
```typescript
interface WBSGenerator {
  generateStructure(
    documentType: string,
    industry: string,
    context: RequestContext
  ): Promise<WBSStructure>
  
  validateStructure(structure: WBSStructure): ValidationResult
  optimizeStructure(structure: WBSStructure): WBSStructure
  applyIndustryStandards(structure: WBSStructure, industry: string): WBSStructure
}

interface WBSStructure {
  documentType: string
  title: string
  description: string
  categories: WBSCategory[]
  metadata: {
    generatedAt: Date
    industry: string
    complexity: string
    estimatedCompletionTime: number
  }
}

interface WBSCategory {
  id: string
  name: string
  description: string
  level: number
  parentId?: string
  children: WBSCategory[]
  lineItems: WBSLineItem[]
  order: number
}

interface WBSLineItem {
  id: string
  name: string
  description: string
  dataType: 'currency' | 'percentage' | 'number' | 'date'
  isCalculated: boolean
  isRequired: boolean
  category: string
  order: number
  validationRules: ValidationRule[]
  formatting: FormattingRule[]
}
```

#### 3. AI-Powered Formula Generation Engine

**Purpose**: Automatically generates appropriate formulas and calculations based on financial relationships and industry standards.

**Key Features**:
- Standard financial formula library
- Dependency relationship mapping
- Industry-specific calculation rules
- Circular reference prevention
- Formula optimization and validation

**Interface**:
```typescript
interface FormulaGenerator {
  generateFormulas(
    structure: WBSStructure,
    context: RequestContext
  ): Promise<FormulaSet>
  
  validateFormulas(formulas: FormulaSet): ValidationResult
  optimizeCalculationOrder(formulas: FormulaSet): FormulaSet
  detectCircularReferences(formulas: FormulaSet): CircularReference[]
}

interface FormulaSet {
  formulas: GeneratedFormula[]
  dependencies: FormulaDependency[]
  calculationOrder: string[]
  validationRules: FormulaValidationRule[]
}

interface GeneratedFormula {
  lineItemId: string
  expression: string
  description: string
  dependencies: string[]
  formulaType: 'sum' | 'calculation' | 'ratio' | 'percentage' | 'lookup'
  confidence: number
  source: 'standard' | 'industry' | 'inferred'
  alternatives?: string[]
}

interface FormulaDependency {
  sourceId: string
  targetId: string
  type: 'direct' | 'indirect' | 'conditional'
  strength: number
}
```

#### 4. Runtime Grid Creation Engine

**Purpose**: Dynamically creates editable financial grids with proper time periods, formatting, and validation.

**Key Features**:
- Dynamic column generation
- Time period intelligence
- Cell type configuration
- Real-time validation
- Formula integration

**Interface**:
```typescript
interface GridGenerator {
  createGrid(
    structure: WBSStructure,
    formulas: FormulaSet,
    timeConfig: TimeConfiguration
  ): Promise<FinancialGrid>
  
  configureColumns(timeConfig: TimeConfiguration): GridColumn[]
  configureCells(lineItem: WBSLineItem, formula?: GeneratedFormula): CellConfiguration
  applyFormatting(grid: FinancialGrid): FinancialGrid
}

interface FinancialGrid {
  id: string
  title: string
  description: string
  columns: GridColumn[]
  rows: GridRow[]
  metadata: GridMetadata
  configuration: GridConfiguration
}

interface GridColumn {
  id: string
  name: string
  type: 'period' | 'calculation' | 'input'
  dataType: string
  format: string
  order: number
  isEditable: boolean
}

interface GridRow {
  id: string
  lineItemId: string
  name: string
  level: number
  category: string
  cells: GridCell[]
  isCalculated: boolean
  isTotal: boolean
  formula?: string
  description?: string
}

interface GridCell {
  columnId: string
  value: any
  formattedValue: string
  isEditable: boolean
  isCalculated: boolean
  validation: CellValidation
  formula?: string
}
```

#### 5. Document Type Classification System

**Purpose**: Identifies and classifies different types of financial documents from natural language requests.

**Key Features**:
- Intent classification
- Document type mapping
- Context extraction
- Confidence scoring

**Interface**:
```typescript
interface DocumentClassifier {
  classifyRequest(prompt: string): Promise<ClassificationResult>
  extractDocumentType(prompt: string): DocumentType
  identifyIndustry(prompt: string): Industry
  determineComplexity(prompt: string): ComplexityLevel
}

interface ClassificationResult {
  documentType: DocumentType
  industry: Industry
  complexity: ComplexityLevel
  confidence: number
  suggestedImprovements: string[]
  extractedContext: RequestContext
}

type DocumentType = 
  | 'profitability-analysis'
  | 'break-even-analysis' 
  | 'cash-flow-forecast'
  | 'budget-variance'
  | 'roi-analysis'
  | 'cost-benefit-analysis'
  | 'financial-dashboard'
  | 'sensitivity-analysis'
  | 'scenario-analysis'
  | 'custom'

type Industry = 
  | 'technology'
  | 'healthcare'
  | 'manufacturing'
  | 'retail'
  | 'financial-services'
  | 'real-estate'
  | 'energy'
  | 'agriculture'
  | 'hospitality'
  | 'general'

type ComplexityLevel = 'basic' | 'intermediate' | 'advanced'
```

### Enhanced Backend Architecture

#### API Endpoints for Dynamic Generation

```typescript
// Document generation endpoints
POST /api/documents/generate          // Generate document from natural language
POST /api/documents/validate          // Validate generated structure
POST /api/documents/customize         // Customize generated document
GET  /api/documents/templates         // Get available templates
POST /api/documents/save              // Save custom document

// WBS generation endpoints
POST /api/wbs/generate               // Generate WBS structure
POST /api/wbs/optimize               // Optimize WBS structure
POST /api/wbs/validate               // Validate WBS structure

// Formula generation endpoints
POST /api/formulas/generate          // Generate formulas for structure
POST /api/formulas/validate          // Validate formula set
POST /api/formulas/optimize          // Optimize calculation order

// Grid generation endpoints
POST /api/grids/create               // Create dynamic grid
POST /api/grids/configure            // Configure grid properties
POST /api/grids/update               // Update grid structure
```

#### Enhanced Ollama Service Integration

```typescript
class EnhancedOllamaService {
  // Document generation methods
  async generateDocumentStructure(
    prompt: string,
    context: RequestContext
  ): Promise<WBSStructure>
  
  async generateFormulas(
    structure: WBSStructure,
    industry: string
  ): Promise<FormulaSet>
  
  async classifyDocumentRequest(
    prompt: string
  ): Promise<ClassificationResult>
  
  async optimizeStructure(
    structure: WBSStructure
  ): Promise<WBSStructure>
  
  async validateGeneration(
    structure: WBSStructure,
    formulas: FormulaSet
  ): Promise<ValidationResult>
  
  // Context-aware generation
  async generateWithContext(
    prompt: string,
    previousDocuments: DocumentHistory[],
    userPreferences: UserPreferences
  ): Promise<GenerationResult>
}
```

### Data Models for Dynamic Generation

#### Document Generation Models

```typescript
interface GenerationRequest {
  id: string
  userId: string
  prompt: string
  context: RequestContext
  preferences: UserPreferences
  timestamp: Date
  status: 'pending' | 'processing' | 'completed' | 'failed'
}

interface GenerationResult {
  requestId: string
  structure: WBSStructure
  formulas: FormulaSet
  grid: FinancialGrid
  confidence: number
  processingTime: number
  suggestions: string[]
  alternatives: AlternativeStructure[]
}

interface RequestContext {
  industry?: string
  businessType?: string
  timeframe?: string
  analysisType?: string
  stakeholders?: string[]
  objectives?: string[]
  constraints?: string[]
}

interface UserPreferences {
  currency: string
  units: string
  decimalPlaces: number
  dateFormat: string
  defaultTimeframe: string
  preferredComplexity: ComplexityLevel
  industryExperience: string[]
}
```

### AI Integration Architecture

#### Prompt Engineering System

```typescript
interface PromptTemplate {
  id: string
  name: string
  documentType: DocumentType
  template: string
  variables: PromptVariable[]
  examples: PromptExample[]
}

interface PromptVariable {
  name: string
  type: 'string' | 'number' | 'array' | 'object'
  required: boolean
  description: string
  defaultValue?: any
}

interface PromptBuilder {
  buildStructurePrompt(
    request: DocumentRequest,
    context: RequestContext
  ): string
  
  buildFormulaPrompt(
    structure: WBSStructure,
    industry: string
  ): string
  
  buildValidationPrompt(
    structure: WBSStructure,
    formulas: FormulaSet
  ): string
}
```

### Performance and Scalability

#### Caching Strategy

```typescript
interface GenerationCache {
  cacheStructure(key: string, structure: WBSStructure): Promise<void>
  getCachedStructure(key: string): Promise<WBSStructure | null>
  cacheFormulas(key: string, formulas: FormulaSet): Promise<void>
  getCachedFormulas(key: string): Promise<FormulaSet | null>
  invalidateCache(pattern: string): Promise<void>
}

// Cache keys based on request similarity
function generateCacheKey(request: DocumentRequest): string {
  return `doc_${hash(request.prompt)}_${request.context?.industry}_${request.context?.businessType}`
}
```

#### Background Processing

```typescript
interface GenerationQueue {
  addRequest(request: GenerationRequest): Promise<string>
  processRequest(requestId: string): Promise<GenerationResult>
  getStatus(requestId: string): Promise<GenerationStatus>
  cancelRequest(requestId: string): Promise<void>
}

interface GenerationWorker {
  processStructureGeneration(request: GenerationRequest): Promise<WBSStructure>
  processFormulaGeneration(structure: WBSStructure, context: RequestContext): Promise<FormulaSet>
  processGridGeneration(structure: WBSStructure, formulas: FormulaSet): Promise<FinancialGrid>
}
```

## Future Enhancements

### Planned Features

- Model persistence and sharing
- Advanced formula builder
- Custom function creation
- Data import/export capabilities
- Advanced visualization components
- Multi-user collaboration features
- **AI-powered document generation**
- **Natural language financial modeling**
- **Dynamic structure creation**
- **Industry-specific templates**

### Scalability Considerations

- Database migration to PostgreSQL for multi-user
- Redis caching layer
- Load balancing for AI requests
- CDN integration for static assets
- **Document generation queue processing**
- **AI model optimization and caching**
- **Real-time collaboration on generated documents**
