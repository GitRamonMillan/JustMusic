@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
where node.exe >nul 2>&1
if errorlevel 1 (
    where winget.exe >nul 2>&1 || goto falta
    winget install --exact --id OpenJS.NodeJS.LTS --source winget || goto falta
    set "PATH=%ProgramFiles%\nodejs;%PATH%"
)
node.exe verificar-node.cjs || goto falta
where npm.cmd >nul 2>&1 || goto falta
call npm.cmd ci --include=dev --no-audit --no-fund || goto error
call iniciar.cmd
exit /b %errorlevel%

:falta
echo Instala Node.js 24 con npm desde https://nodejs.org/
echo Abre una ventana nueva y vuelve a ejecutar instalar.cmd.
:error
pause
exit /b 1
