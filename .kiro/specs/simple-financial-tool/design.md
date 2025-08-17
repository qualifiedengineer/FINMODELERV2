# Simple Financial Modeling Tool - Design Document

## Overview

This design implements a **simple, reliable financial modeling tool** that generates working grids without AI complexity. The system uses predefined templates with realistic data and formulas, ensuring fast performance and reliable operation. The architecture prioritizes simplicity, maintainability, and user experience over complex AI features.

## Architecture

### Core Principles
- **No AI Dependencies**: All grid generation uses predefined templates
- **Fast Performance**: Sub-100ms response times for all operations
- **Simple Stack**: React frontend + Node.js backend + local storage
- **Reliable Operation**: No external service dependencies
- **Clean Code**: Minimal, maintainable codebase

### System Components
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Frontend │    │  Node.js Backend │    │  Local Storage  │
│                 │    │                 │    │                 │
│ • Grid Display  │◄──►│ • Template Gen  │◄──►│ • User Models   │
│ • Formula Calc  │    │ • Export Service│    │ • Templates     │
│ • Export UI     │    │ • File Handlers │    │ • Settings      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Components and Interfaces

### 1. Grid Template Engine

**Purpose**: Generate financial grids from predefined templates

```typescript
interface GridTemplate {
  id: string
  name: string
  description: string
  industry: string
  rows: TemplateRow[]
}

interface TemplateRow {
  id: string
  label: string
  depth: number
  isCategory: boolean
  readOnly: boolean
  formula: string | null
  defaultValues: number[]
  valueType: 'currency' | 'percentage' | 'units' | 'number'
}

class GridTemplateEngine {
  generateGrid(templateId: string, periods: string[], industry: string): FinancialGrid
  getAvailableTemplates(): GridTemplate[]
  customizeTemplate(templateId: string, customizations: any): GridTemplate
}
```

### 2. Formula Calculation Engine

**Purpose**: Handle real-time formula calculations

```typescript
interface FormulaEngine {
  calculateCell(rowId: string, formula: string, gridData: GridData): number
  updateDependentCells(changedRowId: string, newValue: number, gridData: GridData): GridData
  validateFormula(formula: string): ValidationResult
  getDependencies(formula: string): string[]
}

class SimpleFormulaEngine implements FormulaEngine {
  // Supports basic operations: +, -, *, /, parentheses
  // Cell references by row ID
  // Built-in functions: SUM, AVERAGE, MIN, MAX
}
```

### 3. Export Service

**Purpose**: Generate exports in multiple formats

```typescript
interface ExportService {
  exportToExcel(grid: FinancialGrid, options: ExportOptions): Buffer
  exportToCSV(grid: FinancialGrid, options: ExportOptions): string
  exportToPDF(grid: FinancialGrid, options: ExportOptions): Buffer
}

interface ExportOptions {
  includeFormulas: boolean
  includeFormatting: boolean
  companyName?: string
  reportTitle?: string
  dateRange?: string
}
```

### 4. React Grid Component

**Purpose**: Display and interact with financial grids

```typescript
interface GridProps {
  grid: FinancialGrid
  onCellChange: (rowId: string, columnIndex: number, value: number) => void
  onExport: (format: 'excel' | 'csv' | 'pdf') => void
  readOnly?: boolean
}

const FinancialGrid: React.FC<GridProps> = ({ grid, onCellChange, onExport }) => {
  // Renders table with editable cells
  // Shows formulas on hover
  // Highlights calculated vs input cells
  // Handles keyboard navigation
}
```

## Data Models

### Core Data Structures

```typescript
interface FinancialGrid {
  id: string
  name: string
  templateId: string
  industry: string
  periods: string[]
  rows: GridRow[]
  metadata: GridMetadata
}

interface GridRow {
  id: string
  label: string
  depth: number
  isCategory: boolean
  readOnly: boolean
  formula: string | null
  values: (number | null)[]
  valueType: 'currency' | 'percentage' | 'units' | 'number'
  formatting?: CellFormatting
}

interface GridMetadata {
  createdAt: Date
  updatedAt: Date
  templateVersion: string
  customizations: any[]
}
```

### Template Definitions

