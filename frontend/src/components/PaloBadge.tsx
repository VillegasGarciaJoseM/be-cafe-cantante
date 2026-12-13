import { PaloShape } from './PaloShape'
import { toneFor } from '../lib/tone'

export function PaloBadge({ slug, name }: { slug: string; name: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border-2 border-tinta py-0.5 pl-1 pr-2.5 text-xs font-bold ${toneFor(slug)}`}>
      <PaloShape slug={slug} fill="#FBF4E6" className="h-4 w-4" />
      {name}
    </span>
  )
}
