@echo off
setlocal DisableDelayedExpansion
cd /d "%~dp0" || exit /b 1
if not exist .git goto error
where git.exe >nul 2>&1 || goto error
where node.exe >nul 2>&1 || goto error
where npm.cmd >nul 2>&1 || goto error
node.exe verificar-node.cjs || goto error
git symbolic-ref --short HEAD | findstr /x main >nul || goto error
node.exe -e "const git=(...args)=>require('node:child_process').execFileSync('git',args,{encoding:'utf8'});if(git('status','--porcelain').length || git('remote','get-url','origin').trim()!=='https://github.com/GitRamonMillan/JustMusic.git')process.exit(1)" || goto error
git fetch origin main || goto error
git merge-base --is-ancestor HEAD FETCH_HEAD || goto error
rem Leer el bloque completo antes de que Git pueda reemplazar este archivo.
(
    git merge --ff-only --no-overwrite-ignore FETCH_HEAD || (
        pause
        exit /b 1
    )
    echo Codigo actualizado. Instalando dependencias y preparando el servidor local...
    instalar.cmd
)

:error
echo No se pudo actualizar. Revisa Git, Node.js, npm y la conexion.
echo Se requiere el clon HTTPS oficial en main, sin cambios ni commits propios.
pause
exit /b 1
