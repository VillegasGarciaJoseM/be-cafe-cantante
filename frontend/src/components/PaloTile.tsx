import { Link } from 'react-router-dom'
import { plural } from '../lib/format'
import { toneFor } from '../lib/tone'
import { PaloShape } from './PaloShape'

/** Baldosa de palo: nombre, nº de letras y su forma. */
export function PaloTile({ slug, name, songCount, tilt = '' }: { slug: string; name: string; songCount: number; tilt?: string }) {
  return (
    <Link to={`/letras?palo=${slug}`} className={`card card-link relative flex h-full min-h-[112px] flex-col justify-between overflow-hidden p-4 ${toneFor(slug)} ${tilt}`}>
      <PaloShape slug={slug} fill="#FBF4E6" className="absolute right-3 top-3 h-10 w-10 sm:h-12 sm:w-12" />
      <span className="max-w-[70%] font-display text-2xl leading-none sm:text-3xl">{name}</span>
      <span className="mt-4 text-sm font-bold opacity-90">{plural(songCount, 'letra', 'letras')}</span>
    </Link>
  )
}
