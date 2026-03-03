@echo off
REM ============================================================
REM  QA Dashboard v3 — Local Server (Windows)
REM ============================================================
SET PORT=3031
SET SCRIPT_DIR=%~dp0
SET DIST_DIR=%SCRIPT_DIR%dist

echo.
echo   +=============================================+
echo   ^|  QA Dashboard v3 -- Command ^& Control     ^|
echo   +=============================================+
echo.

IF NOT EXIST "%DIST_DIR%" (
  echo   [INFO] No dist\ folder. Building...
  cd /d "%SCRIPT_DIR%"
  IF NOT EXIST "node_modules" ( call npm install )
  call npm run build
)

FOR /F "tokens=2 delims=:" %%a IN ('ipconfig ^| findstr /C:"IPv4"') DO (
  SET LAN_IP=%%a
  GOTO :found
)
:found
SET LAN_IP=%LAN_IP: =%

echo   Local:   http://localhost:%PORT%
IF DEFINED LAN_IP echo   Network: http://%LAN_IP%:%PORT%
echo   Press Ctrl+C to stop.
echo.

cd /d "%DIST_DIR%"
npx --yes serve -l %PORT% -s .

IF ERRORLEVEL 1 ( python -m http.server %PORT% )
pause
