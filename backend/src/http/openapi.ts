const pagination = [
  { in: 'query', name: 'page', schema: { type: 'integer', minimum: 1, default: 1 } },
  { in: 'query', name: 'limit', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
];
const q = (description: string) => ({ in: 'query', name: 'q', schema: { type: 'string' }, description });
const pathParam = (name: string) => ({ in: 'path', name, required: true, schema: { type: 'string' } });
const ok = (description: string) => ({ 200: { description } });
const withErrors = (r: object) => ({ ...r, 400: { description: 'Parámetros inválidos' }, 500: { description: 'Error interno' } });
const detail = (description: string) => withErrors({ ...ok(description), 404: { description: 'No encontrado' } });

export const openapi = {
  openapi: '3.0.3',
  info: { title: 'Café Cantante API', version: '1.0.0', description: 'Letras de flamenco: letras, artistas, álbumes y palos.' },
  paths: {
    '/health': { get: { summary: 'Estado del servicio', responses: ok('OK') } },
    '/api/lyrics': {
      get: {
        summary: 'Listar/buscar letras', tags: ['Lyrics'],
        parameters: [
          q('Texto a buscar en título y letra (sin distinguir tildes ni mayúsculas)'),
          { in: 'query', name: 'palo', schema: { type: 'string' }, description: 'Slug del palo (p. ej. "bulerias")' },
          { in: 'query', name: 'artist', schema: { type: 'string' }, description: 'Slug del artista' },
          { in: 'query', name: 'album', schema: { type: 'string' }, description: 'Slug del álbum' },
          ...pagination,
        ],
        responses: withErrors(ok('Página de letras')),
      },
    },
    '/api/lyrics/featured': { get: { summary: 'Letra del día (determinista por fecha UTC)', tags: ['Lyrics'], responses: withErrors({ ...ok('Letra completa'), 404: { description: 'Sin letras' } }) } },
    '/api/lyrics/random': {
      get: {
        summary: 'Letra aleatoria', tags: ['Lyrics'],
        parameters: [{ in: 'query', name: 'palo', schema: { type: 'string' }, description: 'Slug del palo' }],
        responses: withErrors({ ...ok('Letra completa'), 404: { description: 'Sin letras' } }),
      },
    },
    '/api/search': {
      get: {
        summary: 'Búsqueda unificada (letras, artistas, palos) para autocompletar', tags: ['Search'],
        parameters: [{ in: 'query', name: 'q', required: true, schema: { type: 'string', minLength: 2 } }],
        responses: withErrors(ok('Hasta 5 resultados de cada tipo')),
      },
    },
    '/api/lyrics/{id}': { get: { summary: 'Detalle de una letra', tags: ['Lyrics'], parameters: [pathParam('id')], responses: detail('Letra completa') } },
    '/api/artists': { get: { summary: 'Listar artistas', tags: ['Artists'], parameters: [q('Filtra por nombre'), { in: 'query', name: 'sort', schema: { type: 'string', enum: ['name', 'songs'] }, description: 'Orden: alfabético o por nº de letras' }, ...pagination], responses: withErrors(ok('Página de artistas')) } },
    '/api/artists/{slug}': { get: { summary: 'Detalle de artista (con álbumes)', tags: ['Artists'], parameters: [pathParam('slug')], responses: detail('Artista') } },
    '/api/albums': {
      get: {
        summary: 'Listar álbumes', tags: ['Albums'],
        parameters: [q('Filtra por título'), { in: 'query', name: 'artist', schema: { type: 'string' } }, ...pagination],
        responses: withErrors(ok('Página de álbumes')),
      },
    },
    '/api/albums/{slug}': { get: { summary: 'Detalle de álbum (con canciones)', tags: ['Albums'], parameters: [pathParam('slug')], responses: detail('Álbum') } },
    '/api/palos': { get: { summary: 'Listar palos con nº de letras', tags: ['Palos'], parameters: [{ in: 'query', name: 'minSongs', schema: { type: 'integer', minimum: 0 }, description: 'Solo palos con al menos N letras' }], responses: withErrors(ok('Lista de palos')) } },
    '/api/palos/{slug}': { get: { summary: 'Detalle de palo', tags: ['Palos'], parameters: [pathParam('slug')], responses: detail('Palo') } },
    '/api/stats': { get: { summary: 'Totales del catálogo', tags: ['Stats'], responses: withErrors(ok('Estadísticas')) } },
  },
};
