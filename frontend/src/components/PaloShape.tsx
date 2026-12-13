import type { ReactNode } from 'react'
import { SHAPES, paloFamily, type Family } from '../lib/palo-shapes'
import { toneOf } from '../lib/tone'

interface Props {
  /** Slug del palo (se resuelve a su familia) o la familia ya resuelta. */
  slug?: string
  family?: Family
  className?: string
  /** Color de relleno; por defecto el de la familia. */
  fill?: string
  /** Si se da, la forma es una imagen con ese texto alternativo; si no, es decorativa. */
  title?: string
  children?: ReactNode
}

/** La forma que identifica a un palo (o a su familia). */
export function PaloShape({ slug = '', family, className = 'h-8 w-8', fill, title, children }: Props) {
  const fam = family ?? paloFamily(slug)
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true as const }
  return (
    <svg viewBox="0 0 64 64" className={className} data-shape={fam.shape} {...a11y}>
      <path d={SHAPES[fam.shape]} fill={fill ?? toneOf(fam.key).fill} stroke="#17120F" strokeWidth="3" strokeLinejoin="round" />
      {children}
    </svg>
  )
}
