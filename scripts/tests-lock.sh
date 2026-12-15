#!/usr/bin/env bash
# Congela y verifica los tests de un paquete: red de seguridad de la fábrica.
#   freeze <paquete>   guarda el hash de todos sus tests (tras la fase roja del QA)
#   verify <paquete>   falla (1) si algún test se ha modificado, añadido o borrado desde el freeze
# Paquetes: backend | frontend | scraper. El lock vive en .factory/<paquete>.lock (ignorado por git).
set -euo pipefail
ROOT="${FACTORY_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"
cmd="${1:-}"; pkg="${2:-}"

usage() { echo "uso: tests-lock.sh <freeze|verify> <backend|frontend|scraper>" >&2; exit 2; }
[ -n "$cmd" ] && [ -n "$pkg" ] || usage
case "$cmd" in freeze|verify) ;; *) usage ;; esac

list_tests() {
  cd "$ROOT"
  case "$pkg" in
    backend)  find backend/test -type f ;;
    scraper)  find scraper/test -type f ;;
    frontend) { find frontend/src/test -type f; find frontend/src -type f \( -name '*.test.ts' -o -name '*.test.tsx' -o -name '*.spec.ts' -o -name '*.spec.tsx' \); } ;;
    *) usage ;;
  esac 2>/dev/null | sort -u
}

hash_file() { if command -v sha256sum >/dev/null; then sha256sum "$1"; else shasum -a 256 "$1"; fi; }

snapshot() {
  cd "$ROOT"
  list_tests | while IFS= read -r f; do hash_file "$f"; done
}

LOCK="$ROOT/.factory/$pkg.lock"
case "$cmd" in
  freeze)
    mkdir -p "$ROOT/.factory"
    snapshot > "$LOCK"
    echo "tests de $pkg congelados: $(wc -l < "$LOCK" | tr -d ' ') ficheros"
    ;;
  verify)
    [ -f "$LOCK" ] || { echo "no hay lock de $pkg: ejecuta 'freeze' tras la fase roja" >&2; exit 1; }
    if diff <(cat "$LOCK") <(snapshot) >/tmp/tests-lock.diff.$$ 2>&1; then
      rm -f /tmp/tests-lock.diff.$$; echo "tests de $pkg intactos"
    else
      echo "los tests de $pkg han cambiado desde el freeze:" >&2; cat /tmp/tests-lock.diff.$$ >&2; rm -f /tmp/tests-lock.diff.$$; exit 1
    fi
    ;;
esac
