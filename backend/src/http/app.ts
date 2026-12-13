import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { ZodError } from 'zod';
import type { Catalog, Page } from '../catalog/types.js';
import { openapi } from './openapi.js';
import { albumQuery, artistQuery, defined, lyricQuery, paloQuery, randomQuery, searchQuery } from './query.js';

export interface AppOptions {
  catalog: Catalog;
  corsOrigin?: string;
  /** Reloj inyectable (letra del día). */
  now?: () => Date;
  /** Silencia el log de peticiones (tests). */
  quiet?: boolean;
}

const paged = <T>({ items, total }: Page<T>, page: number, limit: number) => ({
  data: items,
  meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
});

export function createApp({ catalog, corsOrigin = '*', quiet = true, now = () => new Date() }: AppOptions) {
  const app = express();

  // Swagger UI necesita scripts inline: CSP relajada solo en /api-docs.
  app.get('/api-docs.json', (_req, res) => { res.json(openapi); });
  app.use('/api-docs', helmet({ contentSecurityPolicy: false }), swaggerUi.serve, swaggerUi.setup(openapi));

  app.use(helmet());
  app.use(cors({ origin: corsOrigin }));
  if (!quiet) app.use(morgan('dev'));

  app.get('/health', (_req, res) => { res.json({ status: 'ok', timestamp: new Date().toISOString() }); });

  const notFound = (what: string) => (res: Response) => res.status(404).json({ error: `${what} not found` });

  app.get('/api/lyrics', async (req, res) => {
    const f = defined(lyricQuery.parse(req.query));
    res.json(paged(await catalog.listLyrics(f), f.page, f.limit));
  });
  // Antes de /:id para que "featured" y "random" no se interpreten como ids.
  app.get('/api/lyrics/featured', async (_req, res) => {
    const lyric = await catalog.pickLyric({ seed: now().toISOString().slice(0, 10) });
    return lyric ? res.json(lyric) : notFound('Lyric')(res);
  });
  app.get('/api/lyrics/random', async (req, res) => {
    const lyric = await catalog.pickLyric(defined(randomQuery.parse(req.query)));
    return lyric ? res.json(lyric) : notFound('Lyric')(res);
  });
  app.get('/api/lyrics/:id', async (req, res) => {
    const lyric = await catalog.getLyric(req.params.id);
    return lyric ? res.json(lyric) : notFound('Lyric')(res);
  });

  app.get('/api/artists', async (req, res) => {
    const f = defined(artistQuery.parse(req.query));
    res.json(paged(await catalog.listArtists(f), f.page, f.limit));
  });
  app.get('/api/artists/:slug', async (req, res) => {
    const artist = await catalog.getArtist(req.params.slug);
    return artist ? res.json(artist) : notFound('Artist')(res);
  });

  app.get('/api/albums', async (req, res) => {
    const f = defined(albumQuery.parse(req.query));
    res.json(paged(await catalog.listAlbums(f), f.page, f.limit));
  });
  app.get('/api/albums/:slug', async (req, res) => {
    const album = await catalog.getAlbum(req.params.slug);
    return album ? res.json(album) : notFound('Album')(res);
  });

  app.get('/api/palos', async (req, res) => {
    res.json({ data: await catalog.listPalos(defined(paloQuery.parse(req.query))) });
  });
  app.get('/api/search', async (req, res) => { res.json(await catalog.search(searchQuery.parse(req.query).q)); });
  app.get('/api/palos/:slug', async (req, res) => {
    const palo = await catalog.getPalo(req.params.slug);
    return palo ? res.json(palo) : notFound('Palo')(res);
  });

  app.get('/api/stats', async (_req, res) => { res.json(await catalog.stats()); });

  app.use((_req, res) => { res.status(404).json({ error: 'Not found' }); });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      return res.status(400).json({ error: 'Invalid query parameters', details: err.issues.map(i => ({ path: i.path.join('.'), message: i.message })) });
    }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
