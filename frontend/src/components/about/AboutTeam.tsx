import Pill from '../ui/Pill'
import logo from '../../assets/logo-solid-small.svg'

export default function AboutTeam() {
  return (
    <section id="equipo" className="border-t-[1.5px] border-[rgba(255,251,234,0.13)] scroll-mt-20">
      <div className="max-w-[1280px] mx-auto px-4 py-12 text-center">
        <img src={logo} alt="Chegusan" className="w-16 h-16 object-contain mx-auto" />
        <h2 className="mt-4 font-display font-extrabold text-[28px] sm:text-[36px] tracking-tight">
          Hecho por gente de barrio.
        </h2>
        <p className="font-display font-extrabold text-white/70 mt-1">Un equipo chico que ama la cocina.</p>
        <p className="max-w-[760px] mx-auto mt-4 text-sm font-medium text-white/70 leading-6">
          Nuestro inicio humilde como kiosco de barrio nos enseñó que lo importante es la atención personalizada y un buen sánguche. No vendemos humo, ofrecemos el verdadero sabor argentino.
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Pill variant="brand" size="sm">
            100% barrio
          </Pill>
          <Pill variant="default" size="sm">
            Fuego lento desde 2019
          </Pill>
        </div>
      </div>
    </section>
  )
}
