# Fábrica spec-driven

> Última actualización: 2026-12-15

Una **fábrica de software con agentes**: una idea entra por un lado y sale una historia construida y verificada por el otro, con TDD y mutación como barreras deterministas. Se apoya en tres piezas nativas de Claude Code: **skills** (los flujos), **subagentes** (los roles) y **hooks** (las barreras).

## 1. Principios

1. **Deciden las puertas deterministas, no los LLM.** Tests, tipos, lint, tests congelados y mutación dan el veredicto (`scripts/gate.sh`). El verificador solo juzga lo que una puerta no puede: si la historia está de verdad cumplida.
2. **Los roles se pasan ficheros, no conversación.** La historia (`docs/stories/US-NNN-*.md`) lleva criterios, diseño y registro; cada rol lee y escribe su parte.
3. **TDD adversarial.** Quien escribe los tests (QA) no es quien implementa (developer); el developer no puede tocar tests (hook + `tests-lock.sh`).
4. **Spec-driven.** La historia con criterios Given/When/Then manda; cada criterio se cita en un test (`[US-NNN C1]`).
5. **Carriles estrechos.** Cada rol tiene herramientas y rutas de escritura mínimas, y el humano decide lo ambiguo y aprueba antes de construir.
6. **Medir antes de añadir.** Cada historia deja métricas; un rol que no cambia resultados se funde con otro.

## 2. El flujo

```
/story <idea>  →  product-owner  →  docs/stories/US-NNN (propuesta)  →  [humano revisa → lista]
/factory US-NNN →  architect → (designer) → qa-test-writer [ROJO + freeze]
                →  developer [VERDE]  →  gate (tests·tipos·lint·tests intactos)
                →  mutación sobre lo cambiado ⟲ qa-test-writer (refuerzo) / developer
                →  verifier [APROBADA / RECHAZADA]  →  docs + métricas  →  [humano revisa y commitea]
```

| Rol (agente) | Hace | Puede escribir | Herramientas |
|---|---|---|---|
| `product-owner` | Investiga y redacta historias INVEST con criterios verificables; prioriza el backlog | `docs/stories/` | Read, Grep, Glob, Write, Edit, WebSearch, WebFetch |
| `architect` | Diseño técnico y tareas; avisa si cambia el contrato del dataset | `docs/stories/` | Read, Grep, Glob, Write, Edit |
| `designer` | Diseño visual según `BRAND.md`: estructura, estados, textos, accesibilidad | `docs/stories/` | Read, Grep, Glob, Write, Edit |
| `qa-test-writer` | Fase roja (tests desde los criterios) y refuerzo ante mutantes; congela los tests | solo tests | + Bash |
| `developer` | Fase verde mínima, refactor, docs vivas | `src/`, docs; **nunca tests** ni historias | + Bash |
| `verifier` | Reproduce la puerta, recorre cada criterio (API, navegador 390/1280 px), revisa el diff y las docs | nada | Read, Grep, Glob, Bash |
| *orquestador* (`/factory`, sesión principal) | Coordina, ejecuta la puerta, enruta defectos, actualiza estado y métricas | historia, backlog, métricas | todas |

Las skills: `/story` (historias), `/factory` (construir una historia), `/tdd` (ciclo manual sin subagentes, para cambios pequeños). `/factory` y `/story` solo las invoca el humano (`disable-model-invocation`), porque consumen muchos tokens.

## 3. Las barreras

| Barrera | Qué impide | Dónde |
|---|---|---|
| Herramientas mínimas por agente | p. ej. el verificador no tiene Write/Edit | frontmatter de `.claude/agents/*.md` |
| Hook `guard.py` | Cada rol solo escribe en su carril; nadie (salvo el humano) edita `.claude/` ni `scripts/gate.sh`/`tests-lock.sh`; el developer no modifica tests ni desde Bash (heurística) | `.claude/hooks/guard.py` (en el frontmatter de cada agente **y** en `.claude/settings.json`, con el rol por `agent_type`) |
| `tests-lock.sh` | Red de seguridad real: hash de todos los tests tras la fase roja; `verify` detecta cualquier test modificado, añadido o borrado | `scripts/tests-lock.sh`, lo exige `gate.sh --verify-tests` |
| `gate.sh` | Tests, tipos, lint y mutación; falla en el primer paso roto | `scripts/gate.sh` |
| Umbrales de mutación | `thresholds.break` en cada `stryker.config.json` | por paquete |
| Reglas de parada | Máximos de rondas por fase y escalado al humano; no relajar umbrales | `/factory` |

