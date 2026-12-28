#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

fallar() {
  echo "JustMusic: $1" >&2
  exit 1
}

# Ejecutar dentro de una función permite que Git actualice el propio script.
actualizar() {
  [[ -f package.json && -f vite.config.js && -e .git ]] ||
    fallar "Se necesita una instalación de JustMusic clonada con Git."
  [[ "$(git branch --show-current)" == main ]] ||
    fallar "Cambia a la rama main antes de actualizar."
  local cambios
  cambios=$(git status --porcelain)
  [[ -z "$cambios" ]] || fallar "Hay cambios locales. Revísalos con git status antes de actualizar."

  export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
  if [[ -s "$NVM_DIR/nvm.sh" ]]; then
    . "$NVM_DIR/nvm.sh" --no-use
    if nvm version 24 >/dev/null; then
      nvm use 24
    fi
  fi
  if ! node -e 'const [major,minor]=process.versions.node.split(".").map(Number); process.exit(Number(!((major===20 && minor>=19) || (major===22 && minor>=12) || major>22)))' 2>/dev/null; then
    if type nvm >/dev/null 2>&1; then
      nvm install 24
    else
      fallar "Instala Node.js 24 con npm y vuelve a ejecutar el script."
    fi
  fi
  command -v npm >/dev/null || fallar "No se encontró npm."

  echo "Buscando actualizaciones de JustMusic..."
  git fetch origin main
  git merge-base --is-ancestor HEAD FETCH_HEAD ||
    fallar "La rama local tiene commits propios. Revisa el historial antes de actualizar."
  git merge --ff-only --no-overwrite-ignore FETCH_HEAD
  npm ci --include=dev --no-audit --no-fund
  echo "JustMusic actualizado a $(git rev-parse --short HEAD)."
  npm run dev -- --open
}

actualizar
