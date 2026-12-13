import * as cheerio from 'cheerio';
import { clean } from './text.js';
import { COLLECTION_HEADER_RE } from './titles.js';

export interface ParsedSong {
  titleLine: string;
  stanzas: string[][];
  notes: string[];
}
export interface ParsedAlbum {
  /** Cabecera de subsección (colecciones "obra completa"); null en secciones normales. */
  subheader: string | null;
  songs: ParsedSong[];
}
export interface ParsedSection {
  header: string;
  albums: ParsedAlbum[];
}

const normStyle = (s: string | undefined) => (s ?? '').toLowerCase().replace(/\s+/g, '');

const isSectionStyle = (s: string) => s.includes('font-size:1.5em') || s.includes('font:1.5em');
const isSubsectionStyle = (s: string) => s.includes('font:1.2em');
const isIndexSubheaderStyle = (s: string) => s.includes('margin-left:40px');
const isItalicStyle = (s: string) => s.includes('font-style:italic');
/** Estilo de título de canción habitual: puede ir sin número. */
const isSongTitleStyle = (s: string) => s.includes('font:bold') && s.includes('.8em');
/** Estilo alternativo (negrita simple): solo es título si va numerado. */
const isBoldOnlyStyle = (s: string) => s === 'font-weight:bold;' || s === 'font-weight:bold';

const NUMBERED_RE = /^\d+\.\s/;

/**
 * Recorre los <p> del documento en orden y reconstruye secciones -> álbumes -> canciones -> estrofas.
 * La página es HTML antiguo y laxo (<P> sin cerrar, <BR> en mayúsculas); el parser de cheerio lo normaliza.
 */
export function parsePage(html: string): { sections: ParsedSection[] } {
  const $ = cheerio.load(html);
  const sections: ParsedSection[] = [];
  let section: ParsedSection | null = null;
  let album: ParsedAlbum | null = null;
  let song: ParsedSong | null = null;

  const ensureAlbum = (): ParsedAlbum | null => {
    if (!section) return null;
    if (!album) {
      album = { subheader: null, songs: [] };
      section.albums.push(album);
    }
    return album;
  };

  $('p').each((_, el) => {
    const $p = $(el);
    const style = normStyle($p.attr('style'));
    $p.find('br').replaceWith('\n');
    const raw = $p.text();
    const text = clean(raw);
    if (!text) return;

    if (isSectionStyle(style)) {
      section = { header: text, albums: [] };
      sections.push(section);
      album = null;
      song = null;
      // Las secciones normales tienen un único álbum implícito; las colecciones lo crean por subsección.
      if (!COLLECTION_HEADER_RE.test(text)) ensureAlbum();
      return;
    }
    if (isSubsectionStyle(style)) {
      if (!section) return;
      album = { subheader: text, songs: [] };
      section.albums.push(album);
      song = null;
      return;
    }
    if (isIndexSubheaderStyle(style)) {
      song = null; // cabecera del índice de la colección; lo siguiente es un índice
      return;
    }
    if (isItalicStyle(style)) {
      song?.notes.push(text);
      return;
    }
    if (isSongTitleStyle(style) || (isBoldOnlyStyle(style) && NUMBERED_RE.test(text))) {
      const a = ensureAlbum();
      if (!a) return;
      song = { titleLine: text, stanzas: [], notes: [] };
      a.songs.push(song);
      return;
    }

    // Párrafo normal: estrofa, salvo que sea un índice (todas las líneas numeradas) o preceda a la primera canción.
    if (!song) return;
    const lines = raw.split('\n').map(clean).filter(Boolean);
    if (lines.length === 0) return;
    if (lines.every(l => NUMBERED_RE.test(l))) return;
    song.stanzas.push(lines);
  });

  return { sections };
}
