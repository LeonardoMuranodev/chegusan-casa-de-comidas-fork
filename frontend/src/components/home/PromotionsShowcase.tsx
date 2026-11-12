import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import SectionHeader from "../ui/SectionHeader";
import ErrorState from "../ui/ErrorState";
import HomePromotionCard from "./HomePromotionCard";
import { usePublicPromotions } from "../../services/promotions";
import type { PublicPromotion } from "../../types/promotion";

/** Acceso a todas las ofertas, como pieza del bento. */
function AllOffersCard() {
  return (
    <Link
      to="/catalogo"
      className="group flex h-full flex-col justify-between rounded-2xl border border-cream/13 bg-cream/5 p-5 transition-colors hover:border-cream/30 hover:bg-cream/8"
    >
      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-cream/40">
        Todas las ofertas
      </span>
      <span className="mt-6 flex items-center justify-between gap-2 font-display text-lg font-bold text-cream">
        Ver promociones
        <ChevronRight
          className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1"
          aria-hidden="true"
        />
      </span>
    </Link>
  );
}

export default function PromotionsShowcase() {
  const { data, isLoading, isError, error, refetch } = usePublicPromotions();
  // Los combos tienen su propia sección (CombosShowcase): no los repetimos acá.
  const promotions: PublicPromotion[] = (data ?? []).filter(
    (promotion) => promotion.type !== "combo",
  );

  if (isLoading) {
    return (
      <section className="bg-transparent border-y-1.5 border-cream/13">
        <div className="max-w-7xl mx-auto px-4 py-12">
          <div className="flex gap-4 justify-between items-end mb-1">
            <div>
              <div className="h-6 w-40 bg-cream/10 rounded-full animate-pulse" />
              <div className="h-4 w-52 bg-cream/6 rounded-full animate-pulse mt-2" />
            </div>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-5">
            <div className="h-72 rounded-2xl bg-cream/6 border border-cream/10 animate-pulse md:col-span-3" />
            <div className="grid gap-4">
              <div className="h-32 rounded-2xl bg-cream/6 border border-cream/10 animate-pulse" />
              <div className="h-32 rounded-2xl bg-cream/6 border border-cream/10 animate-pulse" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (isError) {
    return (
      <section className="bg-transparent border-y-1.5 border-cream/13">
        <div className="max-w-7xl mx-auto px-4 py-12">
          <SectionHeader
            title="Promociones"
            subtitle="Descuentos y 2x1 del Che Gusán. Revisá el horario de vigencia de cada oferta."
          />
          <div className="mt-6">
            <ErrorState error={error} onRetry={() => refetch()} />
          </div>
        </div>
      </section>
    );
  }

  if (promotions.length === 0) return null;

  // El bento muestra como máximo 3 promociones: 1 destacada + 2 miniaturas.
  const [featured, ...rest] = promotions;
  const secondary = rest.slice(0, 2);
  const hasSide = secondary.length > 0;
  // Con las 3 promociones el acceso a todas baja debajo de la destacada.
  const allOffersBelow = secondary.length === 2;

  return (
    <section className="bg-transparent border-y-1.5 border-cream/13">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <SectionHeader
          title="Promociones"
          subtitle="Descuentos y 2x1 del Che Gusán. Revisá el horario de vigencia de cada oferta."
        />
        <div className={hasSide ? "mt-6 grid gap-4 md:grid-cols-5" : "mt-6"}>
          <div
            className={
              hasSide
                ? "flex min-w-0 flex-col md:col-span-3"
                : "min-w-0"
            }
          >
            <HomePromotionCard promotion={featured} />
            {allOffersBelow && (
              <div className="mt-4 flex-1">
                <AllOffersCard />
              </div>
            )}
          </div>
          {hasSide && (
            <div className="grid min-w-0 content-start gap-4 md:col-span-2">
              {secondary.map((promo) => (
                <HomePromotionCard key={promo.id} promotion={promo} compact />
              ))}
              {!allOffersBelow && <AllOffersCard />}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
