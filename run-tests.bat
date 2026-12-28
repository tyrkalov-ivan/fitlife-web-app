@echo off
setlocal
title FitLife - tests
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js not found.
  pause
  exit /b 1
)

if not exist "server\node_modules\vitest" (
  echo Installing server dependencies...
  pushd "%~dp0server"
  call npm install
  popd
)

if not exist "fitlife-react\node_modules\vitest" (
  echo Installing client dependencies...
  pushd "%~dp0fitlife-react"
  call npm install
  popd
)

echo === UNIT TESTS (client validation) ===
pushd "%~dp0fitlife-react"
call npm test
set "UNIT_ERR=%errorlevel%"
popd

echo === INTEGRATION TESTS (REST API) ===
pushd "%~dp0server"
call npm test
set "API_ERR=%errorlevel%"
popd

echo === E2E TESTS (browser) ===
pushd "%~dp0fitlife-react"
if not exist "%USERPROFILE%\AppData\Local\ms-playwright" call npx playwright install chromium
call npm run test:e2e
set "E2E_ERR=%errorlevel%"
popd

echo.
echo Results: unit=%UNIT_ERR% api=%API_ERR% e2e=%E2E_ERR%
echo Reports: fitlife-react\playwright-report\index.html, coverage folders
echo.
pause