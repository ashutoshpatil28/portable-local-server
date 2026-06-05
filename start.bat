@echo off
chcp 65001 >nul
title PortableCloud Server

echo.
echo ╔═══════════════════════════════════════════════════════════════╗
echo ║                                                               ║
echo ║           PortableCloud - Portable File Management System      ║
echo ║                                                               ║
echo ╚═══════════════════════════════════════════════════════════════╝
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo [INFO] Node.js found:
node --version
echo.

REM Check if npm is installed
where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] npm is not installed or not in PATH
    echo.
    pause
    exit /b 1
)

echo [INFO] npm found:
npm --version
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo [INFO] Installing dependencies...
    echo.
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Failed to install dependencies
        echo.
        pause
        exit /b 1
    )
    echo.
    echo [SUCCESS] Dependencies installed successfully
    echo.
)

REM Initialize database if it doesn't exist
if not exist "database.db" (
    echo [INFO] Initializing database...
    echo.
    call npm run init-db
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Failed to initialize database
        echo.
        pause
        exit /b 1
    )
    echo.
    echo [SUCCESS] Database initialized successfully
    echo.
)

REM Create required directories
if not exist "backend\uploads" mkdir backend\uploads
if not exist "backend\logs" mkdir backend\logs
if not exist "backend\backups" mkdir backend\backups

echo [INFO] Starting PortableCloud server...
echo.
echo Server will be available at: http://localhost:3000
echo Press Ctrl+C to stop the server
echo.
echo ════════════════════════════════════════════════════════════════
echo.

REM Start the server
node backend/server.js

REM If server exits with error
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Server exited with error code %ERRORLEVEL%
    echo.
    pause
    exit /b 1
)

echo.
echo [INFO] Server stopped
echo.
pause
