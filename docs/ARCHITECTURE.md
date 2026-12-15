# Arquitectura

> Última actualización: 2026-12-09 · versión 0.3.0

## 1. Qué es

**Café Cantante** es una web de letras de flamenco. Los datos salen de la colección pública
<https://www.canteytoque.es/letrastodas.htm>, se normalizan a un **dataset JSON** versionado en el repo y se
cargan en **MongoDB**, desde donde una **API REST** los sirve a un **frontend web** (y, en el futuro, a una app).
La base de datos también está pensada para **análisis** posteriores (ver [DATA_MODEL.md](DATA_MODEL.md#guía-para-análisis)).

## 2. Vista de componentes

```mermaid
flowchart LR
    SRC[(canteytoque.es<br/>letrastodas.htm)]
    SCR[Scraper<br/>scraper/]
    DS[/data/flamenco-dataset.json/]
    DB[(MongoDB 7<br/>contenedor db)]
    BE[Backend API<br/>Express + TS<br/>contenedor backend]
    FE[Frontend web<br/>React + Vite<br/>contenedor frontend]
    APP[App móvil<br/>futuro]
    AN[Análisis<br/>futuro]

    SRC -- HTTP GET --> SCR
    SCR -- escribe --> DS
    DS -- lee y carga<br/>(seed) --> BE
    BE -- lee/escribe --> DB
    FE -- REST/JSON --> BE
    APP -. REST/JSON .-> BE
    AN -. lee directamente .-> DB
```

| Componente | Carpeta | Tecnología | Responsabilidad |
|---|---|---|---|
| Scraper | [scraper/](../scraper) | Node 22, TypeScript, cheerio | Descarga y parsea la página; produce el dataset normalizado. Sin base de datos. |
| Dataset | [data/](../data) | JSON | Contrato entre scraper y backend. Versionado en git (≈5 MB). |
| Backend | [backend/](../backend) | Express 5, TypeScript, driver `mongodb`, zod | API REST, carga (seed) del dataset en Mongo, documentación OpenAPI. |
| Base de datos | contenedor `db` | MongoDB 7 | Persistencia. Volumen `mongo_data`. |
| Frontend | [frontend/](../frontend) | React 19, Vite 7, Tailwind 3, React Router 7 | UI web *mobile-first* (ver §4b y [BRAND.md](BRAND.md)). |

### Decisión: scraper desacoplado de la base de datos

El scraper **no** escribe en Mongo; escribe un fichero. Ventajas: es una función pura (HTML → dataset), testeable
sin infraestructura; el dataset se puede revisar y versionar en git; la carga en BD es reproducible e idempotente;
y el mismo fichero sirve para análisis sin necesitar la BD.

## 3. Flujos

### 3.1 Obtención de datos (manual, bajo demanda)

```
scripts/node-in-docker.sh scraper npm run scrape        # descarga la web y regenera data/flamenco-dataset.json
scripts/node-in-docker.sh scraper npx tsx src/cli.ts --from-file página.htm   # desde un HTML ya descargado
```

`parsePage` (HTML → secciones/álbumes/canciones/estrofas) → `buildDataset` (normaliza artistas, palos, ids,
métricas) → `cli` escribe el JSON. Es **determinista**: mismo HTML y misma fecha ⇒ mismo dataset.

### 3.2 Carga en MongoDB (seed)

- **Automática**: el backend, al arrancar con la colección `lyrics` vacía y `SEED_ON_START=true`, valida el dataset y lo carga.
  Así el stack son exactamente 3 contenedores.
- **Forzada**: `npm run seed` en `backend/` recarga todo.
- El seed es **idempotente** (upsert por `_id`) y **elimina** lo que ya no está en el fichero: el dataset es la fuente de verdad.
- Antes de cargar, `parseDataset` valida forma (zod), versión de esquema y **referencias cruzadas**; si algo está
  inconsistente no se toca la base.

### 3.3 Lectura (API)

`HTTP → app.ts (rutas + validación zod de query) → Catalog (interfaz) → MongoCatalog → MongoDB`.

La capa HTTP depende de la **interfaz `Catalog`** ([backend/src/catalog/types.ts](../backend/src/catalog/types.ts)),
no de Mongo: se prueba con un catálogo falso y se podría cambiar el almacenamiento sin tocar las rutas.

## 4. API REST

Base: `http://localhost:3000` · Swagger UI: `/api-docs` · OpenAPI JSON: `/api-docs.json`

| Método y ruta | Descripción |
|---|---|
| `GET /health` | Estado del servicio |
| `GET /api/lyrics?q=&palo=&artist=&album=&page=&limit=` | Búsqueda/listado paginado. `q` busca en título y letra (sin tildes, con raíces del español). `palo`, `artist`, `album` son **slugs**. |
| `GET /api/lyrics/featured` | **Letra del día**: determinista por fecha UTC (misma letra todo el día para todos) |
| `GET /api/lyrics/random?palo=` | Letra aleatoria (opcionalmente de un palo) |
| `GET /api/lyrics/:id` | Letra completa (estrofas, notas, relaciones resueltas) |
| `GET /api/search?q=` | Búsqueda unificada para autocompletar: hasta 5 artistas, palos y letras (`q` ≥ 2 caracteres) |
| `GET /api/artists?q=&sort=name\|songs` · `GET /api/artists/:slug` | Artistas con nº de letras y `palos` (recuento por palo; `sort=songs` = más populares); detalle con sus álbumes |
| `GET /api/albums?q=&artist=` · `GET /api/albums/:slug` | Álbumes; detalle con canciones ordenadas |
| `GET /api/palos?minSongs=` · `GET /api/palos/:slug` | Palos con nº de letras (sin paginar; `minSongs` oculta las variantes con pocas letras) |
| `GET /api/stats` | Totales y top 10 de palos |

Convenciones: respuestas paginadas `{ data, meta: { total, page, limit, totalPages } }`; `page ≥ 1`, `1 ≤ limit ≤ 100`
(por defecto 1 y 20); parámetros inválidos → `400` con `details`; no encontrado → `404 { error }`; fallo interno →
`500` sin filtrar detalles. Es una API **JSON sin estado y agnóstica del cliente**, pensada para que web y app móvil
la consuman por igual.

## 4b. Frontend

Mobile-first (probado a 390 px y 1280 px). SPA con React Router; sin estado global: cada página pide lo que necesita con dos hooks
propios, `useApi` (carga con cancelación de respuestas obsoletas y reintento) y `useInfinite` (paginación «Cargar más»).
El estado de filtros vive en la **URL** (`/letras?q=…&palo=…`, `/artistas?sort=songs`), así que todo es enlazable y compartible.

| Ruta | Página | Datos |
|---|---|---|
| `/` | Portada: buscador con sugerencias, letra del día (+ «Otra letra»), palos, artistas destacados, cifras | `featured`, `random`, `search`, `palos`, `artists?sort=songs`, `stats` |
| `/letras` | Explorar/buscar con filtro por palo y «Cargar más» | `lyrics`, `palos` |
| `/letras/:id` | Lectura: estrofas, copiar/compartir, tamaño de texto, más del mismo artista | `lyrics/:id`, `lyrics?artist=` |
| `/artistas` · `/artistas/:slug` | Listado (A–Z / más letras / búsqueda) y ficha con álbumes y letras | `artists`, `artists/:slug`, `lyrics?artist=` |
| `/discos` | Listado de discos, búsqueda por título | `albums` |
| `/discos/:slug` | Pistas del disco | `albums/:slug` |
| `/palos` | Todos los palos (principales o todas las variantes) | `palos` |

Estructura de [frontend/src/](../frontend/src): `api/` (cliente tipado y tipos), `hooks/`, `lib/` (formato, color por palo),
`components/` (Layout, SearchBox, LyricCard, Logo…), `pages/`, `test/`.

**Acceso desde el móvil:** el cliente llama a `/api` en su propio origen y Vite lo reenvía al backend (`API_PROXY_TARGET`,
en Docker `http://backend:3000`). Abre `http://<IP-del-equipo>:5173` desde el móvil (misma wifi); no hay URL del backend que configurar.
El código fuente del frontend está montado como volumen en el contenedor, así que los cambios se ven al instante.

## 5. Despliegue local (Docker)

`docker-compose.yml` define **3 servicios** (+ 1 de pruebas bajo perfil):

| Servicio | Imagen | Puerto host (variable) | Notas |
|---|---|---|---|
| `db` | `mongo:7` | 27017 (`MONGO_PORT`) | Volumen `mongo_data`; healthcheck con `mongosh ping` |
| `backend` | build `backend/` (`prod`) | 3000 (`BACKEND_PORT`) | Espera a `db` sano; monta `./data` en solo lectura en `/data` |
| `frontend` | build `frontend/` | 5173 (`FRONTEND_PORT`) | Servidor de desarrollo Vite con proxy `/api` → `backend`; monta `src/` y `public/` |
| `backend-test` | build `backend/` (`dev`) | — | Solo con `--profile test`; ejecuta unit + integración contra `db` |

```bash
docker compose up --build                     # levanta db + backend + frontend
BACKEND_PORT=3100 FRONTEND_PORT=5273 docker compose up -d --build   # si 3000/5173 están ocupados
```

Variables del backend: `PORT`, `MONGO_URL`, `MONGO_DB`, `DATASET_PATH`, `SEED_ON_START`, `CORS_ORIGIN`
(ver [backend/src/config.ts](../backend/src/config.ts)).

> **Nota de entorno de desarrollo:** el Node local de esta máquina puede fallar (falta `libsimdjson`). Por eso
> existe `scripts/node-in-docker.sh <carpeta> <comando>`, que ejecuta cualquier comando npm en un contenedor
> Node 22 con `node_modules` en un volumen Docker (sin mezclar binarios macOS/Linux).

## 5b. Despliegue en producción (Render + Atlas)

```
GitHub (push a main) → CI (.github/workflows/ci.yml) ─ verde ─▶ Render despliega (autoDeployTrigger: checksPass)
Navegador → cafe-cantante-web (Static Site) ── /api/* rewrite ──▶ cafe-cantante-api (Docker, etapa `prod`) ──▶ MongoDB Atlas (M0)
```

- Infraestructura como código: [render.yaml](../render.yaml) (Blueprint). `MONGO_URL` es `sync: false`: se pega en el panel de Render, nunca en git.
- El frontend es estático (`npm run build` → `dist`) y Render reenvía `/api/*` al backend, así el cliente sigue llamando al mismo origen que en local.
- Backend con `SEED_ON_START=false`: los datos viven en Atlas y se cargan a mano con `npm run seed` (ver CHANGELOG).
- Credenciales locales en `.env.atlas*` (ignorados por git y Docker). Usuario de Atlas de la API: `cafcan-be`; la contraseña va URL-encoded en la cadena.
- Plan gratuito: el backend se duerme a los 15 min sin tráfico (arranque en frío de 30-60 s). Atlas debe permitir `0.0.0.0/0` (Render free no tiene IP fija).

## 6. TDD y pruebas

Flujo: **rojo → verde → refactor**. Cada comportamiento nuevo empieza por un test que falla.

| Paquete | Comando | Qué prueba | Requiere |
|---|---|---|---|
| scraper | `scripts/node-in-docker.sh scraper npm test` | slugs, títulos, palos, parser de la página y construcción del dataset (con un HTML de muestra en `test/fixtures`) | Docker |
| backend (unit) | `scripts/node-in-docker.sh backend npm test` | validación/transformación del dataset y todas las rutas HTTP con catálogo falso | Docker |
| frontend | `scripts/node-in-docker.sh frontend npx vitest run` | cliente API, hooks, buscador, layout y todas las páginas con la API simulada (Testing Library) | Docker |
| backend (integración) | `docker compose --profile test run --rm --build backend-test` | seed e índices, y `MongoCatalog` (búsqueda, filtros, agregaciones) contra Mongo real | `db` |

Estado a 2026-12-09: scraper 115 tests, backend 70 (34 unit + 36 integración) y frontend 54, todos en verde; `tsc`, `eslint` y `vite build` limpios.

## 7. Preparado para el futuro

- **Análisis**: la colección `lyrics` es autocontenida y desnormalizada (texto + artista + palo + álbum + métricas),
  con `_id` estable. Se puede consumir con agregaciones Mongo, `mongoexport` o directamente desde
  `data/flamenco-dataset.json` (pandas, notebooks). Ver [DATA_MODEL.md](DATA_MODEL.md#guía-para-análisis).
- **App móvil**: el backend es una API REST pura, con CORS configurable y OpenAPI; el cliente web no tiene lógica
  de negocio que replicar. Si la app necesita autenticación, favoritos u offline, se añadirá como módulo nuevo.
- **Reevaluación de scraping**: al cambiar la web de origen basta regenerar el dataset y relanzar `npm run seed`.

## 8. Limitaciones conocidas / deuda

1. **Resolución de artistas**: hecha para las variantes y dúos detectados (ver [DATA_MODEL.md §4](DATA_MODEL.md#4-calidad-de-datos-y-limpieza));
   las tablas son manuales y específicas de la fuente, así que un nombre nuevo o ambiguo puede quedar sin unificar.
2. **Palos sin jerarquía**: 362 palos, muchos son subpalos o variantes locales («Soleá de Utrera»). Pendiente modelar palo → subpalo.
3. **Faltan datos de origen**: 513 canciones sin palo y ~500 sin artista (la web no siempre los indica).
4. **Álbumes sin metadatos** (año/discográfica) salvo el año de las colecciones "obra completa" (33 de 318).
5. El frontend corre en modo desarrollo (Vite) dentro de Docker; falta una imagen de producción (build estático + servidor) y tests end-to-end.
   Sin modo oscuro ni PWA completa (hay `manifest`, pero no *service worker*/offline).
6. El dataset y las letras son contenido de un tercero (canteytoque.es): revisar licencia/atribución antes de publicar.
