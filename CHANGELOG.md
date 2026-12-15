# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versionado semántico.
Cada desarrollo añade su entrada en **[Sin publicar]**; al cerrar una versión se mueve a su sección.

## [Sin publicar]

### Añadido (operaciones)
- **MongoDB Atlas (M0)**: el dataset se ha cargado en el cluster con `npm run seed` (285 artistas, 318 álbumes, 362 palos, 3 378 canciones y letras; índices creados).
  Credenciales en `.env.atlas` (ignorado por git y Docker); uso: `set -a; . ./.env.atlas; set +a; DOCKER_EXTRA="-e MONGO_URL -e MONGO_DB -e DATASET_PATH=/work/data/flamenco-dataset.json" scripts/node-in-docker.sh backend npm run seed`.
- **CI/CD**: `.github/workflows/ci.yml` (tests, tipos, lint y build de scraper, backend y frontend en cada PR y push a `main`) y `render.yaml` (Blueprint de Render:
  API Docker + sitio estático con rewrite `/api/*`, despliegue solo si el CI pasa). Ver `docs/ARCHITECTURE.md` §5b.
- Usuario de Atlas dedicado a la API (`cafcan-be`) en `.env.atlas.production` (ignorado por git).
- **MCP de MongoDB** (`mongodb-mcp-server`, solo lectura) registrado en el scope local de Claude Code, sin credenciales en el repo.

### Añadido (fábrica spec-driven)
- **Fábrica de agentes** ([docs/FACTORY.md](docs/FACTORY.md)): subagentes en `.claude/agents/` (`product-owner`, `architect`, `designer`, `qa-test-writer`, `developer`, `verifier`),
  skills `/story`, `/factory` y `/tdd` en `.claude/skills/`, historias en `docs/stories/` (plantilla, backlog y métricas).
- **Barreras**: hook `.claude/hooks/guard.py` (cada rol solo escribe en su carril; el developer no toca tests; nadie edita la fábrica salvo el humano), con 16 tests;
  `scripts/tests-lock.sh` (congela y verifica los tests tras la fase roja) y `scripts/gate.sh` (tests, tipos, lint, tests intactos y mutación); `scripts/test-factory.sh` con sus tests.
- **Mutación**: StrykerJS + `@stryker-mutator/vitest-runner` en backend, frontend y scraper (`stryker.config.json`, `backend/vitest.mutation.config.ts`),
  imagen local `cafe-node-factory` (`scripts/node.Dockerfile`: `node:22-slim` + `procps`); `scripts/node-in-docker.sh` admite `NODE_IMAGE`.
- Línea base de mutación (ejecución completa): scraper 75 %, frontend 78 %, backend 53 %; umbrales `break` 70 / 70 / 50 (solo suben).
- `.gitignore` y `.dockerignore`: `.factory/`, `.stryker-tmp/`, `reports/`.

### Corregido
- El desplegable del buscador de la portada se cortaba (la cabecera tenía `overflow-hidden`) y heredaba el texto crema de la cabecera oscura (sugerencias ilegibles);
  ahora la cabecera no recorta, queda por encima del resto y el desplegable y el botón de borrar fijan su color. Se oculta la «x» nativa duplicada del `type=search`.

### Cambiado (portada, tercera vuelta)
- `HeroArch` pasa a ser un **arco polilobulado** (referencia: arcos del Alcázar de Sevilla) en albero, abierto sobre una **lacería de estrellas de ocho puntas**
  inspirada en el alicatado del Patio de las Doncellas. Se genera por código (lóbulos calculados sobre el contorno; `<pattern>` SVG), sin imágenes.
- Cabecera de inicio más fina: menos relleno vertical, título y arco más pequeños.

### Cambiado (portada, segunda vuelta)
- Cabecera de inicio rediseñada: un solo bloque oscuro con título, buscador y palos a la izquierda y, a la derecha, `HeroArch` (arco de herradura con el icono dentro,
  sombra dura en albero y dos arcos concéntricos). Se eliminan la franja roja de `cabecera.svg` y `MolinilloPattern` (mezclaban dos colores y dos formas).
  En móvil el arco va encima del título; corregido el desbordamiento horizontal de la rejilla.