La heurística de Bash del hook no es hermética (un script podría escribir un test de otra forma); por eso la garantía final es `tests-lock.sh verify`, que mira el resultado y no el método.

## 4. La puerta: `scripts/gate.sh`

```
scripts/gate.sh <backend|frontend|scraper> [--files a,b] [--changed] [--no-mutation] [--integration] [--verify-tests] [--dry-run]
```

1. **tests** (`vitest`; backend: unitarios, y con `--integration` los de Mongo por `docker compose --profile test`) → 2. **tipos** (`tsc`) → 3. **lint** (`eslint`, solo frontend) → 4. **tests intactos** (`--verify-tests`) → 5. **mutación** (StrykerJS incremental; `--files` o `--changed` la acotan a lo modificado).

Todo corre en Docker (`scripts/node-in-docker.sh`); la mutación usa la imagen `cafe-node-factory` (`scripts/node.Dockerfile`: `node:22-slim` + `procps`, que Stryker necesita), que se construye sola la primera vez.

### Mutación (StrykerJS + `@stryker-mutator/vitest-runner`)

- Config por paquete en `stryker.config.json`: `mutate` acota qué ficheros se mutan, `incremental` reutiliza resultados (`reports/stryker-incremental.json`, ignorado por git), `ignoreStatic` acelera.
- **backend**: solo `src/` testeable con unitarios (se excluyen `server.ts`, `db.ts`, `seed/cli.ts`, `openapi.ts` y `mongo-catalog.ts`, que solo cubren los tests de integración); usa `vitest.mutation.config.ts`.
- **frontend**: `src/lib`, `src/api` y `src/hooks`; los componentes y páginas se ampliarán cuando haya umbral.
- **scraper**: todo `src/` salvo `cli.ts` y `types.ts`.
- **Línea base** (ejecución completa, 2026-12-15) y umbral `break`: scraper **75 %** (1 min 37 s) → 70; frontend **78 %** (22 s) → 70; backend **53 %** (25 s) → 50. El umbral va justo por debajo de la línea base y **solo se sube** (efecto trinquete): al mejorar un paquete, súbelo. Huecos reales que ya muestra el informe: `config.ts` y `slug.ts` del backend sin tests unitarios, `tone.ts` y `api/index.ts` del frontend.
- **Cuidado al leer el informe con `--changed`/`--files`**: en modo incremental el informe incluye también los ficheros de ejecuciones anteriores, así que el «All files» no es el score de lo que has cambiado; mira **la fila de cada fichero modificado**. Para recalcular todo desde cero, borra `reports/stryker-incremental.json` del paquete (o usa `--force` de Stryker).
- Los mutantes **equivalentes** (no cambian el comportamiento observable) no se matan a base de tests absurdos: se aceptan con una línea de justificación y se anotan en las métricas.
- Ejecutar la mutación completa de un paquete es lento; el día a día usa `--changed`.

## 5. Cómo se usa

```
/story "mostrar el palo principal en las tarjetas de disco"   # → historias en docs/stories/ (propuesta)
# revisas, respondes las preguntas abiertas y pasas la historia a «lista»
/factory US-001                                                # construye, verifica y deja métricas
# revisas el diff y pides el commit
```

Comprobar la propia fábrica: `scripts/test-factory.sh` (tests-lock y gate) y `python3 -m unittest discover -s .claude/hooks` (guardián de roles). Si añades o cambias un subagente, **reinicia la sesión** de Claude Code: los carga al arrancar.

## 6. Métricas

`docs/stories/METRICS.md`: por historia, rondas de rojo/verde/mutación, mutation score de lo cambiado, mutantes aceptados, veredicto. Qué mirar: un rol que nunca cambia un resultado sobra; una fase con muchas rondas pide mejores criterios, mejor prompt o una regla de hook; el coste (tokens y tiempo) por historia decide si se justifica un rol nuevo.

## 7. Limitaciones conocidas

- Los agentes y las barreras de hook no se pueden probar de extremo a extremo sin gastar tokens: se validan con la primera historia piloto y con los tests de `guard.py` y `tests-lock.sh`.
- El nombre del campo que identifica al subagente en los hooks (`agent_type`) y la sintaxis de `hooks` en el frontmatter dependen de la versión de Claude Code; si cambian, ajustar `guard.py` y los agentes.
- La mutación solo cubre lógica en `lib`/`api`/`hooks` (frontend), `src` unitario (backend) y scraper; UI y acceso a Mongo se vigilan con tests de integración y con el verificador.
- Un humano sigue siendo necesario para aprobar historias (`propuesta → lista`) y revisar el resultado antes de hacer commit.
