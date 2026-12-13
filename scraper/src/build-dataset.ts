import { parsePage } from './parse-page.js';
import { parseSectionHeader, parseSongTitle, parseSubsectionHeader } from './titles.js';
import { canonicalPalo, isKnownPalo, looksLikePalo, looksLikePerson, isNotAPalo } from './palos.js';
import { resolveArtists } from './artists.js';
import { slugify } from './slug.js';
import {
  SCHEMA_VERSION, type AlbumRecord, type ArtistRecord, type Dataset, type LyricRecord,
  type PaloRecord, type SongRecord,
} from './types.js';

export interface BuildOptions {
  sourceUrl: string;
  scrapedAt: string;
}

const MAX_WARNINGS = 200;

function uniqueKey(base: string, taken: Set<string>): string {
  let key = base;
  for (let n = 2; taken.has(key); n++) key = `${base}-${n}`;
  taken.add(key);
  return key;
}

const countWords = (text: string) => (text.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) ?? []).length;

/** HTML de la página -> dataset normalizado (artistas, álbumes, palos, canciones, letras). Función pura. */
export function buildDataset(html: string, opts: BuildOptions): Dataset {
  const { sections } = parsePage(html);

  const artists = new Map<string, ArtistRecord>();
  const palos = new Map<string, PaloRecord>();
  const albums: AlbumRecord[] = [];
  const songs: SongRecord[] = [];
  const lyrics: LyricRecord[] = [];
  const albumKeys = new Set<string>();
  const songKeys = new Set<string>();
  const warnings: string[] = [];
  const warn = (msg: string) => { if (warnings.length < MAX_WARNINGS) warnings.push(msg); };

  /** Nombres crudos -> slugs de artistas canónicos (unifica variantes, divide dúos, descarta lo que no es un artista). */
  const artistSlugs = (names: string[]) => {
    const out: string[] = [];
    for (const raw of names) {
      for (const name of resolveArtists(raw)) {
        const slug = slugify(name);
        if (!slug) continue;
        if (!artists.has(slug)) artists.set(slug, { slug, name });
        if (!out.includes(slug)) out.push(slug);
      }
    }
    return out;
  };

  // Pasada previa: nombres de artista conocidos (cabeceras y artistas finales de título), para distinguir
  // "(Camarón)" (artista) de "(soleá)" (palo) cuando un título solo trae un paréntesis.
  const knownArtists = new Map<string, string>(); // slug -> nombre
  for (const section of sections) {
    parseSectionHeader(section.header).artistsRaw.flatMap(resolveArtists).forEach(a => knownArtists.set(slugify(a), a));
    for (const album of section.albums) for (const song of album.songs) {
      const t = parseSongTitle(song.titleLine);
      if (t?.artistRaw) t.artistRaw.split(/\s+\/\s+/).flatMap(resolveArtists).forEach(a => knownArtists.set(slugify(a), a));
    }
  }
  knownArtists.delete('');
  /** Nombre completo del artista conocido que corresponde a `raw` (igual o prefijo: "Camarón" -> "Camarón de La Isla"). */
  const resolveKnownArtist = (raw: string): string | null => {
    const slug = slugify(raw);
    if (!slug) return null;
    if (knownArtists.has(slug)) return knownArtists.get(slug)!;
    for (const [k, name] of knownArtists) if (k.startsWith(`${slug}-`)) return name;
    return null;
  };

  for (const section of sections) {
    const header = parseSectionHeader(section.header);
    const headerArtists = artistSlugs(header.artistsRaw);

    for (const parsedAlbum of section.albums) {
      let title: string;
      let year: number | null = null;
      let baseKey: string;
      if (parsedAlbum.subheader) {
        const sub = parseSubsectionHeader(parsedAlbum.subheader);
        title = sub.title;
        year = sub.year;
        baseKey = slugify(`${header.artistsRaw[0] ?? section.header} ${sub.title}`);
      } else {
        title = header.albumTitle ?? section.header;
        baseKey = slugify(section.header);
      }
      const slug = uniqueKey(baseKey || 'album', albumKeys);
      albums.push({
        slug, title, year,
        artistSlugs: headerArtists,
        sourceHeader: section.header,
        collection: header.collection ? section.header : null,
      });

      for (const [position, parsedSong] of parsedAlbum.songs.entries()) {
        const t = parseSongTitle(parsedSong.titleLine);
        if (!t) { warn(`título no interpretable: "${parsedSong.titleLine}"`); continue; }

        const number = t.number ?? position + 1;

        let paloRaw = t.paloRaw;
        let artistRaw = t.artistRaw;
        // "(Camarón)" o "(Carmen Linares)": entre paréntesis hay un artista, no un palo.
        if (paloRaw && isNotAPalo(paloRaw)) paloRaw = null;
        if (paloRaw) {
          // Un artista ya conocido gana aunque su nombre contenga vocabulario de palo ("Manolo Caracol").
          const asArtist = knownArtists.get(slugify(paloRaw))
            ?? (!looksLikePalo(paloRaw) ? resolveKnownArtist(paloRaw) ?? (looksLikePerson(paloRaw) ? paloRaw : null) : null);
          if (asArtist) {
            if (!artistRaw) artistRaw = asArtist;
            paloRaw = null;
          }
        }
        // "Saetas. Pepe el Culata": el título es el propio palo
        if (!paloRaw && isKnownPalo(t.title)) paloRaw = t.title;

        const palo = canonicalPalo(paloRaw);
        if (palo && !palos.has(palo.slug)) palos.set(palo.slug, palo);

        const songArtists = artistRaw ? artistSlugs(artistRaw.split(/\s+\/\s+/)) : headerArtists;
        const id = uniqueKey(`${slug}_${number}-${slugify(t.title) || 'sin-titulo'}`, songKeys);
        songs.push({
          id, number, title: t.title, albumSlug: slug, artistSlugs: songArtists,
          paloSlug: palo?.slug ?? null, paloRaw, notes: parsedSong.notes,
        });

        if (parsedSong.stanzas.length === 0) { warn(`sin letra: ${id}`); continue; }
        const text = parsedSong.stanzas.map(s => s.join('\n')).join('\n\n');
        lyrics.push({
          songId: id,
          stanzas: parsedSong.stanzas,
          text,
          stanzaCount: parsedSong.stanzas.length,
          lineCount: parsedSong.stanzas.reduce((n, s) => n + s.length, 0),
          wordCount: countWords(text),
        });
      }
    }
  }

  // Descarta álbumes vacíos (p. ej. cabeceras de colección sin canciones propias).
  const usedAlbums = new Set(songs.map(s => s.albumSlug));
  const albumList = albums.filter(a => usedAlbums.has(a.slug));

  const bySlug = <T extends { slug: string }>(a: T, b: T) => a.slug.localeCompare(b.slug);
  const artistList = [...artists.values()].sort(bySlug);
  const paloList = [...palos.values()].sort(bySlug);

  return {
    meta: {
      source: opts.sourceUrl,
      scrapedAt: opts.scrapedAt,
      schemaVersion: SCHEMA_VERSION,
      counts: {
        artists: artistList.length, albums: albumList.length, palos: paloList.length,
        songs: songs.length, lyrics: lyrics.length,
      },
      warnings,
    },
    artists: artistList, albums: albumList, palos: paloList, songs, lyrics,
  };
}
