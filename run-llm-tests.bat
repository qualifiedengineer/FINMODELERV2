@echo off
echo ========================================
echo LLM Call Tracking Tests
echo ========================================
echo.
echo This will track all AI/LLM interactions and log:
echo - All API requests and responses
echo - Backend LLM service calls
echo - Ollama model interactions
echo - Detailed prompt and response data
echo.

echo Checking if backend is running...
curl -s http://localhost:3001/api/health >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Backend is not running on port 3001
    echo.
    echo Please start the backend first:
    echo   npm run dev:backend
    echo.
    echo Then run this test again.
    pause
    exit /b 1
)

echo Backend is running! Starting LLM tracking tests...
echo.

node run-llm-tracking-test.js

echo.
echo ========================================
echo LLM Tracking Results:
echo ========================================
echo Check these files for detailed logs:
echo - llm-tracking-[timestamp].log (API calls)
echo - llm-calls.log (Backend LLM calls)
echo ========================================
pause