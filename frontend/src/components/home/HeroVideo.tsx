import { Link } from 'react-router-dom'

export default function HeroVideo() {
  return (
    <section className="relative overflow-hidden w-full min-h-[720px] flex items-center -mt-[72px]">
      <video
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        poster="https://images.unsplash.com/photo-1568909344668-6f14a07b56a0?auto=format&fit=crop&w=1100&q=80"
        className="absolute inset-0 w-full h-full object-cover"
      >
        <source src="https://cdn.pixabay.com/video/2024/02/06/199545-910530517_large.mp4" type="video/mp4" />
      </video>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-[1px]"></div>
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent"></div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"></div>
      <div className="relative max-w-[1280px] mx-auto px-4 py-12 lg:py-16 w-full">
        <div className="max-w-[640px]">
          <h1 className="font-display font-extrabold text-[48px] sm:text-[56px] lg:text-[64px] leading-[0.9] tracking-[-0.03em] text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)]">
            Sabor
            <br />
            <span className="bg-brand text-white px-3 rounded-2xl inline-block">callejero</span>
            <br /> que abraza
          </h1>
          <p className="mt-4 text-[17px] leading-7 text-white/85 max-w-[540px] drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)]">
            Hamburguesas smash jugosas, papas doradas y salsas caseras que invitan a compartir. Chegusan es barrio y fuego lento — pedí para retirar o te lo llevamos calentito.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/catalogo"
              className="inline-flex items-center gap-2 bg-brand text-white rounded-full px-7 h-[52px] font-bold hover:bg-brand-hover transition shadow-lg"
            >
              Pedir ahora
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14" />
                <path d="M12 5l7 7-7 7" />
              </svg>
            </Link>
            <Link
              to="/catalogo#combos"
              className="inline-flex items-center gap-2 bg-white text-ink border-[1.5px] border-ink rounded-full px-7 h-[52px] font-bold hover:bg-zinc-50 transition"
            >
              Ver combos -20%
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
