#!/usr/bin/env bash
# Tests de los scripts de la fábrica (tests-lock.sh). Uso: scripts/test-factory.sh
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
LOCK="$HERE/tests-lock.sh"
fails=0
ok()   { echo "  ok   $1"; }
fail() { echo "  FAIL $1"; fails=$((fails+1)); }
expect() { # expect <descripcion> <codigo-esperado> <comando...>
  local d="$1" want="$2"; shift 2
  "$@" >/dev/null 2>&1; local got=$?
  if [ "$got" -eq "$want" ]; then ok "$d"; else fail "$d (esperado $want, salió $got)"; fi
}

T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
export FACTORY_ROOT="$T"
mkdir -p "$T/backend/test/unit" "$T/frontend/src/test" "$T/frontend/src/lib" "$T/scraper/test" "$T/backend/src"
echo a > "$T/backend/test/unit/a.test.ts"
echo b > "$T/frontend/src/test/b.test.tsx"
echo c > "$T/frontend/src/lib/c.test.ts"
echo code > "$T/frontend/src/lib/c.ts"
echo d > "$T/scraper/test/d.test.ts"

echo "tests-lock.sh"
expect "verify sin freeze falla"                 1 "$LOCK" verify backend
expect "freeze backend"                          0 "$LOCK" freeze backend
expect "verify sin cambios pasa"                 0 "$LOCK" verify backend
echo changed > "$T/backend/test/unit/a.test.ts"
expect "verify detecta test modificado"          1 "$LOCK" verify backend
expect "freeze de nuevo y verify"                0 "$LOCK" freeze backend
expect "verify pasa tras refreeze"               0 "$LOCK" verify backend
echo x > "$T/backend/test/unit/new.test.ts"
expect "verify detecta test añadido"             1 "$LOCK" verify backend
rm "$T/backend/test/unit/new.test.ts"
rm "$T/backend/test/unit/a.test.ts"
expect "verify detecta test borrado"             1 "$LOCK" verify backend
echo a > "$T/backend/test/unit/a.test.ts"; "$LOCK" freeze backend >/dev/null
echo "otro codigo" > "$T/backend/src/app.ts"
expect "cambiar código fuente no afecta"         0 "$LOCK" verify backend
expect "frontend: freeze"                        0 "$LOCK" freeze frontend
echo z > "$T/frontend/src/lib/c.test.ts"
expect "frontend: test junto al código cuenta"   1 "$LOCK" verify frontend
echo z > "$T/frontend/src/lib/c.ts"; echo c > "$T/frontend/src/lib/c.test.ts"
expect "frontend: el código fuente no cuenta"    0 "$LOCK" verify frontend
expect "paquete desconocido falla"               2 "$LOCK" freeze nada
expect "sin argumentos falla"                    2 "$LOCK"

echo
echo "gate.sh (--dry-run: imprime los pasos sin ejecutarlos)"
GATE="$HERE/gate.sh"
out() { "$GATE" "$@" --dry-run 2>&1; }
has() { # has <descripcion> <patron> <salida>
  if grep -qE -- "$2" <<<"$3"; then ok "$1"; else fail "$1 (no aparece /$2/)"; fi
}
has_not() { if grep -qE -- "$2" <<<"$3"; then fail "$1 (aparece /$2/)"; else ok "$1"; fi; }
o="$(out backend)"
has     "backend: tests unitarios"          "npm test"              "$o"
has     "backend: tipos"                    "npm run typecheck"     "$o"
has     "backend: mutación incremental"     "stryker run --incremental" "$o"
has_not "backend: no hay eslint"            "eslint"                "$o"
o="$(out frontend)"
has     "frontend: vitest"                  "vitest run"            "$o"
has     "frontend: tsc -b"                  "tsc -b"                "$o"
has     "frontend: eslint"                  "eslint \\."            "$o"
o="$(out scraper --no-mutation)"
has     "scraper: tests"                    "npm test"              "$o"
has_not "--no-mutation omite stryker"       "stryker"               "$o"
o="$(out frontend --files src/lib/tone.ts,src/lib/format.ts)"
has     "--files acota la mutación"         "--mutate 'src/lib/tone.ts,src/lib/format.ts'" "$o"
o="$(out backend --integration)"
has     "--integration usa el perfil test"  "backend-test"          "$o"
o="$(out backend --verify-tests)"
has     "--verify-tests comprueba el lock"  "tests-lock.sh verify backend" "$o"
expect  "paquete desconocido → 2"           2 "$GATE" nada --dry-run
expect  "sin argumentos → 2"                2 "$GATE"

echo
echo "agentes y skills (frontmatter YAML y coherencia con el guardián)"
REPO="$(cd "$HERE/.." && pwd)"
export LC_ALL=en_US.UTF-8
check_fm() { # check_fm <fichero> <ruby-assert>
  ruby -Eutf-8:utf-8 -ryaml -e '
    c = File.read(ARGV[0], encoding: "utf-8"); m = c.match(/\A---\n(.*?)\n---\n/m) or abort("sin frontmatter")
    y = YAML.safe_load(m[1]); name = File.basename(ARGV[0]) == "SKILL.md" ? File.basename(File.dirname(ARGV[0])) : File.basename(ARGV[0], ".md")
    abort("name != nombre de fichero") unless y["name"] == name
    abort("falta description") if y["description"].to_s.strip.empty?
    if ARGV[0].include?("/agents/")
      abort("falta tools") unless y["tools"]
      cmd = y.dig("hooks", "PreToolUse", 0, "hooks", 0, "command").to_s
      abort("el hook no usa guard.py con su rol") unless cmd.include?("guard.py") && cmd.strip.end_with?(name)
      abort("el verificador no puede tener Write/Edit") if name == "verifier" && y["tools"].to_s =~ /Write|Edit/
      abort("el developer no puede estar sin hook sobre Bash") if name == "developer" && !y.dig("hooks","PreToolUse",0,"matcher").to_s.include?("Bash")
    end' "$1" >/dev/null 2>&1
}
for f in "$REPO"/.claude/agents/*.md "$REPO"/.claude/skills/*/SKILL.md; do
  if check_fm "$f"; then ok "$(basename "$(dirname "$f")")/$(basename "$f")"; else fail "frontmatter inválido: $f"; fi
done
for r in product-owner architect designer qa-test-writer developer verifier; do
  [ -f "$REPO/.claude/agents/$r.md" ] && ok "existe agente $r" || fail "falta el agente $r"
done
for k in story tdd factory; do
  [ -f "$REPO/.claude/skills/$k/SKILL.md" ] && ok "existe skill $k" || fail "falta la skill $k"
done
ruby -rjson -e 'JSON.parse(File.read(ARGV[0]))' "$REPO/.claude/settings.json" 2>/dev/null && ok "settings.json es JSON válido" || fail "settings.json inválido"

echo
[ "$fails" -eq 0 ] && echo "todo ok" || { echo "$fails fallos"; exit 1; }
