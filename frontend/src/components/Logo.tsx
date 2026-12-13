interface MarkProps { className?: string; title?: string }

/** Icono de marca (public/brand/icono.svg) sobre fondo clavel. */
export function LogoMark({ className = 'h-10 w-10', title }: MarkProps) {
  return <img src="/brand/icono.svg" alt={title ?? ''} width={44} height={44} className={`rounded-lg bg-clavel ${className}`} />
}

/** Logotipo: "CAFÉ" en versales anchas sobre "Cantante" en didona de cartel. */
export function Logo({ inverted = false, className = '' }: { inverted?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark className="h-10 w-10 shrink-0 sm:h-11 sm:w-11" />
      <span className={`flex flex-col leading-none ${inverted ? 'text-cal' : 'text-tinta'}`}>
        <span className="kicker text-[0.62rem] text-clavel sm:text-[0.68rem]">Café</span>
        <span className="-mt-1 font-display text-[1.65rem] leading-[0.8] sm:text-3xl sm:leading-[0.8]">Cantante</span>
      </span>
    </span>
  )
}
