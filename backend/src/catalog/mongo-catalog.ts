import type { Db, Filter } from 'mongodb';
import type { AlbumDoc, ArtistDoc, LyricDoc, PaloDoc, SongDoc } from '../domain.js';
import { escapeRegex, slugify } from '../slug.js';
import type {
  AlbumDetail, AlbumFilter, AlbumSummary, ArtistDetail, ArtistFilter, ArtistSummary, Catalog, LyricDetail,
  LyricFilter, LyricSummary, Page, PaloCount, PaloSummary, Ref, SearchResults, Stats,
} from './types.js';

/** FNV-1a de 32 bits: reparto uniforme y estable entre ejecuciones (para la letra del día). */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}

const COLLATION = { locale: 'es', strength: 1 } as const; // orden alfabético español, sin tildes ni mayúsculas

export class MongoCatalog implements Catalog {
  constructor(private readonly db: Db) {}

  private get artists() { return this.db.collection<ArtistDoc>('artists'); }
  private get albums() { return this.db.collection<AlbumDoc>('albums'); }
  private get palos() { return this.db.collection<PaloDoc>('palos'); }
  private get songs() { return this.db.collection<SongDoc>('songs'); }
  private get lyrics() { return this.db.collection<LyricDoc>('lyrics'); }

  // ---- lyrics -------------------------------------------------------------------------------------
  async listLyrics(f: LyricFilter): Promise<Page<LyricSummary>> {
    const filter: Filter<LyricDoc> = {};
    if (f.q) filter.$text = { $search: f.q };
    if (f.palo) filter.paloSlug = f.palo;
    if (f.artist) filter.artistSlugs = f.artist;
    if (f.album) filter.albumSlug = f.album;

    const total = await this.lyrics.countDocuments(filter);
    const cursor = f.q
      ? this.lyrics.find(filter, { projection: { score: { $meta: 'textScore' } } }).sort({ score: { $meta: 'textScore' }, title: 1 })
      : this.lyrics.find(filter).sort({ title: 1 }).collation(COLLATION); // $text no admite collation
    const docs = await cursor.skip((f.page - 1) * f.limit).limit(f.limit).toArray();
    return { items: await this.toLyricSummaries(docs), total };
  }

  async getLyric(id: string): Promise<LyricDetail | null> {
    const doc = await this.lyrics.findOne({ _id: id });
    return doc ? this.toDetail(doc) : null;
  }

  private async toDetail(doc: LyricDoc): Promise<LyricDetail> {
    const [summary] = await this.toLyricSummaries([doc]);
    const song = await this.songs.findOne({ _id: doc._id });
    return { ...summary, stanzas: doc.stanzas, text: doc.text, lineCount: doc.lineCount, notes: song?.notes ?? [] };
  }

  async pickLyric({ seed, palo }: { seed?: string; palo?: string }): Promise<LyricDetail | null> {
    const base: Filter<LyricDoc> = palo ? { paloSlug: palo } : {};
    if (!seed) {
      const [doc] = await this.lyrics.aggregate<LyricDoc>([{ $match: base }, { $sample: { size: 1 } }]).toArray();
      return doc ? this.toDetail(doc) : null;
    }
    // Letra del día: preferimos las de longitud agradable; si no hay, cualquiera.
    let filter: Filter<LyricDoc> = { ...base, wordCount: { $gte: 20, $lte: 140 } };
    let n = await this.lyrics.countDocuments(filter);
    if (n === 0) { filter = base; n = await this.lyrics.countDocuments(filter); }
    if (n === 0) return null;
    const [doc] = await this.lyrics.find(filter).sort({ _id: 1 }).skip(hash(seed) % n).limit(1).toArray();
    return doc ? this.toDetail(doc) : null;
  }

  async search(q: string): Promise<SearchResults> {
    const slug = slugify(q);
    const [lyrics, artists, palos] = await Promise.all([
      this.listLyrics({ q, page: 1, limit: 5 }),
      this.listArtists({ q, page: 1, limit: 5, sort: 'songs' }),
      this.listPalos(),
    ]);
    return {
      lyrics: lyrics.items,
      artists: artists.items,
      palos: slug ? palos.filter(p => p.slug.includes(slug)).sort((a, b) => b.songCount - a.songCount).slice(0, 5) : [],
    };
  }

  private async toLyricSummaries(docs: LyricDoc[]): Promise<LyricSummary[]> {
    const [artists, albums, palos] = await Promise.all([
      this.refMap(this.artists, docs.flatMap(d => d.artistSlugs)),
      this.byId<AlbumDoc>(this.albums, docs.map(d => d.albumSlug)),
      this.refMap(this.palos, docs.flatMap(d => (d.paloSlug ? [d.paloSlug] : []))),
    ]);
    return docs.map(d => ({
      id: d._id,
      title: d.title,
      number: d.number,
      album: albums.get(d.albumSlug) ? { slug: d.albumSlug, title: albums.get(d.albumSlug)!.title } : null,
      artists: d.artistSlugs.flatMap(s => (artists.has(s) ? [artists.get(s)!] : [])),
      palo: d.paloSlug ? palos.get(d.paloSlug) ?? null : null,
      preview: d.stanzas[0] ?? [],
      stanzaCount: d.stanzaCount,
      wordCount: d.wordCount,
    }));
  }

