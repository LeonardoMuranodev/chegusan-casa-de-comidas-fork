import { useState } from "react";
import Carousel from "../ui/Carousel";
import { formatBranchAddress } from "../../utils/format";
import { usePublicBranches } from "../../services/branches";
import type { Branch } from "../../types/branch";

function formatSchedule(branch: Branch): string {
  const schedules = branch.schedules;
  if (!schedules || schedules.length === 0) return "Horario no disponible";
  const today = new Date().getDay();
  const todaySched = schedules.find((schedule) => schedule.dayOfWeek === today);
  const fmt = (t: string) => t.slice(0, 5);
  if (todaySched)
    return `${fmt(todaySched.openingTime)} – ${fmt(todaySched.closingTime)}`;
  return `${fmt(schedules[0].openingTime)} – ${fmt(schedules[0].closingTime)}`;
}

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80";

export default function BranchesSection() {
  const { data, isLoading, isError } = usePublicBranches({
    isActive: true,
    limit: 20,
  });
  const branches: Branch[] = data?.data ?? [];
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (isLoading) {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12">
        <div>
          <h2 className="font-display font-extrabold text-28 tracking-tight">
            Visitanos en nuestras sucursales
          </h2>
          <p className="text-sm text-white/60 mt-1">
            Elegí la más cercana a vos
          </p>
        </div>
        <div className="hidden md:flex gap-2 h-80 lg:h-95 w-full mt-6">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="grow w-40 lg:w-56 h-full rounded-20 overflow-hidden bg-white/5 border border-white/10 animate-pulse motion-reduce:animate-none"
            />
          ))}
        </div>
        <div className="md:hidden mt-6 h-80 rounded-20 bg-white/5 border border-white/10 animate-pulse motion-reduce:animate-none" />
      </section>
    );
  }

  if (isError) {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12">
        <div>
          <h2 className="font-display font-extrabold text-28 tracking-tight">
            Visitanos en nuestras sucursales
          </h2>
          <p className="text-sm text-white/60 mt-1">
            Elegí la más cercana a vos
          </p>
        </div>
        <p className="text-sm text-white/60 mt-6">
          No se pudieron cargar las sucursales. Intentá nuevamente más tarde.
        </p>
      </section>
    );
  }

  if (branches.length === 0) {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12">
        <div>
          <h2 className="font-display font-extrabold text-28 tracking-tight">
            Visitanos en nuestras sucursales
          </h2>
          <p className="text-sm text-white/60 mt-1">
            Elegí la más cercana a vos
          </p>
        </div>
        <p className="text-sm text-white/60 mt-6">
          No hay sucursales activas por el momento.
        </p>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12">
      <div>
        <h2 className="font-display font-extrabold text-28 tracking-tight">
          Visitanos en nuestras sucursales
        </h2>
        <p className="text-sm text-white/60 mt-1">Elegí la más cercana a vos</p>
      </div>
      <div className="hidden md:flex items-stretch gap-2 h-80 lg:h-95 w-full mt-6">
        {branches.map((branch, index) => (
          <article
            key={branch.id}
            tabIndex={0}
            aria-label={`Sucursal ${branch.name}: ${formatBranchAddress(branch)}, ${formatSchedule(branch)}`}
            onMouseEnter={() => setHoveredIndex(index)}
            onMouseLeave={() => setHoveredIndex(null)}
            onFocus={() => setHoveredIndex(index)}
            onBlur={() => setHoveredIndex(null)}
            className="group relative grow w-40 lg:w-56 h-full rounded-20 overflow-hidden border-1.5 border-ink transition-[width] duration-500 ease-in-out motion-reduce:transition-none hover:w-full focus:w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan"
          >
            <img
              src={branch.imageUrl || FALLBACK_IMAGE}
              className="w-full h-full object-cover"
              alt={`Sucursal ${branch.name}`}
              loading="lazy"
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/40 to-transparent group-hover:from-black/80 group-hover:via-black/50 group-focus-within:from-black/80 group-focus-within:via-black/50 transition-colors duration-500 motion-reduce:transition-none flex flex-col justify-end items-start p-5">
              <div className={`bg-black/30 backdrop-blur-[2px] rounded-2xl p-4 w-fit max-w-[90%] transition-opacity duration-300 motion-reduce:transition-none ${hoveredIndex !== null && hoveredIndex !== index ? "opacity-0" : "opacity-100"}`}>
                <div className="font-display font-extrabold text-2xl sm:text-3xl text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] leading-tight break-words">
                  {branch.name}
                </div>
                <p className="font-body text-base text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] mt-1">
                  {formatBranchAddress(branch)}
                </p>
                <p className="font-body text-sm text-white/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] mt-0.5">
                  {formatSchedule(branch)}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="md:hidden mt-6">
        <Carousel
          label="Nuestras sucursales"
          prevLabel="Sucursal anterior"
          nextLabel="Sucursal siguiente"
          getDotLabel={(index) => `Ir a la sucursal ${branches[index]?.name ?? index + 1}`}
        >
          {branches.map((branch) => (
            <article
              key={branch.id}
              className="relative h-80 w-full overflow-hidden rounded-20 border border-ink"
            >
              <img
                src={branch.imageUrl || FALLBACK_IMAGE}
                className="absolute inset-0 h-full w-full object-cover"
                alt={`Sucursal ${branch.name}`}
                loading="lazy"
              />
              <div className="absolute inset-0 bg-linear-to-b from-black/60 via-black/20 to-transparent flex flex-col justify-start items-center px-2 pt-6">
                <div className="bg-black/30 backdrop-blur-[2px] rounded-xl px-2 py-2 w-full flex flex-row items-center justify-center gap-1 flex-nowrap text-center mx-auto whitespace-nowrap overflow-hidden">
                  <span className="font-display font-extrabold text-base text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                    {branch.name}
                  </span>
                  <span className="hidden sm:inline w-1 h-1 rounded-full bg-white/60"></span>
                  <span className="font-body text-sm text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] min-w-0 truncate" title={formatBranchAddress(branch)}>
                    {formatBranchAddress(branch)}
                  </span>
                  <span className="hidden sm:inline w-1 h-1 rounded-full bg-white/60"></span>
                  <span className="font-body text-sm text-white/90">
                    {formatSchedule(branch)}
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

