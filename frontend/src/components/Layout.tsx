import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Disc3, Guitar, House, Mic, Music, Search } from 'lucide-react'
import { Logo } from './Logo'

const NAV = [
  { to: '/', label: 'Inicio', icon: House, end: true },
  { to: '/letras', label: 'Letras', icon: Music, end: false },
  { to: '/artistas', label: 'Artistas', icon: Mic, end: false },
  { to: '/discos', label: 'Discos', icon: Disc3, end: false },
  { to: '/palos', label: 'Palos', icon: Guitar, end: false },
] as const

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

export function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <ScrollToTop />
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-tinta focus:px-4 focus:py-2 focus:text-cal">
        Saltar al contenido
      </a>

      <header className="sticky top-0 z-40 border-b-2 border-tinta bg-cal/95 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between gap-4">
          <Link to="/" aria-label="Café Cantante, inicio"><Logo /></Link>
          <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
            {NAV.map(({ to, label, end }) => (
              <NavLink
                key={to} to={to} end={end}
                className={({ isActive }) => `rounded-full px-4 py-2 font-semibold transition ${isActive ? 'bg-tinta text-cal' : 'hover:bg-albero-light'}`}
              >{label}</NavLink>
            ))}
          </nav>
          <Link to="/letras" className="btn-light !min-h-[40px] !px-4" aria-label="Buscar letras">
            <Search className="h-4 w-4" aria-hidden /><span className="hidden sm:inline">Buscar</span>
          </Link>
        </div>
      </header>

      <main id="contenido" tabIndex={-1} className="flex-1 pb-24 outline-none md:pb-0">
        <Outlet />
      </main>

      <footer className="border-t-2 border-tinta bg-tinta pb-28 pt-10 text-cal md:pb-10">
        <div className="container-page flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <Logo inverted />
            <p className="mt-3 max-w-md text-sm text-cal/70">
              Letras de flamenco por palo, artista y disco.
            </p>
          </div>
          <p className="max-w-md text-sm text-cal/70">
            Las letras proceden de la colección de{' '}
            <a href="https://www.canteytoque.es/letras.html" target="_blank" rel="noreferrer" className="font-semibold text-albero underline underline-offset-2">canteytoque.es</a>
            {' '}y pertenecen a sus autores. Proyecto sin ánimo de lucro.
          </p>
        </div>
      </footer>

      <nav
        aria-label="Navegación móvil"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 gap-1 border-t-2 border-tinta bg-cal px-2 pt-2 md:hidden"
      >
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to} to={to} end={end}
            className={({ isActive }) => `flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[0.7rem] font-bold transition ${isActive ? 'bg-clavel text-cal' : 'text-tinta-soft active:bg-albero-light'}`}
          >
            <Icon className="h-5 w-5" aria-hidden />{label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
