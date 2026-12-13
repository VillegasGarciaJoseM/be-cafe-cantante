# Modelo de datos

> Última actualización: 2026-12-09 · `schemaVersion` = **1**

Fuente de verdad del contrato: [scraper/src/types.ts](../scraper/src/types.ts) (productor) y
[backend/src/domain.ts](../backend/src/domain.ts) (validador zod + documentos Mongo). Si se cambia uno, se cambia el
otro, se sube `schemaVersion` y se documenta aquí y en el CHANGELOG.

## 1. Entidades

```mermaid
erDiagram
    ARTIST ||--o{ SONG : "canta (N:M)"
    ARTIST }o--o{ ALBUM : "autor (N:M)"
    ALBUM  ||--|{ SONG : contiene
    PALO   |o--o{ SONG : clasifica
    SONG   ||--o| LYRIC : "tiene letra (1:1)"

    ARTIST { string slug PK
             string name }
    ALBUM  { string slug PK
             string title
             int year
             string[] artistSlugs
             string sourceHeader
             string collection }
    PALO   { string slug PK
             string name }
    SONG   { string id PK
             int number
             string title
             string albumSlug FK
             string[] artistSlugs
             string paloSlug FK
             string paloRaw
             string[] notes }
    LYRIC  { string songId PK_FK
             string[][] stanzas
             string text
             int stanzaCount
             int lineCount
             int wordCount }
```

| Entidad | Significado | Clave |
|---|---|---|
| **Artist** (artista/autor) | Cantaor/a, guitarrista o grupo que aparece en la web | `slug` (de su nombre) |
| **Album** | Disco/recopilatorio. En colecciones "X: obra completa" es cada subsección (p. ej. "1909 con Juan Gandulla") | `slug` (de la cabecera; con sufijo `-2` si colisiona) |
| **Palo** | Estilo flamenco (bulerías, soleá…), ya normalizado | `slug` |
| **Song** | Una pista de un álbum | `id = <albumSlug>_<n>-<slugTítulo>` (el `_` no aparece en slugs ⇒ separable y apto para URL) |
| **Lyric** | Texto de la canción dividido en estrofas | `songId` |

Relaciones notables:
- Un álbum **recopilatorio** no tiene `artistSlugs`; el artista va en cada canción. El backend deduce los artistas del álbum a partir de sus canciones.
- `Song.paloRaw` conserva el texto original del palo; `paloSlug` es el palo normalizado (tabla de alias en [scraper/src/palos.ts](../scraper/src/palos.ts)). Los palos desconocidos se conservan tal cual.
- Si la cabecera de la canción no trae número, `number` es su posición en el álbum.

## 2. Dataset: `data/flamenco-dataset.json`

```jsonc
{
  "meta": { "source": "https://www.canteytoque.es/letrastodas.htm", "scrapedAt": "<ISO>", "schemaVersion": 1,
            "counts": { "artists": 286, "albums": 318, "palos": 362, "songs": 3378, "lyrics": 3378 },
            "warnings": [] },
  "artists": [ { "slug": "camaron-de-la-isla", "name": "Camarón de La Isla" } ],
  "albums":  [ { "slug": "...", "title": "Flamenco vivo", "year": null, "artistSlugs": ["..."], "sourceHeader": "...", "collection": null } ],
  "palos":   [ { "slug": "alegrias", "name": "Alegrías" } ],
  "songs":   [ { "id": "...", "number": 1, "title": "Un tiro al aire", "albumSlug": "...", "artistSlugs": ["..."],
                 "paloSlug": "alegrias", "paloRaw": "alegrías", "notes": [] } ],
  "lyrics":  [ { "songId": "...", "stanzas": [["verso 1", "verso 2"]], "text": "verso 1\nverso 2", "stanzaCount": 1, "lineCount": 2, "wordCount": 4 } ]
}
```

Estado actual: 286 artistas · 318 álbumes (57 de colecciones "obra completa", 33 con año) · 362 palos · 3 378 canciones
con letra · ≈272 000 palabras. Los arrays `artists` y `palos` van ordenados por slug; `albums`, `songs` y `lyrics` en el orden de la web.

## 3. MongoDB (base `cafe_cantante`)

| Colección | `_id` | Campos | Índices |
|---|---|---|---|
| `artists` | slug | `slug`, `name` | — |
| `palos` | slug | `slug`, `name` | — |
| `albums` | slug | `slug`, `title`, `year`, `artistSlugs[]`, `sourceHeader`, `collection` | `artistSlugs` |
| `songs` | id | `number`, `title`, `albumSlug`, `artistSlugs[]`, `paloSlug`, `paloRaw`, `notes[]` | `albumSlug`, `artistSlugs`, `paloSlug` |
| `lyrics` | songId | **desnormalizado**: `songId`, `title`, `number`, `albumSlug`, `artistSlugs[]`, `paloSlug`, `stanzas[][]`, `text`, `stanzaCount`, `lineCount`, `wordCount` | texto (`title`×5 + `text`, español), `paloSlug`, `artistSlugs`, `{albumSlug, number}` |
| `meta` | `"dataset"` | `source`, `scrapedAt`, `schemaVersion`, `importedAt`, `counts` | — |