  // ---- artists ------------------------------------------------------------------------------------
  async listArtists(f: ArtistFilter): Promise<Page<ArtistSummary>> {
    const filter: Filter<ArtistDoc> = f.q ? { slug: { $regex: escapeRegex(slugify(f.q)) } } : {};
    if (f.sort === 'songs') return this.listArtistsByPopularity(filter, f);
    const [total, docs] = await Promise.all([
      this.artists.countDocuments(filter),
      this.artists.find(filter).sort({ name: 1 }).collation(COLLATION).skip((f.page - 1) * f.limit).limit(f.limit).toArray(),
    ]);
    const slugs = docs.map(d => d.slug);
    const [counts, palos] = await Promise.all([this.countBy('artistSlugs', slugs), this.paloCountsFor(slugs)]);
    return { items: docs.map(d => ({ slug: d.slug, name: d.name, songCount: counts.get(d.slug) ?? 0, palos: palos.get(d.slug) ?? [] })), total };
  }

  private async listArtistsByPopularity(filter: Filter<ArtistDoc>, f: ArtistFilter): Promise<Page<ArtistSummary>> {
    const [res] = await this.artists.aggregate<{ items: Omit<ArtistSummary, 'palos'>[]; total: { n: number }[] }>([
      { $match: filter },
      { $lookup: { from: 'lyrics', localField: '_id', foreignField: 'artistSlugs', pipeline: [{ $count: 'n' }], as: 'c' } },
      { $project: { _id: 0, slug: 1, name: 1, songCount: { $ifNull: [{ $first: '$c.n' }, 0] } } },
      { $sort: { songCount: -1, name: 1 } },
      { $facet: { items: [{ $skip: (f.page - 1) * f.limit }, { $limit: f.limit }], total: [{ $count: 'n' }] } },
    ], { collation: COLLATION }).toArray();
    const palos = await this.paloCountsFor(res.items.map(i => i.slug));
    return { items: res.items.map(i => ({ ...i, palos: palos.get(i.slug) ?? [] })), total: res.total[0]?.n ?? 0 };
  }

  async getArtist(slug: string): Promise<ArtistDetail | null> {
    const doc = await this.artists.findOne({ _id: slug });
    if (!doc) return null;
    const [counts, palos] = await Promise.all([this.countBy('artistSlugs', [slug]), this.paloCountsFor([slug])]);
    const viaSongs = await this.lyrics.distinct('albumSlug', { artistSlugs: slug });
    const albumDocs = await this.albums
      .find({ $or: [{ artistSlugs: slug }, { _id: { $in: viaSongs } }] })
      .sort({ year: 1, title: 1 }).collation(COLLATION).toArray();
    return { slug: doc.slug, name: doc.name, songCount: counts.get(slug) ?? 0, palos: palos.get(slug) ?? [], albums: await this.toAlbumSummaries(albumDocs) };
  }

  // ---- albums -------------------------------------------------------------------------------------
  async listAlbums(f: AlbumFilter): Promise<Page<AlbumSummary>> {
    const filter: Filter<AlbumDoc> = {};
    if (f.q) filter.slug = { $regex: escapeRegex(slugify(f.q)) };
    if (f.artist) {
      const viaSongs = await this.lyrics.distinct('albumSlug', { artistSlugs: f.artist });
      filter.$or = [{ artistSlugs: f.artist }, { _id: { $in: viaSongs } }];
    }
    const [total, docs] = await Promise.all([
      this.albums.countDocuments(filter),
      this.albums.find(filter).sort({ title: 1 }).collation(COLLATION).skip((f.page - 1) * f.limit).limit(f.limit).toArray(),
    ]);
    return { items: await this.toAlbumSummaries(docs), total };
  }

  async getAlbum(slug: string): Promise<AlbumDetail | null> {
    const doc = await this.albums.findOne({ _id: slug });
    if (!doc) return null;
    const [summary] = await this.toAlbumSummaries([doc]);
    const lyricDocs = await this.lyrics.find({ albumSlug: slug }).sort({ number: 1 }).toArray();
    return { ...summary, lyrics: await this.toLyricSummaries(lyricDocs) };
  }

