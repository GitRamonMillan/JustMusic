#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

if ! node verificar-node.cjs 2>/dev/null || ! command -v npm >/dev/null; then
  export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
  if [[ ! -s "$NVM_DIR/nvm.sh" ]]; then
    git clone --depth 1 --branch v0.42.0 https://github.com/nvm-sh/nvm.git "$NVM_DIR"
  fi
  . "$NVM_DIR/nvm.sh" --no-use
  nvm install 24
fi
node verificar-node.cjs
npm ci --include=dev --no-audit --no-fund
bash iniciar.sh
