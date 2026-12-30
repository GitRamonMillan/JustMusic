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

  [[ "$(git remote get-url origin)" == https://github.com/GitRamonMillan/JustMusic.git ]] ||
    fallar "Revisa el origen. Se requiere el repositorio HTTPS oficial de JustMusic."

  echo "Buscando actualizaciones de JustMusic..."
  git fetch origin main
  git merge-base --is-ancestor HEAD FETCH_HEAD ||
    fallar "La rama local tiene commits propios. Revisa el historial antes de actualizar."
  git merge --ff-only --no-overwrite-ignore FETCH_HEAD
  echo "JustMusic actualizado a $(git rev-parse --short HEAD)."
  bash instalar.sh
}

actualizar