### Añadido (nueva imagen de marca)
- Icono de marca (`frontend/public/brand/icono.svg`) como símbolo del logo, cabecera ilustrada (`brand/cabecera.svg`) en la portada y nuevo favicon sobre fondo clavel.
- `MolinilloPattern`: azulejo extraído del fondo del icono, junto al buscador de la portada (sustituye a los arcos de herradura, `ArchPattern`, eliminado).

### Cambiado (marca)
- Logo: «Café» y «Cantante» más juntos (interlineado compacto).
- `cabecera.svg`: la copia de la web recorta el lienzo a 1900×1000 y alarga los filetes, porque el archivo original solo dibujaba hasta x≈1900 de 3600.

### Añadido (formas de palo y discos)
- **Formas de palo**: cada familia de palos tiene una forma SVG propia (18: herradura, estrella de 8, rombo, flor, cuadrado, hexágono, sol, gota, escudo,
  triángulo, octógono, cruz, luna, trébol, pentágono, estrella de 6, pastilla y círculo para «otros»). `frontend/src/lib/palo-shapes.ts` resuelve la familia por el slug.
- **Avatar de artista**: sustituye a la «lápida»; las iniciales van dentro de la forma del palo que más canta el artista (`ArtistAvatar`, `dominantFamily`).
- API: `GET /api/artists` y `/api/artists/:slug` devuelven `palos: [{slug,count}]` (recuento por palo, de mayor a menor).
- **Página `/discos`** (listado paginado con búsqueda por título); el detalle pasa de `/albumes/:slug` a `/discos/:slug`. «Discos» en la navegación (5 entradas).
- Formas en insignias de palo, baldosas de palo (Inicio y Palos) y cinta de palos.

### Cambiado (portada y datos)
- **Portada simplificada**: título «Letras de flamenco», buscador y palos; se eliminan la letra del día, «Letras con duende» y el texto promocional.
  El endpoint `/api/lyrics/featured` se conserva aunque la web ya no lo use. Textos del pie, error y cabecera de Palos más sobrios.
- **Datos**: «Terremoto», «Terremoto de Jerez» y «Fernando Terremoto» se unifican (286 → **285 artistas**). Joselero y Agujetas se mantienen como estaban.
- Tests: frontend 125, backend 73.

### Cambiado
- **Portada**: la cabecera de lunares se sustituye por arcos de herradura concéntricos en línea fina sobre fondo oscuro, que desembocan en el símbolo
  de la marca; se elimina también el volante entre secciones. Motivo: los lunares caían en tópicos (ver `docs/BRAND.md`).
- **Dataset** regenerado tras la limpieza de datos: 335 → **286 artistas**, 425 → **362 palos** (mismas 3 378 letras).

### Añadido
- `scraper/src/artists.ts`: resolución de entidades de artista (variantes → nombre canónico, dúos divididos, descarte de cadenas que no son artistas).
- Palos: más alias (singular/plural, «bulería por soleá»…), detección de personas entre paréntesis, `varios` ignorado.
- Tests del scraper: 72 → 115.

### Corregido
- «Manolo Caracol» (y otros artistas con vocabulario de palo en el nombre) se clasificaba como palo.
- Artistas como «Fandangos naturales», «De Granada a La Unión» o «Evolución del cante» (títulos de disco/palos) ya no aparecen como artistas.

### Pendiente
- Palos y subpalos (jerarquía), acordado para más adelante.

## [0.3.0] — 2026-12-09

Frontend completo, mobile-first y con identidad de marca; nuevos endpoints para alimentarlo.

### Añadido
- **Frontend** (`frontend/`): portada, explorar/buscar letras, lectura de letra, artistas (+ ficha), álbum, palos y 404.
  Buscador con sugerencias, letra del día con «Otra letra», filtros en la URL, «Cargar más», copiar/compartir letra y tamaño de texto.
- **Marca** ([docs/BRAND.md](docs/BRAND.md)): paleta feria/albero/azulejo/nazareno, tipografías Abril Fatface + Bricolage Grotesque + Fraunces
  (autoalojadas), logotipo (arco de herradura), lunares, lacería, volante y cinta de palos. Investigación sobre cartelería de Bienal, Semana Santa y Feria.
