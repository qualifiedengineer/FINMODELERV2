# Project Structure & Organization

## Root Level
```
├── src/                    # React frontend application
├── backend/               # Node.js Express API server
├── data/                  # SQLite database storage
├── .kiro/                 # Kiro IDE configuration and specs
├── node_modules/          # Dependencies
└── public/                # Static assets
```

## Frontend Structure (`src/`)
```
src/
├── components/            # React UI components
│   ├── ui/               # shadcn/ui base components
│   └── *.tsx             # Feature components
├── store/                # Redux Toolkit store and slices
├── hooks/                # Custom React hooks
├── lib/                  # Utility libraries and helpers
├── utils/                # Pure utility functions
├── types/                # TypeScript type definitions
├── data/                 # Static data and constants
├── styles/               # Additional CSS files
├── scripts/              # Build and utility scripts
├── test/                 # Test utilities and setup
│   ├── integration/      # Integration tests
│   ├── e2e/             # End-to-end tests
│   ├── performance/      # Performance tests
│   └── memory/          # Memory usage tests
├── App.tsx              # Root React component
├── main.tsx             # React entry point
└── globals.css          # Global Tailwind styles
```

## Backend Structure (`backend/`)
```
backend/
├── services/            # Business logic services
│   ├── DatabaseService.ts
│   ├── OllamaService.ts
│   ├── TimeScaleService.ts
│   ├── ForecastService.ts
│   └── ConversationContextService.ts
├── routes/              # Express route handlers
│   ├── modelRoutes.ts
│   ├── analysisRoutes.ts
│   ├── ollamaRoutes.ts
│   ├── forecastRoutes.ts
│   ├── contextRoutes.ts
│   └── healthRoutes.ts
├── models/              # Data models and schemas
├── __tests__/           # Backend test files
└── server.ts            # Express server entry point
```

## Key Conventions

### File Naming
- **Components**: PascalCase (e.g., `FinancialModelingTool.tsx`)
- **Services**: PascalCase with Service suffix (e.g., `DatabaseService.ts`)
- **Routes**: camelCase with Routes suffix (e.g., `modelRoutes.ts`)
- **Utilities**: camelCase (e.g., `formatCurrency.ts`)
- **Types**: PascalCase (e.g., `FinancialModel.ts`)

### Import Patterns
- Use `@/` alias for src imports: `import { Button } from '@/components/ui/button'`
- Relative imports for same-level files: `import './styles.css'`
- Backend uses relative imports: `import { DatabaseService } from './services/DatabaseService'`

### Component Organization
- One component per file
- Co-locate related components in feature folders
- Separate UI components from business logic components
- Use index files for clean exports when appropriate

### API Structure
- All API routes prefixed with `/api`
- RESTful conventions: GET, POST, PUT, DELETE
- Consistent error handling and response formats
- Service layer separation from route handlers

### Testing Organization
- Unit tests alongside source files in `__tests__` folders
- Integration tests in `src/test/integration/`
- Backend tests in `backend/__tests__/`
- Test utilities in `src/test/setup.ts`