import ActionButton from '../ui/ActionButton'

export default function AboutCta() {
  return (
    <section className="max-w-[1280px] mx-auto px-4 py-12 pb-16 text-center">
      <h2 className="font-display font-extrabold text-[36px] tracking-tight">¿Listo para pedir?</h2>
      <div className="mt-6 flex justify-center">
        <ActionButton to="/catalogo" variant="brand" size="lg" className="shadow-lg">
          Ver el menú
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14" />
            <path d="M12 5l7 7-7 7" />
          </svg>
        </ActionButton>
      </div>
    </section>
  )
}
