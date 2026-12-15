# Café Cantante — guía para trabajar en el repo

Web de letras de flamenco: `scraper/` (canteytoque.es → `data/flamenco-dataset.json`), `backend/` (Express + MongoDB), `frontend/` (React + Vite). Docker: `db`, `backend`, `frontend`.

- **TDD siempre**: primero el test en rojo, luego el código. Comandos en `docs/ARCHITECTURE.md` §6.
- **Node local roto** (falta libsimdjson): ejecutar npm con `scripts/node-in-docker.sh <scraper|backend|frontend> <comando>`.
- **Documentación viva**: cada cambio actualiza `CHANGELOG.md` y, si procede, `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`, `docs/DEPENDENCIES.md` (regla en `docs/README.md`).
- El contrato scraper↔backend es el dataset: cambiarlo implica tocar `scraper/src/types.ts`, `backend/src/domain.ts`, subir `schemaVersion` y documentarlo.
- Puertos 3000/5173 pueden estar ocupados por otros stacks: usar `BACKEND_PORT`/`FRONTEND_PORT`.
- Docs y mensajes de commit en español; código en inglés.
- **Fábrica spec-driven** (`docs/FACTORY.md`): `/story <idea>` crea historias en `docs/stories/`; `/factory US-NNN` las construye con subagentes (`.claude/agents/`: product-owner, architect, designer, qa-test-writer, developer, verifier). Los roles se pasan ficheros, no conversación; el QA escribe los tests y el developer **no los toca** (hook + `scripts/tests-lock.sh`). La puerta determinista es `scripts/gate.sh <paquete>` (tests, tipos, lint, mutación con StrykerJS). No se edita `.claude/` ni `scripts/gate.sh` para hacer pasar algo. Tras añadir o cambiar un subagente, reiniciar la sesión.
