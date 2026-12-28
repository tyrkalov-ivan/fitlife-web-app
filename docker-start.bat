@echo off
setlocal
title FitLife - Docker Start
cd /d "%~dp0"

echo ============================================================
echo  FitLife - starting stack
echo ============================================================

where docker >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Docker not found.
    echo Install Docker Desktop from https://www.docker.com/products/docker-desktop
    pause
    exit /b 1
)

docker info >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Docker engine is not running.
    echo Open Docker Desktop and wait for "Engine running" status.
    pause
    exit /b 1
)

echo [1/5] Removing stale containers (if any)...
docker rm -f fitlife-db >nul 2>nul
docker rm -f fitlife-app >nul 2>nul
docker compose down --remove-orphans >nul 2>nul
echo     done.
echo.

echo [2/5] Building images...
docker compose build
if errorlevel 1 (
    echo [ERROR] Build failed. See output above.
    pause
    exit /b 1
)

echo [3/5] Starting containers...
docker compose up -d
if errorlevel 1 (
    echo [ERROR] Failed to start containers.
    pause
    exit /b 1
)

echo [4/5] Waiting for services to become healthy...
timeout /t 15 /nobreak >nul

echo [5/5] Checking status...
docker compose ps

echo.
echo ============================================================
echo  FitLife is ready!
echo ============================================================
echo  App:        http://localhost:4000
echo  API docs:   http://localhost:4000/api/docs
echo  Health:     http://localhost:4000/api/health
echo  DB (pgAdmin): localhost:5433 (user: fitlife / pass: fitlife)
echo.
echo  Demo accounts:
echo    Client:  alexey@fitlife.com / fitlife123
echo    Trainer: maxim@fitlife.com  / trainer123
echo.
echo  Useful commands:
echo    docker compose ps          - status
echo    docker compose logs -f app - live log
echo    docker compose down        - stop (data kept)
echo    docker compose down -v     - stop + erase DB
echo ============================================================

start http://localhost:4000
pause