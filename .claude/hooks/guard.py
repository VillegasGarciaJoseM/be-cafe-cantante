#!/usr/bin/env python3
"""Guardián de roles de la fábrica (hook PreToolUse).

Impide que cada subagente salga de su carril:
  developer        escribe código y docs, nunca tests ni historias ni la propia fábrica
  qa-test-writer   escribe solo tests
  product-owner / architect / designer   escriben solo en docs/stories/
  verifier         no escribe nada
La sesión principal (sin rol) no se restringe: ahí trabaja el humano y el orquestador.

Uso: guard.py [rol]   (JSON del hook por stdin; si falta el rol se toma de `agent_type`).
Bloquea con código 2 y el motivo en stderr; cualquier otra cosa → 0 (no decide).
"""
import json
import os
import re
import sys
from typing import Optional

WRITE_TOOLS = {"Write", "Edit", "MultiEdit", "NotebookEdit"}
DOC_ROLES = {"product-owner", "architect", "designer"}
ROLES = {"developer", "qa-test-writer", "verifier"} | DOC_ROLES

TEST_PATTERNS = [
    re.compile(r"(^|/)test/"),                    # backend/test, scraper/test, frontend/src/test
    re.compile(r"(^|/)__tests__/"),
    re.compile(r"\.(test|spec)\.[cm]?[jt]sx?$"),  # *.test.ts(x), *.spec.ts
]
FACTORY_PATHS = (".claude/", "scripts/gate.sh", "scripts/tests-lock.sh")
STORIES = "docs/stories/"

# Bash que modifica ficheros (heurística; la red de seguridad real es scripts/tests-lock.sh en la puerta)
WRITEY = re.compile(r"(\bsed\s+-i|\btee\b|\bmv\b|\bcp\b|\brm\b|\btruncate\b|\bgit\s+(checkout|restore|stash|apply)\b|\bperl\s+-i|>>?\s*\S)")


def is_test(path: str) -> bool:
    return any(p.search(path) for p in TEST_PATTERNS)


def rel(path: str, root: str) -> str:
    p = path.replace("\\", "/")
    r = root.rstrip("/") + "/"
    if p.startswith(r):
        p = p[len(r):]
    return p.lstrip("./") if p.startswith("./") else p


def check(role: Optional[str], tool: str, tool_input: dict, root: str) -> Optional[str]:
    """Devuelve el motivo del bloqueo, o None si se permite."""
    if role not in ROLES:
        return None

    if tool == "Bash":
        if role == "developer":
            cmd = tool_input.get("command", "")
            if WRITEY.search(cmd) and re.search(r"(^|[\s/'\"])(test/|__tests__/|\S+\.(test|spec)\.[cm]?[jt]sx?)", cmd):
                return "developer no puede modificar tests desde la shell: los escribe qa-test-writer."
        return None

    if tool not in WRITE_TOOLS:
        return None

    path = rel(tool_input.get("file_path") or tool_input.get("notebook_path") or "", root)

    if role == "verifier":
        return "verifier es de solo lectura: informa de los fallos, no los corrige."
    if any(path == f or path.startswith(f) for f in FACTORY_PATHS):
        return f"{path}: la fábrica no se edita a sí misma; pídeselo al humano."
    if role == "developer":
        if is_test(path):
            return f"{path}: es un test. El developer no toca tests (los escribe qa-test-writer); si crees que está mal, repórtalo."
        if path.startswith(STORIES):
            return f"{path}: las historias no las edita el developer."
        return None
    if role == "qa-test-writer":
        return None if is_test(path) else f"{path}: qa-test-writer solo escribe tests."
    if role in DOC_ROLES:
        return None if path.startswith(STORIES) else f"{path}: {role} solo escribe en {STORIES}."
    return None


def main() -> int:
    try:
        data = json.load(sys.stdin)
    except Exception:
        return 0  # entrada ilegible: no decidimos
    role = sys.argv[1] if len(sys.argv) > 1 else data.get("agent_type")
    root = os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or os.getcwd()
    reason = check(role, data.get("tool_name", ""), data.get("tool_input") or {}, root)
    if reason:
        print(f"[fábrica] {reason}", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
