@echo off
setlocal
title FitLife - Docker Stop
cd /d "%~dp0"

echo ============================================================
echo  FitLife - stopping stack
echo ============================================================

where docker >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Docker not found.
    pause
    exit /b 1
)

docker compose down
if errorlevel 1 (
    echo [ERROR] Failed to stop containers.
    pause
    exit /b 1
)

echo.
echo Containers stopped. Database volume is kept (data is safe).
echo To erase database completely, run: docker compose down -v
echo ============================================================
pause