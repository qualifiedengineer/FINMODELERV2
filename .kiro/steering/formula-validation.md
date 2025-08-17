# Formula Validation Rules

This document defines the comprehensive formula validation rules for all four financial statement templates supported by the Financial Modeling Tool.

## Template Overview

The system supports four primary financial statement templates with complete formula validation:

1. **Income Statement** (11 sections): Revenue through EPS calculations
2. **Cash Flow Statement** (4 sections): Operating, investing, financing activities  
3. **Balance Sheet** (4 sections): Assets, liabilities, equity, and balance validation
4. **SaaS Business Model** (21 sections): Customer metrics, MRR/ARR, and complete financial statements

## Core Validation Principles

### 1. Mathematical Accuracy
- All formulas follow standard accounting principles (GAAP/IFRS)
- Calculations update automatically when dependencies change
- Real-time validation prevents inconsistent data entry

### 2. Cross-Statement Integrity
- **Cash Flow → Balance Sheet**: Ending Cash Balance must match Cash & Equivalents
- **Income Statement → Cash Flow**: Net Income flows to Operating Activities
- **Income Statement → Balance Sheet**: Net Income updates Retained Earnings
- **SaaS Model Integration**: All three statements maintain consistency with customer metrics

### 3. Balance Sheet Equation
- **Fundamental Rule**: Total Assets = Total Liabilities + Total Equity
- **Real-time Validation**: System flags imbalances immediately
- **Auto-correction**: Suggests corrections when equation doesn't balance

### 4. SaaS Unit Economics
- **Customer Math**: Starting + New - Churned = Ending Customers
- **MRR Calculation**: Ending Customers × Average Subscription Price
- **ARR Calculation**: MRR × 12
- **Key Ratios**: LTV/CAC > 3:1, Monthly Churn < 5%, NRR > 100%

## Formula Implementation Rules

### Income Statement Formulas

```
1.3 Total Revenue = 1.1 Product Revenue + 1.2 Service Revenue
2.4 Total COGS = 2.1 Direct Materials + 2.2 Direct Labor + 2.3 Overhead
3.1 Gross Profit = 1.3 Total Revenue - 2.4 Total COGS
4.4 Total Operating Expenses = 4.1 SG&A + 4.2 R&D + 4.3 Depreciation
5.1 Operating Income = 3.1 Gross Profit - 4.4 Total Operating Expenses
6.4 Net Non-Operating = 6.1 Interest Income - 6.2 Interest Expense + 6.3 Other Gains/Losses
7.1 Pretax Income = 5.1 Operating Income + 6.4 Net Non-Operating
9.1 Net Income = 7.1 Pretax Income - 8.1 Tax Provision
10.2 Net Income to Common = 9.1 Net Income - 10.1 Preferred Dividends
11.1 Basic EPS = 10.2 Net Income to Common / Weighted Avg Shares
11.2 Diluted EPS = 10.2 Net Income to Common / Diluted Shares
```

### Cash Flow Statement Formulas

```
1.6 Net Cash from Operating = 1.1 Net Income + 1.2 D&A + 1.3 Stock Compensation + 1.4 Working Capital Changes + 1.5 Other Operating
2.5 Net Cash from Investing = 2.1 CapEx + 2.2 Acquisitions + 2.3 Asset Sales + 2.4 Securities
3.5 Net Cash from Financing = 3.1 Debt Issuance + 3.2 Debt Repayment + 3.3 Share Transactions + 3.4 Dividends
4.1 Net Change in Cash = 1.6 Operating + 2.5 Investing + 3.5 Financing
4.3 Ending Cash Balance = 4.2 Beginning Cash + 4.1 Net Change in Cash
```

### Balance Sheet Formulas

