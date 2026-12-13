import { Link } from 'react-router-dom'
import { useTitle } from '../hooks/useTitle'
import { LogoMark } from '../components/Logo'

export function NotFound() {
  useTitle('No encontrada')
  return (
    <div className="container-page flex flex-col items-center py-16 text-center">
      <LogoMark className="h-24 w-24" />
      <h1 className="mt-6 text-5xl sm:text-6xl">Página no encontrada</h1>
      <p className="mt-3 max-w-md text-tinta-soft">Aquí no hay cante. Quizá el enlace está mal escrito o la página ya no existe.</p>
      <Link to="/" className="btn-primary mt-6">Volver al inicio</Link>
    </div>
  )
}
