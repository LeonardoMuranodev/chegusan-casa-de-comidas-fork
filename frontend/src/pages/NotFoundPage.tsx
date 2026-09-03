import ActionButton from '../components/ui/ActionButton'

function NotFoundPage() {
  return (
    <div className="min-h-[calc(100vh-200px)] flex flex-col items-center justify-center px-4 text-center">
      <span className="font-display font-extrabold text-[120px] sm:text-[160px] leading-none text-brand select-none">
        404
      </span>
      <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-cream mt-4">
        Página no encontrada
      </h1>
      <p className="text-white/60 mt-2 max-w-md">
        Lo sentimos, la página que buscás no existe o fue movida a otro lugar.
      </p>
      <ActionButton to="/catalogo" variant="brand" size="lg" className="mt-8">
        Volver al menú
      </ActionButton>
    </div>
  )
}

export default NotFoundPage
