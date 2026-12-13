import { Link } from 'react-router-dom'
import type { LyricSummary } from '../api'
import { PaloBadge } from './PaloBadge'

/** Tarjeta de letra. Un único enlace (el título) estirado sobre toda la tarjeta: cómodo con el dedo y accesible. */
export function LyricCard({ lyric, showNumber = false }: { lyric: LyricSummary; showNumber?: boolean }) {
  return (
    <article className="card card-link flex flex-col gap-3 p-4 sm:p-5">
      <h3 className="font-display text-2xl leading-tight">
        <Link to={`/letras/${encodeURIComponent(lyric.id)}`} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-azulejo">
          {showNumber && <span className="mr-2 font-sans text-base font-bold text-clavel">{lyric.number}.</span>}
          {lyric.title}
        </Link>
      </h3>
      {lyric.preview.length > 0 && (
        <p className="font-lyric text-[1.02rem] italic leading-snug text-tinta-soft">
          {lyric.preview.slice(0, 2).map((line, i) => <span key={i} className="block">{line}</span>)}
        </p>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-1 text-sm">
        {lyric.palo && <PaloBadge slug={lyric.palo.slug} name={lyric.palo.name} />}
        {lyric.artists.length > 0 && (
          <span className="font-semibold text-tinta-soft">
            {lyric.artists.map((a, i) => <span key={a.slug}>{i > 0 && ', '}{a.name}</span>)}
          </span>
        )}
      </div>
    </article>
  )
}
