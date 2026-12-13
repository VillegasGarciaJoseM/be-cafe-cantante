import { describe, it, expect, vi } from 'vitest'
import { renderHook, waitFor, act } from '@testing-library/react'
import { useApi, useInfinite } from './useApi'
import { page } from '../test/helpers'

describe('useApi', () => {
  it('pasa de loading a data', async () => {
    const fetcher = vi.fn().mockResolvedValue('hola')
    const { result } = renderHook(() => useApi(fetcher, []))
    expect(result.current.loading).toBe(true)
    await waitFor(() => expect(result.current.data).toBe('hola'))
    expect(result.current.loading).toBe(false)
    expect(result.current.error).toBeNull()
  })

  it('expone el error', async () => {
    const { result } = renderHook(() => useApi(() => Promise.reject(new Error('boom')), []))
    await waitFor(() => expect(result.current.error?.message).toBe('boom'))
    expect(result.current.loading).toBe(false)
  })

  it('reintenta con reload()', async () => {
    const fetcher = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValue('ok')
    const { result } = renderHook(() => useApi(fetcher, []))
    await waitFor(() => expect(result.current.error).not.toBeNull())
    act(() => result.current.reload())
    await waitFor(() => expect(result.current.data).toBe('ok'))
    expect(result.current.error).toBeNull()
  })

  it('ignora respuestas obsoletas cuando cambian las dependencias', async () => {
    let resolveA!: (v: string) => void
    const fetcher = vi.fn((k: string) => (k === 'a' ? new Promise<string>(r => { resolveA = r }) : Promise.resolve('B')))
    const { result, rerender } = renderHook(({ k }) => useApi(() => fetcher(k), [k]), { initialProps: { k: 'a' } })
    rerender({ k: 'b' })
    await waitFor(() => expect(result.current.data).toBe('B'))
    await act(async () => resolveA('A'))
    expect(result.current.data).toBe('B')
  })
})

describe('useInfinite', () => {
  it('acumula páginas y detecta el final', async () => {
    const fetchPage = vi.fn((p: number) =>
      Promise.resolve(page([{ id: `i${p}` }], 2, p, 1)),
    )
    const { result } = renderHook(() => useInfinite(fetchPage, ['k']))
    await waitFor(() => expect(result.current.items).toEqual([{ id: 'i1' }]))
    expect(result.current.hasMore).toBe(true)
    expect(result.current.total).toBe(2)
    act(() => result.current.loadMore())
    await waitFor(() => expect(result.current.items).toEqual([{ id: 'i1' }, { id: 'i2' }]))
    expect(result.current.hasMore).toBe(false)
  })

  it('reinicia al cambiar la clave', async () => {
    const fetchPage = vi.fn((p: number, key: string) => Promise.resolve(page([{ id: `${key}${p}` }], 1, p, 1)))
    const { result, rerender } = renderHook(({ k }) => useInfinite(p => fetchPage(p, k), [k]), { initialProps: { k: 'a' } })
    await waitFor(() => expect(result.current.items).toEqual([{ id: 'a1' }]))
    rerender({ k: 'b' })
    await waitFor(() => expect(result.current.items).toEqual([{ id: 'b1' }]))
  })
})
