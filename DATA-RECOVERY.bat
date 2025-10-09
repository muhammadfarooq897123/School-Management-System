@echo off
title School Management System - Data Recovery Tool
echo.
echo ========================================
echo   DATA RECOVERY & MIGRATION TOOL
echo ========================================
echo.
echo CRITICAL ISSUE IDENTIFIED:
echo - Your data exists in Chrome/Edge browser
echo - Desktop app uses separate storage
echo - Starting desktop app creates empty storage
echo.
echo SOLUTION OPTIONS:
echo.
echo 1. RECOVER DATA FROM BROWSER:
echo    - Open Chrome or Edge browser
echo    - Go to: file:///E:/Work/School Management System/index.html
echo    - Use Export Data feature to save your data
echo    - Then use desktop app with Import Data feature
echo.
echo 2. USE BROWSER VERSION ONLY:
echo    - Continue using browser version
echo    - Data stays in browser storage
echo    - No data loss
echo.
echo 3. START FRESH WITH DESKTOP APP:
echo    - Accept data loss
echo    - Start over with desktop app
echo.
echo ========================================
echo.
set /p choice="Choose option (1/2/3): "

if "%choice%"=="1" (
    echo.
    echo Opening browser version for data export...
    start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" "file:///E:/Work/School Management System/index.html"
    echo.
    echo INSTRUCTIONS:
    echo 1. Browser version will open
    echo 2. Go to Settings or look for Export Data button
    echo 3. Export your data to Excel file
    echo 4. Close browser and run desktop app
    echo 5. Use Import Data feature in desktop app
    echo.
    pause
) else if "%choice%"=="2" (
    echo.
    echo Opening browser version (recommended)...
    start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" "file:///E:/Work/School Management System/index.html"
    echo.
    echo Browser version opened with your existing data!
    echo Continue using this version to avoid data loss.
    echo.
    pause
) else if "%choice%"=="3" (
    echo.
    echo WARNING: This will start fresh and you will lose existing data!
    set /p confirm="Are you sure? Type YES to confirm: "
    if "%confirm%"=="YES" (
        echo Starting desktop app with fresh data...
        start "" "START-APP.bat"
    ) else (
        echo Operation cancelled.
    )
    pause
) else (
    echo Invalid choice. Please run the script again.
    pause
)
