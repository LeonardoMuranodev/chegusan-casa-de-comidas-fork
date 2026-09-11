import Carousel from "../ui/Carousel";

type Branch = {
  name: string;
  address: string;
  image: string;
  alt: string;
};

const branches: Branch[] = [
  {
    name: "Palermo",
    address: "Honduras 5800, CABA",
    image:
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80",
    alt: "Sucursal Palermo",
  },
  {
    name: "Recoleta",
    address: "Av. Callao 1200, CABA",
    image:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80",
    alt: "Sucursal Recoleta",
  },
  {
    name: "Villa Crespo",
    address: "Av. Corrientes 5200, CABA",
    image:
      "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80",
    alt: "Sucursal Villa Crespo",
  },
  {
    name: "Belgrano",
    address: "Av. Cabildo 2100, CABA",
    image:
      "https://images.unsplash.com/photo-1592861956120-e524fc739696?auto=format&fit=crop&w=800&q=80",
    alt: "Sucursal Belgrano",
  },
];

export default function BranchesSection() {
  return (
    <section className="max-w-7xl mx-auto px-4 py-12">
      <div>
        <h3 className="font-display font-extrabold text-28 tracking-tight">
          Visitanos en nuestras sucursales
        </h3>
        <p className="text-sm text-white/60 mt-1">Elegí la más cercana a vos</p>
      </div>
      <div className="hidden md:flex items-stretch gap-2 h-80 lg:h-95 w-full mt-6">
        {branches.map((b) => (
          <div
            key={b.name}
            className="group relative grow w-40 lg:w-56 h-full rounded-20 overflow-hidden border-1.5 border-ink transition-all duration-1000 ease-in-out hover:w-full"
          >
            <img
              src={b.image}
              className="w-full h-full object-cover"
              alt={b.alt}
              loading="lazy"
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/40 to-transparent group-hover:from-black/80 group-hover:via-black/50 transition-colors duration-1000 flex flex-col justify-end items-start p-5">
              <div className="bg-black/30 backdrop-blur-[2px] rounded-2xl p-4 w-fit max-w-[90%] opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-150">
                <div className="font-display font-extrabold text-2xl sm:text-3xl text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                  {b.name}
                </div>
                <p className="font-body text-base text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] mt-1">
                  {b.address}
                </p>
                <p className="font-body text-sm text-white/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] mt-0.5">
                  11:00 – 00:00
                </p>
              </div>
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
              className="relative h-80 w-full overflow-hidden rounded-20 border border-ink"
            >
              <img
                src={b.image}
                className="absolute inset-0 h-full w-full object-cover"
                alt={b.alt}
                loading="lazy"
              />
              <div className="absolute inset-0 bg-linear-to-b from-black/60 via-black/20 to-transparent flex flex-col justify-start items-center px-2 pt-6">
                <div className="bg-black/30 backdrop-blur-[2px] rounded-xl px-2 py-2 w-full flex flex-row items-center justify-center gap-1 flex-nowrap text-center mx-auto whitespace-nowrap overflow-hidden">
                  <span className="font-display font-extrabold text-base text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                    {b.name}
                  </span>
                  <span className="hidden sm:inline w-1 h-1 rounded-full bg-white/60"></span>
                  <span className="font-body text-sm text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
                    {b.address}
                  </span>
                  <span className="hidden sm:inline w-1 h-1 rounded-full bg-white/60"></span>
                  <span className="font-body text-sm text-white/90">
                    11:00 – 00:00
                  </span>
                </div>
              </div>
            </article>
          ))}
        </Carousel>
      </div>
    </section>
  );
}
