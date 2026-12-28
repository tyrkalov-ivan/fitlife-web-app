@echo off
setlocal
title FitLife - start
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js not found. Install LTS from https://nodejs.org
  pause
  exit /b 1
)

if not exist "server\.env" (
  copy "server\.env.example" "server\.env" >nul
  echo Created server\.env from example.
)

set "DBPORT="
for %%P in (5432 5433) do (
  if not defined DBPORT (
    netstat -ano | findstr ":%%P" | findstr "LISTENING" >nul 2>nul && set "DBPORT=%%P"
  )
)

if defined DBPORT (
  echo PostgreSQL is listening on port %DBPORT%.
) else (
  where docker >nul 2>nul
  if not errorlevel 1 (
    echo No local PostgreSQL found, trying Docker...
    docker compose up -d db >nul 2>nul
    if not errorlevel 1 (
      timeout /t 5 /nobreak >nul
      set "DBPORT=5432"
    )
  )
)

if not defined DBPORT (
  echo.
  echo [WARN] PostgreSQL is not responding on 5432/5433.
  echo Start the service: Win+R - services.msc - postgresql-x64-16 - Start.
  echo If the database is not created yet, run setup-db.bat first.
  echo The server will fall back to JSON file mode and keep working.
  echo.
)

echo Checking server dependencies...
pushd "%~dp0server"
call npm install --no-audit --no-fund
popd

echo Checking client dependencies...
pushd "%~dp0fitlife-react"
call npm install --no-audit --no-fund
popd

pushd "%~dp0server"
start "FitLife API 4000" cmd /k "npm run dev"
popd

pushd "%~dp0fitlife-react"
start "FitLife Client 5173" cmd /k "npm run dev"
popd

echo Waiting for servers...
timeout /t 8 /nobreak >nul
start "" http://localhost:5173

echo.
echo Client:   http://localhost:5173
echo Database: http://localhost:5173/#/database
echo Demo login: alexey@fitlife.com / fitlife123
echo Keep both black windows open.
echo.
pause