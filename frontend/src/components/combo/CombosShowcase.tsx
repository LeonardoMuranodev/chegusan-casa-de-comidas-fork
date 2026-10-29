import SectionHeader from "../ui/SectionHeader";
import ErrorState from "../ui/ErrorState";
import ComboCard from "./ComboCard";
import { usePublicPromotions } from "../../services/promotions";

type Props = {
  /** "section" envuelve con su propio bloque (home); "embedded" sólo el contenido (catálogo). */
  variant?: "section" | "embedded";
};

export default function CombosShowcase({ variant = "section" }: Props) {
  const { data, isLoading, isError, error, refetch } = usePublicPromotions();
  const combos = (data ?? []).filter(
    (promotion) => promotion.type === "combo" && promotion.isLive,
  );

  if (isLoading) {
    if (variant === "embedded") return null;
    return (
      <section className="border-y-1.5 border-cream/13 bg-transparent">
        <div className="mx-auto max-w-7xl px-4 py-12">
          <div className="h-6 w-40 animate-pulse rounded-full bg-cream/10" />
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="h-64 animate-pulse rounded-3xl border border-cream/10 bg-cream/6" />
            <div className="h-64 animate-pulse rounded-3xl border border-cream/10 bg-cream/6" />
          </div>
        </div>
      </section>
    );
  }

  if (isError) {
    if (variant === "embedded") return null;
    return (
      <section className="border-y-1.5 border-cream/13 bg-transparent">
        <div className="mx-auto max-w-7xl px-4 py-12">
          <SectionHeader
            title="Combos"
            subtitle="Llevá varios productos juntos y accedé a un descuento."
          />
          <div className="mt-6">
            <ErrorState error={error} onRetry={() => refetch()} />
          </div>
        </div>
      </section>
    );
  }

  if (combos.length === 0) return null;

  const content = (
    <>
      <SectionHeader
        title="Combos"
        subtitle="Llevá varios productos juntos y accedé a un 20% de descuento."
      />
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {combos.map((combo) => (
          <ComboCard key={combo.id} promotion={combo} />
        ))}
      </div>
    </>
  );

  if (variant === "embedded") {
    return <div className="mt-6">{content}</div>;
  }

  return (
    <section className="border-y-1.5 border-cream/13 bg-transparent">
      <div className="mx-auto max-w-7xl px-4 py-12">{content}</div>
    </section>
  );
}
