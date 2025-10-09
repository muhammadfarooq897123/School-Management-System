@echo off
title The Royal School Management System
echo.
echo ========================================
echo   The Royal School Management System
echo ========================================
echo.
echo Starting local server...
echo.
echo Your system will be available at:
echo   http://127.0.0.1:5500
echo Press Ctrl+C to stop the server
echo ========================================
echo.

REM Try Python first (most common)
python -m http.server 5500 2>nul
if %errorlevel% neq 0 (
    echo Python not found, trying Node.js...
    npx serve . -p 5500 2>nul
    if %errorlevel% neq 0 (
        echo Neither Python nor Node.js found.
        echo Please install Python or Node.js to run the server.
        echo.
        echo Alternatively, double-click start.bat for basic mode.
        pause
    )
)
