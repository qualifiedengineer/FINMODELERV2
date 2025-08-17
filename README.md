# Financial Modeling Tool

A transparent, AI-powered financial modeling tool built with React, Node.js, and Ollama reasoning models. Features complete formula visibility, large dataset handling, and intelligent analysis.

## Features

- **Time Period Analysis**: YoY, MoM, QoQ, WoW comparisons
- **Multiple Financial Models**: Income Statement, Balance Sheet, Cash Flow, Break-even, Forecasting, and more
- **AI-Powered Explanations**: Complete formula transparency with step-by-step breakdowns
- **Large Dataset Support**: Optimized for handling extensive financial data
- **Forecast vs Actual**: Variance analysis and performance tracking
- **Custom Functions**: Build and save your own financial formulas

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **UI**: shadcn/ui + Tailwind CSS
- **State Management**: Redux Toolkit
- **Data Grid**: TanStack Table with virtualization
- **Backend**: Node.js + Express + TypeScript
- **Database**: SQLite for local data persistence
- **AI**: Ollama with reasoning models (QwQ, DeepSeek-R1)

## Prerequisites

1. **Node.js** (v18 or higher)
2. **Ollama** installed and running
   - Install from: https://ollama.ai
   - Pull the mistral model: `ollama pull mistral:7b`

## Quick Start

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start Ollama** (in separate terminal):
   ```bash
   ollama serve
   ```

3. **Start the development servers**:
   ```bash
   npm run dev
   ```

   This starts both frontend (http://localhost:5173) and backend (http://localhost:3001)

## Project Structure

```
├── src/                    # React frontend
│   ├── components/         # UI components
│   ├── store/             # Redux store and slices
│   ├── lib/               # Utilities
│   └── hooks/             # Custom hooks
├── backend/               # Node.js API
│   ├── services/          # Business logic
│   ├── routes/            # API endpoints
│   └── server.ts          # Express server
├── data/                  # SQLite database location
└── public/                # Static assets
```

## Development

- **Frontend only**: `npm run dev:frontend`
- **Backend only**: `npm run dev:backend`
- **Build**: `npm run build`
- **Test**: `npm run test`

## Large Dataset Optimization

The tool is optimized for large financial datasets through:

- **Virtual scrolling** in data grids
- **Debounced calculations** for real-time updates
- **Calculation result caching**
- **Background processing** for complex analysis
- **Streaming responses** from AI models

## AI Integration

The tool leverages Ollama reasoning models for:

- Formula explanations with examples
- Financial analysis insights
- Line item suggestions
- Anomaly detection
- Industry benchmarking

## Database Schema

- **models**: Financial model configurations
- **line_items**: Model line item definitions
- **data_entries**: Actual financial data points
- **custom_functions**: User-defined formulas

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details