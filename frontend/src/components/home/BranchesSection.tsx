import Carousel from '../ui/Carousel'

type Branch = {
  name: string
  address: string
  image: string
  alt: string
}

const branches: Branch[] = [
  {
    name: 'Palermo',
    address: 'Honduras 5800, CABA',
    image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
    alt: 'Sucursal Palermo',
  },
  {
    name: 'Recoleta',
    address: 'Av. Callao 1200, CABA',
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
    alt: 'Sucursal Recoleta',
  },
  {
    name: 'Villa Crespo',
    address: 'Av. Corrientes 5200, CABA',
    image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80',
    alt: 'Sucursal Villa Crespo',
  },
  {
    name: 'Belgrano',
    address: 'Av. Cabildo 2100, CABA',
    image: 'https://images.unsplash.com/photo-1592861956120-e524fc739696?auto=format&fit=crop&w=800&q=80',
    alt: 'Sucursal Belgrano',
  },
]

export default function BranchesSection() {
  return (
    <section className="max-w-[1280px] mx-auto px-4 py-12">
      <div>
        <h3 className="font-display font-extrabold text-[28px] tracking-tight">Visitanos en nuestras sucursales</h3>
        <p className="text-sm text-white/60 mt-1">Elegí la más cercana a vos</p>
      </div>
      <div className="hidden md:flex items-stretch gap-2 h-[320px] lg:h-[380px] w-full mt-6">
        {branches.map((b) => (
          <div
            key={b.name}
            className="group relative flex-grow w-40 lg:w-56 h-full rounded-[20px] overflow-hidden border-[1.5px] border-ink transition-all duration-[1000ms] ease-in-out hover:w-full"
          >
            <img src={b.image} className="w-full h-full object-cover" alt={b.alt} loading="lazy" />
            <div className="absolute inset-0 bg-black/25 group-hover:bg-black/55 transition-colors duration-[1000ms] flex flex-col justify-end p-5">
              <div className="font-display font-extrabold text-2xl sm:text-3xl text-white opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-150">{b.name}</div>
              <p className="font-body text-base text-white/80 mt-1 opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-150">{b.address}</p>
              <p className="font-body text-sm text-white/60 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-150">11:00 – 00:00</p>
            </div>
          </div>
        ))}
      </div>
      <div className="md:hidden mt-6">
        <Carousel
          label="Nuestras sucursales"
          prevLabel="Sucursal anterior"
          nextLabel="Sucursal siguiente"
          getDotLabel={(i) => `Ir a la sucursal ${branches[i].name}`}
        >
          {branches.map((b) => (
            <article
              key={b.name}
              className="relative h-[320px] w-full overflow-hidden rounded-[20px] border-[1.5px] border-ink"
            >
              <img src={b.image} className="absolute inset-0 h-full w-full object-cover" alt={b.alt} loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-black/50  flex flex-col justify-baseline p-5">
                <div className="font-display font-extrabold text-2xl text-white">{b.name}</div>
                <p className="font-body text-base text-white/80 mt-1">{b.address}</p>
                <p className="font-body text-sm text-white/60 mt-0.5">11:00 – 00:00</p>
              </div>
            </article>
          ))}
        </Carousel>
      </div>
    </section>
  )
}
