# Matriz de dependencias

> Última actualización: 2026-12-09

Leer como: **la fila depende de la columna**. `R` = lee, `W` = escribe, `H` = llamada HTTP, `i` = importa/usa en código.

## 1. Entre componentes

| ↓ depende de → | canteytoque.es | dataset JSON | MongoDB | Backend | Scraper |
|---|:-:|:-:|:-:|:-:|:-:|
| **Scraper** | H | W | — | — | — |
| **Backend** | — | R (seed) | R/W | — | — |
| **Frontend** | — | — | — | H (REST, vía proxy de Vite en desarrollo) | — |
| **App móvil** (futuro) | — | — | — | H (REST) | — |
| **Análisis** (futuro) | — | R | R | — | — |

El frontend **no** conoce Mongo ni el dataset; el backend **no** conoce el scraper (solo el contrato del dataset).

## 2. Entre módulos

### Scraper (`scraper/src`)

| Módulo ↓ \ usa → | slug | text | titles | palos | parse-page | build-dataset | types |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| `slug.ts` | | | | | | | |
| `text.ts` | | | | | | | |
| `titles.ts` | | i | | | | | |
| `palos.ts` | i | i | | | | | |
| `parse-page.ts` | | i | i | | | | |
| `build-dataset.ts` | i | | i | i | i | | i |
| `cli.ts` | | | | | | i | |

### Backend (`backend/src`)

| Módulo ↓ \ usa → | config | domain | slug | catalog/types | mongo-catalog | http/app | seed/* | db |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| `domain.ts` | | | | | | | | |
| `slug.ts` | | | | | | | | |
| `catalog/types.ts` | | | | | | | | |
| `catalog/mongo-catalog.ts` | | i | i | i | | | | |
| `http/app.ts` | | | | i | | | | |
| `http/query.ts`, `http/openapi.ts` | | | | | | | | |
| `seed/documents.ts` | | i | | | | | | |
| `seed/seed.ts` | | i | | | | | i (documents) | |
| `seed/cli.ts` | i | i | | | | | i (seed) | |
| `db.ts` | | | | | | | | |
| `server.ts` | i | i | | | i | i | i (seed) | i |

Regla de dependencias: `http/*` solo conoce la **interfaz** `catalog/types`, nunca `mongo-catalog` ni el driver. Solo
`server.ts` (raíz de composición) une las piezas.

## 3. Paquetes externos

### Scraper — [scraper/package.json](../scraper/package.json)

| Paquete | Rol |
|---|---|
| `cheerio` | Parseo del HTML laxo de la web (runtime) |
| `typescript`, `tsx`, `@types/node` | Compilación/ejecución TS (dev) |
| `vitest` | Tests (dev) |
| `@stryker-mutator/core`, `@stryker-mutator/vitest-runner` | Tests de mutación de la fábrica (dev); ver [FACTORY.md](FACTORY.md) |

(Se usa `fetch` nativo de Node 22; ya **no** se usa `axios`.)

### Backend — [backend/package.json](../backend/package.json)

| Paquete | Rol |
|---|---|
| `express` 5 | Servidor HTTP (rechazos async llegan al manejador de errores) |
| `mongodb` | Driver oficial de MongoDB (sin ODM) |
| `zod` | Validación de query params y del dataset |
| `helmet`, `cors`, `morgan` | Seguridad de cabeceras, CORS, log de peticiones |
| `swagger-ui-express` | UI de la documentación OpenAPI (la spec está en `http/openapi.ts`) |
| `vitest`, `supertest`, `tsx`, `typescript`, `@types/*` | Tests y herramientas (dev) |
| `@stryker-mutator/core`, `@stryker-mutator/vitest-runner` | Tests de mutación de la fábrica (dev) |

Eliminados respecto a 0.1.0: `@prisma/client`, `prisma`, `axios`, `cheerio`, `swagger-jsdoc`, `ts-node` (raíz).

### Frontend — [frontend/package.json](../frontend/package.json)

| Paquete | Rol |
|---|---|
| `react` 19, `react-dom`, `react-router-dom` 7 | UI y enrutado |
| `lucide-react` | Iconos |
| `@fontsource/abril-fatface`, `@fontsource-variable/bricolage-grotesque`, `@fontsource-variable/fraunces` | Tipografías autoalojadas (OFL), ver [BRAND.md](BRAND.md) |
| `vite` 7, `@vitejs/plugin-react` | Build y servidor de desarrollo (proxy `/api`) |
| `tailwindcss` 3, `postcss`, `autoprefixer` | Estilos |
| `vitest` 3, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom` 6 | Tests (dev) |
| `typescript`, `eslint` (+ plugins react-hooks/refresh) | Calidad (dev) |
| `@stryker-mutator/core`, `@stryker-mutator/vitest-runner` | Tests de mutación de la fábrica (dev) |

Sin librería de estado ni de *data fetching*: bastan los hooks propios `useApi`/`useInfinite`.

## 4. Infraestructura

| Pieza | Versión | Uso |
|---|---|---|
| Docker / Compose | Docker 29 | Orquestación de 3 servicios (+ `backend-test`) |
| `mongo` | 7 | Base de datos |
| `node` | 22-slim | Backend, frontend, scraper y herramientas |
| `cafe-node-factory` | `node:22-slim` + `procps` | Imagen local de la fábrica para StrykerJS (`scripts/node.Dockerfile`, se construye sola) |
| `python3` (host) | 3.x | Hook `.claude/hooks/guard.py` y sus tests (solo librería estándar) |
| `bash`, `shasum`/`sha256sum` (host) | — | `scripts/gate.sh`, `scripts/tests-lock.sh` |
