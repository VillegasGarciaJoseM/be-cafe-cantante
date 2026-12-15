# Café Cantante — letras de flamenco

Web de letras de flamenco (letras, artistas, álbumes y palos). Los datos se obtienen de
[canteytoque.es](https://www.canteytoque.es/letrastodas.htm), se normalizan a un dataset JSON y se sirven desde
**MongoDB** mediante una API REST. Pensado para crecer hacia análisis de datos y una app móvil.

| | |
|---|---|
| Frontend | React 19, Vite, Tailwind |
| Backend | Node 22, Express 5, TypeScript, MongoDB (driver oficial), zod, OpenAPI |
| Datos | MongoDB 7 · dataset en [data/flamenco-dataset.json](data/flamenco-dataset.json) |
| Scraper | Node 22, TypeScript, cheerio |
| DevOps | Docker Compose: 3 contenedores (`db`, `backend`, `frontend`) |

## Arranque rápido

```bash
docker compose up --build
```

- Frontend: <http://localhost:5173>
- API: <http://localhost:3000> · Swagger: <http://localhost:3000/api-docs>

En el primer arranque el backend carga el dataset en Mongo automáticamente. Si 3000/5173 están ocupados:
`BACKEND_PORT=3100 FRONTEND_PORT=5273 docker compose up --build`.

### Verlo en el móvil

Con el stack levantado y el móvil en la **misma wifi**, abre `http://<IP-de-tu-equipo>:5173` (en macOS: `ipconfig getifaddr en0`).
El frontend reenvía `/api` al backend, no hace falta configurar nada más.

## Regenerar los datos

```bash
scripts/node-in-docker.sh scraper npm run scrape      # descarga la web -> data/flamenco-dataset.json
docker compose run --rm backend npm run seed          # recarga Mongo (o borra el volumen y reinicia)
```

## Tests (TDD)

```bash
scripts/node-in-docker.sh scraper npm test                       # scraper
scripts/node-in-docker.sh frontend npx vitest run                # frontend
scripts/node-in-docker.sh backend npm test                       # backend, unitarios
docker compose --profile test run --rm --build backend-test      # backend, unitarios + integración con Mongo
```

> `scripts/node-in-docker.sh` ejecuta npm en un contenedor Node 22 (útil si el Node local no funciona).

## Documentación

Ver [docs/](docs/README.md): [arquitectura](docs/ARCHITECTURE.md) · [modelo de datos](docs/DATA_MODEL.md) ·
[marca y diseño](docs/BRAND.md) · [matriz de dependencias](docs/DEPENDENCIES.md) · [fábrica de agentes](docs/FACTORY.md) · [changelog](CHANGELOG.md).

## Estructura

```
scraper/    HTML de canteytoque.es -> dataset JSON normalizado
data/       flamenco-dataset.json (contrato scraper ↔ backend)
backend/    API REST + seed a MongoDB
frontend/   UI web (React)
docs/       documentación viva (+ docs/stories: historias de la fábrica)
scripts/    utilidades de desarrollo y puerta de calidad (gate.sh, tests-lock.sh)
.claude/    fábrica de agentes: subagentes, skills y hooks
```

## Diseño visual

Ver [docs/BRAND.md](docs/BRAND.md): clavel, albero, cal, azulejo y nazareno; Abril Fatface + Bricolage Grotesque + Fraunces.
