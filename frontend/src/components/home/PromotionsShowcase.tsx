import Carousel from "../ui/Carousel";
import SectionHeader from "../ui/SectionHeader";
import ErrorState from "../ui/ErrorState";
import PromotionCard from "../admin/PromotionCard";
import { usePublicPromotions } from "../../services/promotions";
import type { PublicPromotion } from "../../types/promotion";

export default function PromotionsShowcase() {
  const { data, isLoading, isError, error, refetch } = usePublicPromotions();
  const promotions: PublicPromotion[] = data ?? [];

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
          <div className="mt-6 h-64 rounded-20 bg-cream/6 border border-cream/10 animate-pulse" />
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

  return (
    <section className="bg-transparent border-y-1.5 border-cream/13">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <SectionHeader
          title="Promociones"
          subtitle="Descuentos y 2x1 del Che Gusán. Revisá el horario de vigencia de cada oferta."
        />
        <div className="mt-6">
          <Carousel
            label="Promociones"
            prevLabel="Promoción anterior"
            nextLabel="Promoción siguiente"
            autoplayMs={5000}
            getDotLabel={(i) =>
              `Ir a la promoción ${promotions[i]?.name ?? i + 1}`
            }
          >
            {promotions.map((promo) => (
              <PromotionCard
                key={promo.id}
                name={promo.name}
                type={promo.type}
                description={promo.description}
                validDays={promo.validDays}
                startTime={promo.startTime}
                endTime={promo.endTime}
                imageUrl={promo.imageUrl}
                isActive={true}
                showStatus={false}
                live={promo.isLive}
              />
            ))}
          </Carousel>
        </div>
      </div>
    </section>
  );
}