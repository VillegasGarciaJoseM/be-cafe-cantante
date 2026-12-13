/** Colapsa cualquier espacio (incl. nbsp y saltos de línea) en uno simple. */
export function clean(text: string): string {
  return text.replace(/[\s ]+/g, ' ').trim();
}
