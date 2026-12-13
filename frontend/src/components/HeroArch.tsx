/**
 * Pieza de la portada: arco polilobulado (como los del Alcázar de Sevilla) abierto sobre una lacería de estrellas de ocho
 * puntas, inspirada en el alicatado del Patio de las Doncellas. Todo se genera por código: ni imágenes ni dependencias.
 * Decorativa.
 */
const CX = 250
const CY = 270
const BASE = 520

const f = (n: number) => Number(n.toFixed(1))

/** Arco de medio punto sobre jambas rectas; el contorno son `lobes` lóbulos (arcos) repartidos a igual distancia. */
function lobedArch(R: number, lobes: number): string {
  const side = BASE - CY
  const total = 2 * side + Math.PI * R
  const at = (s: number): [number, number] => {
    if (s <= side) return [CX - R, BASE - s]
    if (s >= side + Math.PI * R) return [CX + R, CY + (s - side - Math.PI * R)]
    const a = Math.PI + (s - side) / R
    return [CX + R * Math.cos(a), CY + R * Math.sin(a)]
  }
  const step = total / lobes
  const pts = Array.from({ length: lobes + 1 }, (_, i) => at(i * step))
  const r = f(step * 0.6)
  return `M${f(pts[0][0])} ${f(pts[0][1])}${pts.slice(1).map(([x, y]) => `A${r} ${r} 0 0 0 ${f(x)} ${f(y)}`).join('')}Z`
}

/** Estrella de `n` puntas (R exterior, r interior) con una punta hacia arriba. */
function star(cx: number, cy: number, n: number, R: number, r: number): string {
  const pts = Array.from({ length: n * 2 }, (_, i) => {
    const a = -Math.PI / 2 + (Math.PI / n) * i
    const rad = i % 2 ? r : R
    return `${f(cx + rad * Math.cos(a))} ${f(cy + rad * Math.sin(a))}`
  })
  return `M${pts.join('L')}Z`
}

const D = 72 // paso de la malla
const COLORS = ['#3A1D4D', '#1E48B8', '#1E48B8', '#EDB84A'] as const // nazareno · azulejo · azulejo · albero

const GRID = [0, 1, 2].flatMap(i => [0, 1, 2].map(j => ({ i, j })))

const OUTER = lobedArch(192, 15)
const INNER = lobedArch(150, 12)
const HALO = lobedArch(216, 17)

export function HeroArch({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 500 560" data-hero="arco-polilobulado" aria-hidden className={className} fill="none">
      <defs>
        <pattern id="hero-laceria" data-pattern="laceria" width={2 * D} height={2 * D} patternUnits="userSpaceOnUse" patternTransform={`translate(${CX - D} ${CY - D})`}>
          <rect width={2 * D} height={2 * D} fill="#FBF4E6" />
          {GRID.map(({ i, j }) => (
            <g key={`${i}-${j}`}>
              <path d={star(i * D, j * D, 8, D * 0.5, D * 0.3)} fill={COLORS[(i % 2) + 2 * (j % 2)]} stroke="#FBF4E6" strokeWidth="3.5" strokeLinejoin="round" />
              <path d={star(i * D, j * D, 8, D * 0.27, D * 0.14)} fill="#FBF4E6" fillOpacity=".9" />
              <path d={star((i + 0.5) * D, (j + 0.5) * D, 4, D * 0.17, D * 0.06)} fill="#D5213A" />
            </g>
          ))}
        </pattern>
      </defs>

      {/* arco exterior fino, marco y vano */}
      <path d={HALO} stroke="#EDB84A" strokeOpacity=".55" strokeWidth="2" strokeLinejoin="round" />
      <path d={OUTER} fill="#EDB84A" stroke="#17120F" strokeWidth="3" strokeLinejoin="round" />
      <path data-part="vano" d={INNER} fill="url(#hero-laceria)" />
      <path d={INNER} stroke="#FBF4E6" strokeWidth="6" strokeLinejoin="round" />
      <path d={INNER} stroke="#17120F" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  )
}
