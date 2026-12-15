#!/usr/bin/env bash
# Ejecuta un comando dentro de un contenedor Node 22 con el proyecto montado.
# Uso: scripts/node-in-docker.sh <subdir> <comando...>
# Ej.:  scripts/node-in-docker.sh scraper npm test
# NODE_IMAGE cambia la imagen (la fábrica usa cafe-node-factory, con procps, para Stryker).
# node_modules vive en un volumen nombrado (no en el host) para evitar mezclar binarios macOS/Linux.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIR="$1"; shift
exec docker run --rm -i \
  -v "$ROOT":/work \
  -v "cafe-nm-${DIR//\//-}":/work/"$DIR"/node_modules \
  -w /work/"$DIR" \
  ${DOCKER_EXTRA:-} \
  "${NODE_IMAGE:-node:22-slim}" bash -c "[ -d node_modules/.bin ] || npm install --no-audit --no-fund >/dev/null; $*"
