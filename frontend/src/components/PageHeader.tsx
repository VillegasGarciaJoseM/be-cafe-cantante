import type { ReactNode } from 'react'

const TONES = {
  clavel: 'bg-clavel text-cal',
  albero: 'bg-albero text-tinta',
  azulejo: 'bg-azulejo text-cal',
  nazareno: 'bg-nazareno text-cal',
} as const

/** Cabecera de sección: bloque de color con kicker, título de cartel y contenido opcional (buscador, chips…). */
export function PageHeader({ kicker, title, tone = 'clavel', children }: { kicker?: string; title: ReactNode; tone?: keyof typeof TONES; children?: ReactNode }) {
  return (
    <div className={`border-b-2 border-tinta ${TONES[tone]} ${tone === 'azulejo' ? 'bg-laceria' : ''}`}>
      <div className="container-page py-8 sm:py-12">
        {kicker && <p className="kicker opacity-90">{kicker}</p>}
        <h1 className="mt-1 text-5xl leading-none sm:text-7xl">{title}</h1>
        {children && <div className="mt-6 text-tinta">{children}</div>}
      </div>
    </div>
  )
}