```
1.1.5 Total Current Assets = 1.1.1 Cash + 1.1.2 AR + 1.1.3 Inventory + 1.1.4 Prepaid
1.2.4 Total Non-Current Assets = 1.2.1 PP&E + 1.2.2 Intangibles + 1.2.3 Investments
1.3 Total Assets = 1.1.5 Current Assets + 1.2.4 Non-Current Assets
2.1.4 Total Current Liabilities = 2.1.1 AP + 2.1.2 Short-term Debt + 2.1.3 Accrued
2.2.3 Total Non-Current Liabilities = 2.2.1 Long-term Debt + 2.2.2 Deferred Tax
2.3 Total Liabilities = 2.1.4 Current Liabilities + 2.2.3 Non-Current Liabilities
3.5 Total Equity = 3.1 Common Stock + 3.2 Retained Earnings + 3.3 APIC - 3.4 Treasury Stock
VALIDATION: 1.3 Total Assets = 2.3 Total Liabilities + 3.5 Total Equity
```

### SaaS Business Model Formulas

```
1.4 Ending Customers = 1.1 Starting + 1.2 New - 1.3 Churned
3.1 MRR = 1.4 Ending Customers × 2.1 Avg Subscription Price
3.2 ARR = 3.1 MRR × 12
3.3 Total Revenue = 3.1 MRR + 2.2 Expansion Revenue
5.3 Total COGS = 5.1 Hosting + 5.2 Support
6.1 Gross Profit = 3.3 Total Revenue - 5.3 Total COGS
7.4 Total OpEx = 7.1 Sales & Marketing + 7.2 R&D + 7.3 G&A
8.1 EBITDA = 6.1 Gross Profit - 7.4 Total OpEx
12.1 Net Income = 8.1 EBITDA - 9 Depreciation - 10 Interest - 11 Taxes
[Plus complete cash flow and balance sheet formulas]
```

## Validation Error Handling

### Division by Zero Protection
```javascript
// EPS Calculation with protection
if (weightedAvgShares > 0) {
  basicEPS = netIncomeToCommon / weightedAvgShares;
} else {
  basicEPS = 0;
  showWarning("Cannot calculate EPS: No shares outstanding");
}
```

### Circular Reference Detection
```javascript
// Prevent circular dependencies in formula chains
function validateFormulaDependencies(formula, lineItemId) {
  const dependencies = extractDependencies(formula);
  if (dependencies.includes(lineItemId)) {
    throw new Error("Circular reference detected");
  }
}
```

### Balance Sheet Validation
```javascript
// Real-time balance sheet validation
function validateBalanceSheet(assets, liabilities, equity) {
  const difference = assets - (liabilities + equity);
  if (Math.abs(difference) > 0.01) {
    showWarning(`Balance sheet out of balance by $${difference.toLocaleString()}`);
    return false;
  }
  return true;
}
```

## Testing Requirements

### Unit Tests Required
- Each formula must have unit tests with known inputs/outputs
- Edge cases: zero values, negative numbers, large numbers
- Division by zero scenarios
- Circular reference prevention

### Integration Tests Required
- Cross-statement validation (Cash Flow → Balance Sheet)
- Time hierarchy consistency (Monthly ↔ Quarterly ↔ Annual)
- SaaS unit economics validation
- Real-time calculation updates

### Performance Tests Required
- Large dataset handling (1000+ line items)
- Real-time calculation speed (<100ms)
- Memory usage optimization
- Concurrent user scenarios

## Implementation Guidelines

### Formula Engine Architecture
```typescript
interface FormulaEngine {
  calculateField(lineItemId: string, formula: string, dependencies: Record<string, number>): number;
  validateFormula(formula: string): ValidationResult;
  updateDependentFields(changedFieldId: string, newValue: number): void;
  detectCircularReferences(formula: string, lineItemId: string): boolean;
}
```

### Real-time Validation
- Validate on every cell change
- Show warnings for inconsistencies
- Highlight calculated fields in read-only mode
- Provide formula explanations on hover

### Error Recovery
- Graceful handling of invalid formulas
- Fallback to previous valid values
- User-friendly error messages
- Automatic correction suggestions

This validation framework ensures mathematical accuracy, cross-statement integrity, and reliable real-time calculations across all financial statement templates.