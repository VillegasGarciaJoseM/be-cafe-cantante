import type { ReactNode } from 'react'

export function Loading({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-12 text-tinta-soft">
      <span className="h-5 w-5 animate-spin rounded-full border-[3px] border-tinta border-t-albero" aria-hidden />
      <span className="font-semibold">{label}</span>
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="mx-auto my-8 max-w-md rounded-2xl border-2 border-tinta bg-albero-light p-6 text-center shadow-sticker">
      <p className="font-display text-2xl">No se han podido cargar los datos.</p>
      <p className="mt-2 text-tinta-soft">{message ?? 'No hemos podido cargar los datos.'}</p>
      {onRetry && <button type="button" onClick={onRetry} className="btn-primary mt-4">Reintentar</button>}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="mx-auto my-10 max-w-md rounded-2xl border-2 border-dashed border-tinta/40 p-8 text-center text-tinta-soft">{children}</div>
}

export function LoadMore({ hasMore, loading, onClick }: { hasMore: boolean; loading: boolean; onClick: () => void }) {
  if (!hasMore) return null
  return (
    <div className="flex justify-center py-6">
      <button type="button" onClick={onClick} disabled={loading} className="btn-light">
        {loading ? 'Cargando…' : 'Cargar más'}
      </button>
    </div>
  )
}
