@echo off
echo ========================================
echo LLM Call and Response Logger
echo ========================================
echo.
echo This will generate comprehensive logs of:
echo - Every LLM prompt sent to AI models
echo - Every AI response received
echo - Processing times and metadata
echo - Error details and stack traces
echo.

echo Checking if backend is running...
curl -s http://localhost:3001/api/health >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Backend is not running on port 3001
    echo.
    echo Please start the backend first:
    echo   npm run dev:backend
    echo.
    echo Then run this script again.
    pause
    exit /b 1
)

echo ✅ Backend is running! Generating LLM logs...
echo.

node generate-llm-logs.js

echo.
echo ========================================
echo LLM Logging Complete!
echo ========================================
echo.
echo 📁 Log files generated:
echo   - llm-calls.log (Complete LLM interactions)
echo.
echo 📋 The log file contains:
echo   ✅ Complete prompts sent to AI
echo   ✅ Full AI responses
echo   ✅ Processing times
echo   ✅ Error details
echo   ✅ Model information
echo.
echo You can now examine llm-calls.log to see exactly
echo what your AI system is doing behind the scenes!
echo ========================================
pause