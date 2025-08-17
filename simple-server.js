// Simple server that just serves working grids - NO AI COMPLEXITY
import express from 'express';

const app = express();
const PORT = 3001;

// Middleware
app.use(express.json());
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

// Simple grid generator - NO AI
function generateSimpleGrid(statementType, periods) {
  console.log(`🔧 Generating simple ${statementType} grid`);
  
  const nulls = new Array(periods.length).fill(null);
  
  if (statementType === 'break-even-analysis') {
    return {
      columns: periods,
      rows: [
        {
          id: 'fixed_costs_header',
          label: 'Fixed Costs',
          depth: 0,
          isCategory: true,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: nulls
        },
        {
          id: 'rent',
          label: 'Rent & Facilities',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [8000, 8000, 8000, 8000, 8000].slice(0, periods.length)
        },
        {
          id: 'salaries',
          label: 'Fixed Salaries',
          depth: 1,
          isCategory: false,
          readOnly: false,
          includeInAggregation: true,
          formula: null,
          values: [5000, 5000, 5000, 5000, 5000].slice(0, periods.length)
        },
        {
          id: 'total_fixed_costs',
          label: 'Total Fixed Costs',
          depth: 1,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'rent + salaries',
          values: [13000, 13000, 13000, 13000, 13000].slice(0, periods.length)
        },
        {
          id: 'price_per_unit',
          label: 'Price per Unit',
          depth: 0,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [25, 25, 25, 25, 25].slice(0, periods.length)
        },
        {
          id: 'variable_cost_per_unit',
          label: 'Variable Cost per Unit',
          depth: 0,
          isCategory: false,
          readOnly: false,
          includeInAggregation: false,
          formula: null,
          values: [8, 8, 8, 8, 8].slice(0, periods.length)
        },
        {
          id: 'contribution_margin',
          label: 'Contribution Margin per Unit',
          depth: 0,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'price_per_unit - variable_cost_per_unit',
          values: [17, 17, 17, 17, 17].slice(0, periods.length)
        },
        {
          id: 'breakeven_units',
          label: 'Break-Even Units',
          depth: 0,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'total_fixed_costs / contribution_margin',
          values: [765, 765, 765, 765, 765].slice(0, periods.length)
        },
        {
          id: 'breakeven_revenue',
          label: 'Break-Even Revenue',
          depth: 0,
          isCategory: false,
          readOnly: true,
          includeInAggregation: false,
          formula: 'breakeven_units * price_per_unit',
          values: [19125, 19125, 19125, 19125, 19125].slice(0, periods.length)
        }
      ]
    };
  }
  
  // Default fallback
  return {
    columns: periods,
    rows: [
      {
        id: 'sample_input',
        label: 'Sample Input',
        depth: 0,
        isCategory: false,
        readOnly: false,
        includeInAggregation: false,
        formula: null,
        values: [1000, 1200, 1400, 1600, 1800].slice(0, periods.length)
      },
      {
        id: 'sample_calculation',
        label: 'Sample Calculation (Input × 2)',
        depth: 0,
        isCategory: false,
        readOnly: true,
        includeInAggregation: false,
        formula: 'sample_input * 2',
        values: [2000, 2400, 2800, 3200, 3600].slice(0, periods.length)
      }
    ]
  };
}

// Simple grid endpoint
app.post('/api/streamlined-grid/generate', (req, res) => {
  try {
    const { statementType, periods, industry } = req.body;
    
    console.log('🚀 Simple grid request:', { statementType, periods: periods?.length, industry });
    
    if (!statementType || !periods || !Array.isArray(periods)) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }
    
    const startTime = Date.now();
    const grid = generateSimpleGrid(statementType, periods);
    const processingTime = Date.now() - startTime;
    
    console.log('✅ Simple grid generated:', {
      rows: grid.rows.length,
      columns: grid.columns.length,
      processingTime
    });
    
    res.json({
      success: true,
      result: {
        grid,
        processingTime,
        confidence: 1.0,
        warnings: [],
        fallbackUsed: false,
        metadata: {
          statementType,
          industry: industry || 'general',
          periodCount: periods.length,
          rowCount: grid.rows.length,
          columnCount: grid.columns.length,
          generatedAt: new Date().toISOString()
        }
      },
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Simple grid error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate grid',
      message: error.message
    });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Simple Financial Grid Server running on port ${PORT}`);
  console.log('✅ NO AI COMPLEXITY - Just working grids!');
});

// Keep the process alive
process.on('SIGINT', () => {
  console.log('Server shutting down...');
  process.exit(0);
});

// Error handling
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});