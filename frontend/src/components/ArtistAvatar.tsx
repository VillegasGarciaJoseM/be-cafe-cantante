import type { PaloCount } from '../api'
import { OTROS, dominantFamily } from '../lib/palo-shapes'
import { initials } from '../lib/format'
import { toneOf } from '../lib/tone'
import { PaloShape } from './PaloShape'

const SIZES = { md: 'h-16 w-16 text-xl', lg: 'h-24 w-24 text-3xl' } as const

/**
 * Avatar de artista: sus iniciales dentro de la forma del palo que más canta.
 * Con un vistazo se sabe a qué palo se dedica; sin palos, forma neutra.
 */
export function ArtistAvatar({ name, palos = [], size = 'md' }: { name: string; palos?: PaloCount[]; size?: keyof typeof SIZES }) {
  const top = dominantFamily(palos)
  const family = top?.family ?? OTROS
  const tone = toneOf(family.key)
  const label = top && top.family.key !== 'otros' ? `Palo principal: ${top.family.label}` : undefined
  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center ${SIZES[size]}`}
      {...(label ? { role: 'img', 'aria-label': label } : {})}
    >
      <PaloShape family={family} className="absolute inset-0 h-full w-full" />
      <span aria-hidden className="relative font-display leading-none" style={{ color: tone.text }}>{initials(name)}</span>
    </span>
  )
}