**Break-Even Analysis Template**
```typescript
const breakEvenTemplate: GridTemplate = {
  id: 'break-even-analysis',
  name: 'Break-Even Analysis',
  industry: 'general',
  rows: [
    // Fixed Costs Section
    { id: 'fixed_costs_header', label: 'Fixed Costs', depth: 0, isCategory: true, ... },
    { id: 'rent', label: 'Rent & Facilities', depth: 1, defaultValues: [8000, 8000, 8000, 8000], ... },
    { id: 'salaries', label: 'Fixed Salaries', depth: 1, defaultValues: [5000, 5000, 5000, 5000], ... },
    { id: 'total_fixed', label: 'Total Fixed Costs', depth: 1, formula: 'rent + salaries', readOnly: true, ... },
    
    // Variable Costs Section
    { id: 'variable_header', label: 'Variable Costs (Per Unit)', depth: 0, isCategory: true, ... },
    { id: 'materials_per_unit', label: 'Materials per Unit', depth: 1, defaultValues: [5, 5, 5, 5], ... },
    { id: 'labor_per_unit', label: 'Labor per Unit', depth: 1, defaultValues: [3, 3, 3, 3], ... },
    { id: 'total_variable', label: 'Total Variable per Unit', depth: 1, formula: 'materials_per_unit + labor_per_unit', ... },
    
    // Pricing & Break-Even
    { id: 'price_per_unit', label: 'Price per Unit', depth: 0, defaultValues: [25, 25, 25, 25], ... },
    { id: 'contribution_margin', label: 'Contribution Margin', depth: 0, formula: 'price_per_unit - total_variable', ... },
    { id: 'breakeven_units', label: 'Break-Even Units', depth: 0, formula: 'total_fixed / contribution_margin', ... },
    { id: 'breakeven_revenue', label: 'Break-Even Revenue', depth: 0, formula: 'breakeven_units * price_per_unit', ... }
  ]
}
```

## Error Handling

### Graceful Degradation Strategy

1. **Template Loading Failures**
   - Fall back to basic template
   - Show user-friendly error message
   - Allow manual data entry

2. **Formula Calculation Errors**
   - Display error in cell with red border
   - Show error message on hover
   - Continue calculating other cells

3. **Export Failures**
   - Retry with simplified format
   - Offer alternative export options
   - Provide error details to user

4. **Data Validation Errors**
   - Highlight invalid cells
   - Show validation messages
   - Prevent saving until resolved

### Error Recovery Mechanisms

```typescript
class ErrorHandler {
  handleTemplateError(templateId: string, error: Error): GridTemplate {
    // Log error and return basic template
  }
  
  handleFormulaError(formula: string, error: Error): number | null {
    // Return null and show error indicator
  }
  
  handleExportError(format: string, error: Error): void {
    // Show user-friendly message and suggest alternatives
  }
}
```

## Testing Strategy

### Unit Testing
- **Template Engine**: Test all template generation scenarios
- **Formula Engine**: Test all formula types and edge cases
- **Export Service**: Test all export formats with sample data
- **React Components**: Test user interactions and state management

### Integration Testing
- **End-to-End Workflows**: Complete user journeys from selection to export
- **Cross-Browser Testing**: Ensure compatibility across modern browsers
- **Performance Testing**: Verify sub-100ms response times
- **Data Integrity**: Ensure calculations remain accurate across operations

### Test Data Sets
```typescript
const testScenarios = [
  {
    name: 'Basic Break-Even Analysis',
    template: 'break-even-analysis',
    periods: ['Q1', 'Q2', 'Q3', 'Q4'],
    expectedBreakEven: 765,
    expectedRevenue: 19125
  },
  {
    name: 'Monthly Profitability Analysis',
    template: 'profitability-analysis',
    periods: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    expectedMargin: 0.25,
    expectedProfit: 25000
  }
]
```

### Performance Benchmarks
- Grid generation: < 50ms
- Formula calculation: < 10ms per cell
- Excel export: < 2 seconds
- PDF export: < 3 seconds
- CSV export: < 500ms

## Implementation Phases

### Phase 1: Core Grid System (Week 1)
- Template engine with 4 basic templates
- Simple formula calculation
- React grid component
- Basic data persistence

### Phase 2: Enhanced Features (Week 2)
- Industry-specific templates
- Advanced formula functions
- Export functionality (Excel, CSV)
- Input validation and error handling

### Phase 3: Polish & Performance (Week 3)
- PDF export with charts
- Performance optimizations
- Comprehensive testing
- User experience improvements

### Phase 4: Production Ready (Week 4)
- Security hardening
- Documentation
- Deployment setup
- User feedback integration

## Technology Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development
- **Tailwind CSS** for styling
- **React Hook Form** for form handling
- **Recharts** for simple visualizations

### Backend
- **Node.js** with Express
- **TypeScript** for type safety
- **SQLite** for local data storage
- **ExcelJS** for Excel export
- **PDFKit** for PDF generation

### Development Tools
- **Vitest** for testing
- **ESLint** for code quality
- **Prettier** for formatting
- **Husky** for git hooks

## Security Considerations

### Data Protection
- All data stored locally (no cloud dependencies)
- Input sanitization for all user data
- Formula validation to prevent code injection
- File upload restrictions for import features

### Access Control
- Session-based authentication (if multi-user)
- Role-based permissions for templates
- Audit logging for data changes
- Secure export file handling

## Deployment Strategy

### Local Development
```bash
npm install
npm run dev
# Frontend: http://localhost:5173
# Backend: http://localhost:3001
```

### Production Build
```bash
npm run build
npm run preview
# Single-page application with API backend
```

### Distribution Options
1. **Desktop App**: Electron wrapper for offline use
2. **Web App**: Standard web deployment
3. **Docker**: Containerized deployment
4. **Standalone**: Single executable with embedded database

This design provides a **simple, reliable foundation** for a financial modeling tool that actually works, without the complexity and unreliability of AI-dependent systems.