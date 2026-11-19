import { Suspense, lazy, useState, useMemo } from "react";
import AboutCta from "../components/about/AboutCta";
import AboutHero from "../components/about/AboutHero";
import AboutIdeas from "../components/about/AboutIdeas";
import AboutTeam from "../components/about/AboutTeam";
import AboutValues from "../components/about/AboutValues";
import Carousel from "../components/ui/Carousel";
import EmptyState from "../components/ui/EmptyState";
import { usePublicBranches } from "../services/branches";
import type { Branch } from "../types/branch";
import { formatBranchAddress, formatSchedule } from "../utils/format";

const DeliveryMapPicker = lazy(() => import("../components/map/DeliveryMapPicker"));

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80";

function AboutPage() {
  const { data, isLoading } = usePublicBranches({ isActive: true, limit: 20 });
  const branches: Branch[] = data?.data ?? [];
  const [activeIndex, setActiveIndex] = useState(0);

  const safeIndex = branches.length ? Math.min(activeIndex, branches.length - 1) : 0;
  const highlightedBranchId = branches[safeIndex]?.id ?? null;

  const branchMarkers = useMemo(
    () =>
      branches.map((b) => ({
        id: b.id,
        name: b.name,
        latitude: b.latitude,
        longitude: b.longitude,
        isActive: b.isActive,
      })),
    [branches],
  );

  return (
    <>
      <AboutHero />
      <AboutTeam />
      <AboutValues />
      <AboutIdeas />
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12 w-full space-y-6">
        <div className="space-y-2">
          <h2 className="font-display font-bold text-2xl text-cream">Nuestras sucursales</h2>
          <p className="text-sm text-cream/60">
            Conocé dónde estamos y visitanos.
          </p>
        </div>
        {isLoading ? (
          <div className="h-72 rounded-2xl bg-white/5 animate-pulse motion-reduce:animate-none" />
        ) : branches.length === 0 ? (
          <EmptyState
            variant="plain"
            title="No hay sucursales disponibles por el momento."
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <Suspense fallback={<div className="h-[420px] rounded-2xl bg-white/5 grid place-items-center text-sm text-cream/70">Cargando mapa...</div>}>
                <DeliveryMapPicker
                  branches={branchMarkers}
                  value={null}
                  readOnly
                  height={420}
                  highlightedBranchId={highlightedBranchId}
                />
              </Suspense>
            </div>
            <div className="lg:col-span-2">
              <Carousel
                label="Nuestras sucursales"
                onIndexChange={(index) => setActiveIndex(index)}
              >
              {branches.map((branch) => (
                <article
                  key={branch.id}
                  className="relative h-[420px] w-full overflow-hidden rounded-20 border border-ink"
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
                      <span
                        className="font-body text-sm text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] min-w-0 truncate"
                        title={formatBranchAddress(branch)}
                      >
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
          </div>
        )}
      </section>
      <AboutCta />
    </>
  );
}

export default AboutPage;