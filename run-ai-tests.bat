@echo off
echo ========================================
echo AI Document Generation System Tests
echo ========================================
echo.

echo Checking if backend is running...
curl -s http://localhost:3001/api/health >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Backend is not running on port 3001
    echo Please start the backend with: npm run dev:backend
    pause
    exit /b 1
)

echo Backend is running! Starting tests...
echo.

node test-ai-system.js

echo.
echo ========================================
echo Test Results saved to: ai-system-test-results.log
echo ========================================
pause