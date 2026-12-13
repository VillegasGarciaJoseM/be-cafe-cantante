const nf = new Intl.NumberFormat('es-ES', { useGrouping: 'always' } as unknown as Intl.NumberFormatOptions)

/** 3378 -> "3.378" (también con 4 cifras). */
export const formatNumber = (n: number) => nf.format(n)

export const plural = (n: number, one: string, many: string) => `${formatNumber(n)} ${n === 1 ? one : many}`

/** "Camarón de La Isla" -> "CI": inicial de la primera y la última palabra. */
export function initials(name: string): string {
  const words = name.split(/\s+/).filter(Boolean)
  const picked = words.length <= 1 ? words : [words[0], words[words.length - 1]]
  return picked.map(w => w[0]?.toUpperCase() ?? '').join('')
}
