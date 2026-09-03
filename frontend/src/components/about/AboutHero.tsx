import ActionButton from '../ui/ActionButton'
import Pill from '../ui/Pill'
import logo from '../../assets/logo-solid-small.svg'

export default function AboutHero() {
  return (
    <section className="relative overflow-hidden w-full -mt-[72px] pt-[calc(72px+3rem)] pb-12 lg:pb-16">
      <div className="absolute inset-0 bg-gradient-to-b from-[rgba(227,27,36,0.12)] via-transparent to-transparent" aria-hidden="true" />
      <img
        src={logo}
        alt=""
        aria-hidden="true"
        className="absolute -right-10 top-16 w-64 h-64 sm:w-96 sm:h-96 object-contain opacity-10 rotate-12 pointer-events-none select-none"
      />
      <div className="relative max-w-[1280px] mx-auto px-4 w-full">
        <div className="max-w-[640px]">
          <Pill variant="sun" size="sm">
            Casa de comidas — desde 2019
          </Pill>
          <h1 className="mt-4 font-display font-extrabold text-[36px] md:text-[56px] lg:text-[64px] leading-[0.9] tracking-[-0.03em] text-cream">
            Cocina,
            <br />
            <span className="bg-brand text-white px-3 rounded-2xl inline-block">pero mejor.</span>
          </h1>
          <p className="mt-4 text-[17px] leading-7 text-white/70 max-w-[540px]">
            Con carne vacuna 100% argentina, pan siempre fresco, y las mejores papas estilo rústico de toda CABA. En <span className='text-brand font-extrabold'>che Gusán!</span> creemos que un buen sánguche no necesita ser complicado para ser bueno.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ActionButton to="/catalogo" variant="brand" size="lg">
              Pedir ahora
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14" />
                <path d="M12 5l7 7-7 7" />
              </svg>
            </ActionButton>
            <ActionButton to="/nosotros#ideas" variant="secondary" size="lg">
              Nuestra historia
            </ActionButton>
          </div>
        </div>
      </div>
    </section>
  )
}
