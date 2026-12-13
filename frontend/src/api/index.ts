import { createApi } from './client'

/** VITE_API_URL vacío (por defecto) = misma origin: así funciona también desde el móvil en la red local. */
export const api = createApi(import.meta.env.VITE_API_URL ?? '')
export { ApiError } from './client'
export type * from './types'
