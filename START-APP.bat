@echo off
title School Management System - Desktop App
echo.
echo ========================================
echo   School Management System Desktop App
echo ========================================
echo.
echo IMPORTANT DATA WARNING:
echo - Desktop app uses separate storage from browser
echo - If you have data in browser version, it won't be available here
echo - Use DATA-RECOVERY.bat to migrate your data first
echo.
echo Do you want to continue?
echo 1. Yes, start desktop app (may lose browser data)
echo 2. No, open data recovery tool instead
echo 3. Open browser version (keeps existing data)
echo.
set /p choice="Choose option (1/2/3): "

if "%choice%"=="1" (
    echo Starting desktop app...
    goto :start_app
) else if "%choice%"=="2" (
    echo Opening data recovery tool...
    start "" "DATA-RECOVERY.bat"
    exit /b
) else if "%choice%"=="3" (
    echo Opening browser version...
    start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" "file:///E:/Work/School Management System/index.html"
    exit /b
) else (
    echo Invalid choice. Exiting.
    exit /b
)

:start_app
REM Set the full paths and add to PATH
set NODEJS_PATH=C:\Program Files\nodejs
set NPM_PATH=C:\Users\%USERNAME%\AppData\Roaming\npm
set ELECTRON_PATH=C:\Users\%USERNAME%\AppData\Roaming\npm\electron.cmd
set PATH=%NODEJS_PATH%;%NPM_PATH%;%PATH%

echo Starting desktop application...
echo.

REM Start the desktop application
"%ELECTRON_PATH%" .

echo.
echo Application closed.
pause