Decisiones:
- **`_id` = slug/id natural** ⇒ el seed es idempotente (upsert) y las referencias son legibles.
- **`lyrics` desnormalizada** (título, artista, palo y álbum copiados): permite búsqueda y análisis sin joins; el coste (duplicar 4 campos pequeños) es mínimo. Es la colección principal para análisis.
- **Referencias por slug** en vez de ObjectId; los nombres se resuelven en la capa de catálogo.
- La búsqueda usa el índice de texto con idioma español (ignora tildes/mayúsculas y aplica raíces: "corazones" ≈ "corazón").

## 4. Calidad de datos y limpieza

Estado tras la limpieza de 2026-12-09:

| Aspecto | Antes | Ahora |
|---|---|---|
| Artistas | 335 (variantes duplicadas, dúos como un solo artista, títulos/palos/lugares como «artista») | **286** |
| Palos | 425 (incluía nombres de personas y «varios») | **362** (el resto son variantes locales reales) |
| Canciones sin palo | 515 | 513 (la web no siempre lo indica) |
| Álbumes con año | 33 de 318 | 33 de 318 |
| Avisos del parser (`meta.warnings`) | 0 | 0 |

Reglas de limpieza (todas con tests en `scraper/test/`):

- **Artistas** ([scraper/src/artists.ts](../scraper/src/artists.ts)): tabla de variantes → nombre canónico (`Camarón`, `el Camarón`, `El Camarón de La Isla` → *Camarón de La Isla*); **dúos y colaboraciones divididos** en sus miembros (`Fernanda y Bernarda de Utrera` → dos artistas); lista de cadenas que **no son artistas** (palos, discos, lugares, lemas) que se descartan; `El cante de X` → X; limpieza de puntuación. Ante la duda no se fusionan dos personas (p. ej. *Terremoto de Jerez* ≠ *Fernando Terremoto*).
- **Palos** ([scraper/src/palos.ts](../scraper/src/palos.ts)): más alias de escritura (singular/plural, `bulería por soleá` ≡ `bulerías por soleá`); si el paréntesis del título es una **persona** («Carmen Linares», «el Pájaro», «tío Mollino») o un artista ya conocido (incluso si su nombre contiene vocabulario de palo, «Manolo Caracol») se trata como artista, no como palo; `varios` no es un palo.
- No se publica ningún artista ni palo sin canciones/álbumes que lo referencien.

Pendiente (fuera de alcance por ahora):
- **Palos y subpalos**: los 362 palos incluyen variantes que son subpalos (`Soleá de Utrera`, `Bulerías de Jerez`…). Falta modelar la jerarquía palo → subpalo.
- Algunas fusiones de artistas son una **decisión editorial** (p. ej. *Joselero* = *Joselero de Morón* = *Luis Torres Joselero*; *Agujeta/Agujetas Viejo* = *Agujetas el Viejo*); están en `GROUPS` y se corrigen en un único sitio.
- Quedan nombres ambiguos sin resolver (p. ej. «Moreno») y álbumes sin año/discográfica.

## 5. Guía para análisis

Ejemplos con `mongosh` (o `db.<colección>.aggregate` desde cualquier driver):

```js
// Palabras más frecuentes (aprox.) en bulerías
db.lyrics.aggregate([
  { $match: { paloSlug: "bulerias" } },
  { $project: { w: { $split: [{ $toLower: "$text" }, " "] } } },
  { $unwind: "$w" }, { $group: { _id: "$w", n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 30 }
])

// Longitud media de la letra por palo
db.lyrics.aggregate([{ $group: { _id: "$paloSlug", avgWords: { $avg: "$wordCount" }, n: { $sum: 1 } } }, { $sort: { n: -1 } }])

// Letras por artista (un artista puede aparecer en varias letras: artistSlugs es un array)
db.lyrics.aggregate([{ $unwind: "$artistSlugs" }, { $group: { _id: "$artistSlugs", n: { $sum: 1 } } }, { $sort: { n: -1 } }])
```

Para análisis fuera de Mongo, `data/flamenco-dataset.json` carga directo con pandas (`pd.DataFrame(ds["lyrics"])`).
Futuros campos derivados (lematización, sentimiento, temas) deben guardarse en **colecciones nuevas** (p. ej. `lyric_features`)
enlazadas por `songId`, sin tocar las originales, para que el seed siga siendo idempotente.
