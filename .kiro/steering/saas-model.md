# SaaS Business Model Template

This document defines the standard SaaS financial model structure and formulas that should be used when creating SaaS-focused financial models in the application.

## 1. Customer Metrics

### 1.1 Starting Customers
- Beginning customer count for the period

### 1.2 New Customers
- Net new customer acquisitions during the period

### 1.3 Churned Customers
- Customers lost during the period

### 1.4 Ending Customers
**Formula**: `Starting Customers + New Customers - Churned Customers`

## 2. Pricing Structure

### 2.1 Average Subscription Price
- Average monthly subscription revenue per customer

### 2.2 Expansion Revenue
- Additional revenue from upsells and cross-sells

## 3. Revenue Calculations

### 3.1 Monthly Recurring Revenue (MRR)
**Formula**: `Ending Customers × Average Subscription Price`

### 3.2 Annual Recurring Revenue (ARR)
**Formula**: `MRR × 12`

### 3.3 Total Revenue
**Formula**: `MRR + Expansion Revenue`

## 4. Revenue (Reference)
- Total Revenue from section 3.3

## 5. Cost of Goods Sold (COGS)

### 5.1 Hosting & Infrastructure
- Cloud hosting, CDN, and infrastructure costs

### 5.2 Support & Success
- Customer support and success team costs

### 5.3 Total COGS
**Formula**: `Hosting & Infrastructure + Support & Success`

## 6. Gross Profit

### 6.1 Gross Profit
**Formula**: `Total Revenue - Total COGS`

## 7. Operating Expenses

### 7.1 Sales & Marketing
- Customer acquisition and marketing costs

### 7.2 Research & Development (R&D)
- Product development and engineering costs

### 7.3 General & Administrative (G&A)
- Administrative, legal, and overhead costs

### 7.4 Total Operating Expenses
**Formula**: `Sales & Marketing + R&D + G&A`

## 8. EBITDA

### 8.1 EBITDA
**Formula**: `Gross Profit - Total Operating Expenses`

## 9. Depreciation & Amortization
- Non-cash expenses for asset depreciation and intangible amortization

## 10. Interest Expense
- Interest payments on debt and financing

## 11. Taxes
- Corporate income taxes

## 12. Net Income

### 12.1 Net Income
**Formula**: `EBITDA - Depreciation & Amortization - Interest Expense - Taxes`

## 13. Operating Cash Flow

### 13.1 Operating Cash Flow
**Formula**: `Net Income + Depreciation & Amortization + Working Capital Changes`

## 14. Investing Cash Flow

### 14.1 Capital Expenditures (CapEx)
- Physical asset investments

### 14.2 Software Development Costs
- Capitalized software development expenses

### 14.3 Total Investing Cash Flow
**Formula**: `-(CapEx + Software Development Costs)`

## 15. Financing Cash Flow

### 15.1 Equity Raised
- Capital raised from equity financing

### 15.2 Debt Issued/Repaid
- Net debt transactions (positive for new debt, negative for repayments)

### 15.3 Total Financing Cash Flow
**Formula**: `Equity Raised - Debt Issued/Repaid`

## 16. Net Cash Flow

### 16.1 Net Cash Flow
**Formula**: `Operating Cash Flow + Total Investing Cash Flow + Total Financing Cash Flow`

## 17. Cash Balance

### 17.1 Beginning Cash
- Cash balance at start of period

### 17.2 Ending Cash
**Formula**: `Beginning Cash + Net Cash Flow`

## 18. Assets

### 18.1 Cash
- From Ending Cash (17.2)

### 18.2 Accounts Receivable
- Outstanding customer invoices

### 18.3 Prepaid Expenses
- Prepaid costs and deposits

### 18.4 Property, Plant & Equipment (PP&E)
- Fixed assets net of depreciation

### 18.5 Total Assets
**Formula**: `Cash + Accounts Receivable + Prepaid Expenses + PP&E`

## 19. Liabilities

### 19.1 Accounts Payable
- Outstanding vendor invoices

### 19.2 Deferred Revenue
- Prepaid customer subscriptions not yet recognized

### 19.3 Debt
- Outstanding loans and credit facilities

### 19.4 Total Liabilities
**Formula**: `Accounts Payable + Deferred Revenue + Debt`

## 20. Equity

### 20.1 Common Stock
- Issued share capital

### 20.2 Retained Earnings
- Cumulative Net Income over time

### 20.3 Total Equity
**Formula**: `Common Stock + Retained Earnings`

## 21. Balance Sheet Validation

### 21.1 Balance Check
**Formula**: `Total Assets = Total Liabilities + Total Equity`

## Key SaaS Metrics to Calculate

When building SaaS models, also consider these important metrics:

- **Customer Acquisition Cost (CAC)**: Sales & Marketing / New Customers
- **Customer Lifetime Value (LTV)**: Average Subscription Price / Churn Rate
- **LTV/CAC Ratio**: Should be > 3:1 for healthy SaaS businesses
- **Gross Revenue Retention**: (Starting MRR - Churned MRR) / Starting MRR
- **Net Revenue Retention**: (Starting MRR + Expansion - Churn) / Starting MRR
- **Monthly Churn Rate**: Churned Customers / Starting Customers
- **Months to Payback CAC**: CAC / (Monthly Subscription × Gross Margin %)

## Implementation Notes

- Use monthly time periods for granular SaaS tracking
- Ensure customer counts are whole numbers
- MRR should be calculated at month-end
- Deferred revenue represents future service obligations
- Cash flow timing may differ from revenue recognition