  private async toAlbumSummaries(docs: AlbumDoc[]): Promise<AlbumSummary[]> {
    const slugs = docs.map(d => d._id);
    const groups = await this.lyrics.aggregate<{ _id: string; n: number; artists: string[][] }>([
      { $match: { albumSlug: { $in: slugs } } },
      { $group: { _id: '$albumSlug', n: { $sum: 1 }, artists: { $addToSet: '$artistSlugs' } } },
    ]).toArray();
    const byAlbum = new Map(groups.map(g => [g._id, g]));
    const allArtists = new Set<string>(docs.flatMap(d => d.artistSlugs));
    groups.forEach(g => g.artists.flat().forEach(a => allArtists.add(a)));
    const refs = await this.refMap(this.artists, [...allArtists]);

    return docs.map(d => {
      const g = byAlbum.get(d._id);
      const own = d.artistSlugs;
      const extra = [...new Set((g?.artists ?? []).flat())].filter(a => !own.includes(a)).sort();
      return {
        slug: d.slug, title: d.title, year: d.year, collection: d.collection,
        artists: [...own, ...extra].flatMap(s => (refs.has(s) ? [refs.get(s)!] : [])),
        songCount: g?.n ?? 0,
      };
    });
  }

  // ---- palos / stats ------------------------------------------------------------------------------
  async listPalos(f: { minSongs?: number } = {}): Promise<PaloSummary[]> {
    const docs = await this.palos.find().sort({ name: 1 }).collation(COLLATION).toArray();
    const counts = await this.countBy('paloSlug', docs.map(d => d.slug));
    return docs
      .map(d => ({ slug: d.slug, name: d.name, songCount: counts.get(d.slug) ?? 0 }))
      .filter(p => p.songCount >= (f.minSongs ?? 0));
  }

  async getPalo(slug: string): Promise<PaloSummary | null> {
    const doc = await this.palos.findOne({ _id: slug });
    if (!doc) return null;
    const counts = await this.countBy('paloSlug', [slug]);
    return { slug: doc.slug, name: doc.name, songCount: counts.get(slug) ?? 0 };
  }

  async stats(): Promise<Stats> {
    const [artists, albums, palos, songs, lyrics, words, all] = await Promise.all([
      this.artists.estimatedDocumentCount(),
      this.albums.estimatedDocumentCount(),
      this.palos.estimatedDocumentCount(),
      this.songs.estimatedDocumentCount(),
      this.lyrics.estimatedDocumentCount(),
      this.lyrics.aggregate<{ n: number }>([{ $group: { _id: null, n: { $sum: '$wordCount' } } }]).toArray(),
      this.listPalos(),
    ]);
    const topPalos = [...all].sort((a, b) => b.songCount - a.songCount || a.name.localeCompare(b.name, 'es')).slice(0, 10);
    return { artists, albums, palos, songs, lyrics, words: words[0]?.n ?? 0, topPalos };
  }

  // ---- helpers ------
  /** Palos de cada artista con nº de letras, de más a menos. Las letras sin palo no cuentan. */
  private async paloCountsFor(slugs: string[]): Promise<Map<string, PaloCount[]>> {
    const out = new Map<string, PaloCount[]>();
    if (slugs.length === 0) return out;
    const rows = await this.lyrics.aggregate<{ _id: { a: string; p: string }; n: number }>([
      { $match: { artistSlugs: { $in: slugs }, paloSlug: { $ne: null } } },
      { $unwind: '$artistSlugs' },
      { $match: { artistSlugs: { $in: slugs } } },
      { $group: { _id: { a: '$artistSlugs', p: '$paloSlug' }, n: { $sum: 1 } } },
      { $sort: { n: -1, '_id.p': 1 } },
    ]).toArray();
    for (const r of rows) {
      const list = out.get(r._id.a) ?? [];
      list.push({ slug: r._id.p, count: r.n });
      out.set(r._id.a, list);
    }
    return out;
  }
  /** Nº de letras por valor de un campo (escalar o array) de `lyrics`, solo para los valores pedidos. */
  private async countBy(field: 'artistSlugs' | 'paloSlug' | 'albumSlug', values: string[]): Promise<Map<string, number>> {
    if (values.length === 0) return new Map();
    const stages: object[] = [{ $match: { [field]: { $in: values } } }];
    if (field === 'artistSlugs') stages.push({ $unwind: '$artistSlugs' }, { $match: { artistSlugs: { $in: values } } });
    stages.push({ $group: { _id: `$${field}`, n: { $sum: 1 } } });
    const rows = await this.lyrics.aggregate<{ _id: string; n: number }>(stages).toArray();
    return new Map(rows.map(r => [r._id, r.n]));
  }

  private async byId<T extends { _id: string }>(col: { find: Function }, ids: string[]): Promise<Map<string, T>> {
    const unique = [...new Set(ids)];
    if (unique.length === 0) return new Map();
    const docs: T[] = await col.find({ _id: { $in: unique } }).toArray();
    return new Map(docs.map(d => [d._id, d]));
  }

  private async refMap(col: { find: Function }, ids: string[]): Promise<Map<string, Ref>> {
    const docs = await this.byId<ArtistDoc | PaloDoc>(col, ids);
    return new Map([...docs].map(([id, d]) => [id, { slug: d.slug, name: d.name }]));
  }
}
