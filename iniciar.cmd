@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
if not exist "node_modules\.bin\vite.cmd" goto error
call npm.cmd run dev -- --open
if errorlevel 1 goto error
exit /b 0

:error
echo Revisa el mensaje anterior. Para instalar las dependencias ejecuta instalar.cmd.
pause
exit /b 1
