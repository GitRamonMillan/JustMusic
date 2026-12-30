#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

if [[ ! -x node_modules/.bin/vite ]]; then
  echo 'Faltan dependencias. Ejecuta bash instalar.sh.' >&2
  exit 1
fi
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
if [[ -s "$NVM_DIR/nvm.sh" ]]; then
  . "$NVM_DIR/nvm.sh" --no-use
  if nvm version 24 >/dev/null; then nvm use 24; fi
fi
if ! command -v npm >/dev/null; then
  echo 'No se encontró npm. Ejecuta bash instalar.sh.' >&2
  exit 1
fi
npm start
