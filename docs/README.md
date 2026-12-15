# Documentación de Café Cantante

Estos documentos describen el **estado actual** del proyecto y se actualizan en cada desarrollo.

| Documento | Contenido |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Visión general, componentes, flujos, decisiones de diseño, TDD y cómo ejecutar todo |
| [DATA_MODEL.md](DATA_MODEL.md) | Modelo de datos: dataset JSON, colecciones MongoDB, índices, calidad de datos y guía para análisis |
| [BRAND.md](BRAND.md) | Concepto de marca, investigación tipográfica, paleta, logotipo y criterios móvil/accesibilidad |
| [DEPENDENCIES.md](DEPENDENCIES.md) | Matrices de dependencias: entre componentes, entre módulos y paquetes/imágenes externos |
| [FACTORY.md](FACTORY.md) | Fábrica spec-driven de agentes: roles, flujo, barreras (hooks, tests congelados, mutación), puerta `gate.sh` y métricas |
| [stories/](stories/BACKLOG.md) | Historias de usuario (`US-NNN`), backlog y métricas de la fábrica |
| [../CHANGELOG.md](../CHANGELOG.md) | Registro de cambios (changeset) por versión |

## Regla de mantenimiento

Todo desarrollo (feature, fix, refactor) que cambie comportamiento, modelo o dependencias debe, **en el mismo cambio**:

1. Añadir una entrada en `CHANGELOG.md` (sección `[Sin publicar]`).
2. Actualizar `DATA_MODEL.md` si toca el dataset, colecciones o índices.
3. Actualizar `DEPENDENCIES.md` si añade/quita un paquete, imagen o dependencia entre módulos.
4. Actualizar `ARCHITECTURE.md` si cambia un componente, un flujo o una decisión de diseño.

Se trabaja con **TDD**: primero el test que falla, después el código (ver [ARCHITECTURE.md](ARCHITECTURE.md#tdd-y-pruebas)).
