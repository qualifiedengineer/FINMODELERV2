# Tech Stack & Build System

## Frontend Stack
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite with hot module replacement
- **UI Library**: shadcn/ui components + Radix UI primitives
- **Styling**: Tailwind CSS with custom design system
- **State Management**: Redux Toolkit for global state
- **Data Grid**: TanStack Table with react-data-grid for virtualization
- **Charts**: Recharts for financial visualizations
- **Icons**: Lucide React

## Backend Stack
- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js with CORS middleware
- **Database**: SQLite3 for local persistence
- **AI Integration**: Ollama for local LLM reasoning models
- **File Processing**: XLSX for spreadsheet import/export

## Development Tools
- **Package Manager**: npm
- **Testing**: Vitest + React Testing Library + jsdom
- **Linting**: ESLint with TypeScript rules
- **Type Checking**: TypeScript with strict mode
- **Process Management**: tsx for backend development, concurrently for parallel processes

## Common Commands

### Development
```bash
npm run dev              # Start both frontend and backend
npm run dev:frontend     # Frontend only (port 5173)
npm run dev:backend      # Backend only (port 3001)
```

### Testing
```bash
npm run test            # Run all tests once
npm run test:watch      # Run tests in watch mode
npm run test:ui         # Open Vitest UI
npm run test:coverage   # Run with coverage report
npm run test:unit       # Unit tests only
npm run test:backend    # Backend tests only
```

### Build & Deploy
```bash
npm run build          # TypeScript compile + Vite build
npm run preview        # Preview production build
npm run lint           # ESLint check
```

## Path Aliases
- `@/*` maps to `./src/*` for clean imports
- Backend files included in TypeScript compilation

## Key Configurations
- Vite proxy: `/api` routes proxy to `localhost:3001`
- Tailwind: Custom design system with CSS variables
- TypeScript: Strict mode with bundler module resolution