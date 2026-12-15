#!/usr/bin/env bash
# Puerta determinista de la fábrica: decide si un cambio puede pasar, sin LLM de por medio.
#
#   scripts/gate.sh <backend|frontend|scraper> [opciones]
#
# Pasos (se detiene en el primero que falla):
#   1. tests          vitest del paquete (backend: solo unitarios; --integration añade los de Mongo)
#   2. tipos          tsc
#   3. lint           eslint (solo frontend)
#   4. tests intactos (con --verify-tests) comprueba que nadie tocó los tests desde `tests-lock.sh freeze`
#   5. mutación       StrykerJS incremental (se omite con --no-mutation)
#
# Opciones:
#   --files a,b       acota la mutación a esos ficheros (rutas relativas al paquete, p. ej. src/lib/tone.ts)
#   --changed         acota la mutación a los ficheros de src/ modificados según git
#   --no-mutation     solo pasos 1-4 (iteración rápida del desarrollador)
#   --integration     backend: ejecuta también los tests de integración (docker compose, perfil test)
#   --verify-tests    exige que los tests sigan congelados
#   --dry-run         imprime los pasos sin ejecutarlos
# Todo corre en Docker vía scripts/node-in-docker.sh (el Node local no es fiable en esta máquina).
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
NODE="$ROOT/scripts/node-in-docker.sh"
IMAGE=cafe-node-factory   # node:22-slim + procps, necesaria para Stryker (scripts/node.Dockerfile)

pkg="${1:-}"; [ $# -gt 0 ] && shift
case "$pkg" in backend|frontend|scraper) ;; *) echo "uso: gate.sh <backend|frontend|scraper> [--files a,b] [--changed] [--no-mutation] [--integration] [--verify-tests] [--dry-run]" >&2; exit 2 ;; esac

files=""; changed=0; mutation=1; integration=0; verify=0; dry=0
while [ $# -gt 0 ]; do
  case "$1" in
    --files) files="${2:-}"; shift ;;
    --changed) changed=1 ;;
    --no-mutation) mutation=0 ;;
    --integration) integration=1 ;;
    --verify-tests) verify=1 ;;
    --dry-run) dry=1 ;;
    *) echo "opción desconocida: $1" >&2; exit 2 ;;
  esac
  shift
done

if [ "$changed" -eq 1 ] && [ -z "$files" ]; then
  files="$( { git -C "$ROOT" diff --name-only HEAD -- "$pkg/src"; git -C "$ROOT" ls-files --others --exclude-standard -- "$pkg/src"; } \
    | grep -E '\.tsx?$' | grep -vE '(\.(test|spec)\.|/test/)' | sed "s#^$pkg/##" | sort -u | paste -sd, - )"
  if [ -z "$files" ] && [ "$mutation" -eq 1 ] && [ "$dry" -eq 0 ]; then
    echo "[gate] --changed: no hay ficheros de src/ modificados; se omite la mutación"; mutation=0
  fi
fi

steps=()   # "etiqueta|comando"
case "$pkg" in
  backend)  steps+=("tests|$NODE backend \"npm test\"") ;;
  frontend) steps+=("tests|$NODE frontend \"npx vitest run\"") ;;
  scraper)  steps+=("tests|$NODE scraper \"npm test\"") ;;
esac
[ "$integration" -eq 1 ] && [ "$pkg" = backend ] && steps+=("integración|docker compose --profile test run --rm --build backend-test")
case "$pkg" in
  frontend) steps+=("tipos|$NODE frontend \"npx tsc -b\"" "lint|$NODE frontend \"npx eslint .\"") ;;
  *)        steps+=("tipos|$NODE $pkg \"npm run typecheck\"") ;;
esac
[ "$verify" -eq 1 ] && steps+=("tests intactos|$ROOT/scripts/tests-lock.sh verify $pkg")
if [ "$mutation" -eq 1 ]; then
  m="npx stryker run --incremental"; [ -n "$files" ] && m="$m --mutate '$files'"
  steps+=("mutación|NODE_IMAGE=$IMAGE $NODE $pkg \"$m\"")
fi

if [ "$mutation" -eq 1 ] && [ "$dry" -eq 0 ] && ! docker image inspect "$IMAGE" >/dev/null 2>&1; then
  echo "[gate] construyendo la imagen $IMAGE (solo la primera vez)"
  docker build -q -t "$IMAGE" -f "$ROOT/scripts/node.Dockerfile" "$ROOT/scripts" >/dev/null || { echo "[gate] no se pudo construir $IMAGE" >&2; exit 1; }
fi

# Restos de una ejecución interrumpida de Stryker contaminarían vitest y eslint (copias del código y de los tests).
[ "$dry" -eq 0 ] && [ -d "$ROOT/$pkg/.stryker-tmp" ] && rm -rf "$ROOT/$pkg/.stryker-tmp"

for s in "${steps[@]}"; do
  label="${s%%|*}"; c="${s#*|}"
  if [ "$dry" -eq 1 ]; then echo "[gate:$pkg] $label → $c"; continue; fi
  echo "[gate:$pkg] ▶ $label"
  if ! bash -c "$c"; then echo "[gate:$pkg] ✖ FALLA en: $label" >&2; exit 1; fi
done
[ "$dry" -eq 1 ] || echo "[gate:$pkg] ✔ OK"
