# Frontend — Café Cantante

React 19 + Vite 7 + Tailwind 3 + React Router 7. Mobile-first. Diseño y marca: [../docs/BRAND.md](../docs/BRAND.md) · arquitectura: [../docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md#4b-frontend).

```bash
# Desde la raíz (si el Node local no funciona, usa scripts/node-in-docker.sh frontend <cmd>)
docker compose up --build            # stack completo; web en http://localhost:5173
scripts/node-in-docker.sh frontend npx vitest run   # tests
scripts/node-in-docker.sh frontend "npx tsc -b && npx eslint ."
```

`/api` se reenvía al backend (`API_PROXY_TARGET`, por defecto `http://localhost:3000`). Mismo origen ⇒ funciona desde el móvil por IP.