- **Móvil**: barra de pestañas inferior, objetivos táctiles ≥ 44 px, safe-area, `theme-color`, `manifest.webmanifest`; proxy `/api` de Vite para abrir la web desde el móvil por IP sin configurar el backend.
- **API**: `GET /api/lyrics/featured`, `GET /api/lyrics/random`, `GET /api/search`, `sort=songs` en `/api/artists` y `minSongs` en `/api/palos`.
- **Tests** del frontend (54): cliente API, hooks, buscador, layout y todas las páginas. Backend: 70 (+21).

### Cambiado
- `docker-compose.yml`: el frontend usa `API_PROXY_TARGET` (en lugar de `VITE_API_URL`), monta `src/` y `public/` y usa *polling* de ficheros.
- Dockerfile del frontend: Node 22.

### Eliminado
- Plantilla anterior del frontend (Navbar, Home, CSS y assets de Vite/React).

## [0.2.0] — 2026-12-09

Migración a MongoDB, scraper desacoplado y dataset versionado. Se trabaja con TDD a partir de aquí.

### Añadido
- **Dataset** `data/flamenco-dataset.json` (schemaVersion 1): 335 artistas, 318 álbumes, 425 palos, 3 378 canciones con letra.
- **Scraper** reescrito (`scraper/`): parser puro y testeado (HTML → secciones/álbumes/canciones/estrofas), normalización de
  artistas y palos, ids deterministas, métricas por letra (estrofas, versos, palabras). Soporta `--from-file`.
- **Entidad Album** y separación **Song / Lyric** en el modelo (antes solo Artist, Palo, Lyric).
- **Backend** sobre MongoDB (driver oficial): interfaz `Catalog`, `MongoCatalog`, seed idempotente con validación de
  referencias, índices (texto en español, palo, artista, álbum), carga automática en el primer arranque.
- Endpoints nuevos: `/api/albums`, `/api/albums/:slug`, `/api/palos/:slug`, `/api/stats`, `/api-docs.json`.
- **Docker**: 3 contenedores (`db` Mongo 7, `backend`, `frontend`) + `backend-test` (perfil `test`); puertos configurables por variables.
- `scripts/node-in-docker.sh` para ejecutar npm sin depender del Node local.
- **Tests**: scraper 72, backend 49 (unit + integración con Mongo real).
- **Documentación**: `docs/` (arquitectura, modelo de datos, matriz de dependencias) y este changelog.

### Cambiado
- Búsqueda de letras: `q` busca por texto completo (título + letra, español, sin tildes); filtros `palo`/`artist`/`album` ahora por **slug**
  (antes `palo` era un nombre "contiene").
- Respuesta de `/api/lyrics`: ahora incluye `artists[]`, `palo`, `album`, `preview` (primera estrofa) y métricas; `id` es un slug estable
  (antes UUID de Postgres).
- `docker-compose.yml` y Dockerfiles: contexto por paquete (`backend/`, `frontend/`) en lugar de la raíz.
- Imágenes base Node 20-alpine → Node 22-slim.

### Corregido
- El scraper antiguo guardaba como "artistas" las cabeceras de álbum, como "palos" fragmentos de título y dejaba fuera
  ~2/3 de las canciones (títulos sin número); además `slugify` borraba las letras con tilde.
- Swagger UI se sirve con CSP relajada solo en `/api-docs` (helmet por defecto bloquea sus scripts inline).

### Eliminado
- PostgreSQL, Prisma (`prisma/`, `verify_db.ts`) y `package.json`/`tsconfig.json` de la raíz; rutas Express antiguas basadas en Prisma.

### Pendiente / siguiente
- Frontend: rediseño y consumo de la API (con tests).
- Resolución de entidades de artista y jerarquía de palos (ver `docs/ARCHITECTURE.md` §8).
- Revisar licencia/atribución del contenido de canteytoque.es antes de publicar.

## [0.1.0] — 2026-01-01
- Proyecto inicial: scraper con Prisma/PostgreSQL, API Express (`/api/lyrics`, `/api/artists`, `/api/palos`), frontend React con portada y navbar, Docker Compose.
