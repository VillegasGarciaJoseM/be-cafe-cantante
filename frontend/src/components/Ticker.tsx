import { PaloShape } from './PaloShape'

/** Cinta de palos con su forma (decorativa; se detiene con prefers-reduced-motion). */
export function Ticker({ palos }: { palos: { slug: string; name: string }[] }) {
  if (palos.length === 0) return null
  const row = palos.map(p => (
    <span key={p.slug} className="flex items-center gap-3 whitespace-nowrap font-display text-2xl sm:text-3xl">
      <PaloShape slug={p.slug} fill="#FBF4E6" className="h-7 w-7" />{p.name}
    </span>
  ))
  return (
    <div aria-hidden className="overflow-hidden border-y-2 border-tinta bg-albero-dots py-3">
      <div className="flex w-max animate-marquee gap-10">
        <div className="flex gap-10">{row}</div>
        <div className="flex gap-10">{row}</div>
      </div>
    </div>
  )
}
