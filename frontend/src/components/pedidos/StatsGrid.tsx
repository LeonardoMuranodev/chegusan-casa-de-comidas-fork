import { useOrderStats } from "../../services/orders";
import Card from "../ui/Card";
import { StatsSkeleton } from "../ui/Skeleton";
import { formatPrice } from "../../utils/format";

export default function StatsGrid() {
  const { data: stats, isLoading } = useOrderStats();

  if (isLoading) {
    return <StatsSkeleton />;
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
      <Card className="rounded-20 px-5 py-4" padding="px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">
          TOTAL PEDIDOS
        </div>
        <div className="font-body font-extrabold text-2xl mt-1 text-white">
          {stats?.totalOrders ?? 0}
        </div>
      </Card>
      <Card className="rounded-20 px-5 py-4" padding="px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">
          GASTO TOTAL
        </div>
        <div className="font-body font-extrabold text-2xl mt-1 text-white">
          AR$ {formatPrice(stats?.totalSpent ?? 0)}
        </div>
      </Card>
      <Card className="rounded-20 px-5 py-4" padding="px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">
          TICKET PROMEDIO
        </div>
        <div className="font-body font-extrabold text-2xl mt-1 text-white">
          AR$ {formatPrice(stats?.averageTicket ?? 0)}
        </div>
      </Card>
      <Card className="rounded-20 px-5 py-4" padding="px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">
          FAVORITO
        </div>
        <div className="font-body font-bold mt-1 text-white">
          {stats?.favoriteProduct ?? "—"}
        </div>
      </Card>
    </div>
  );
}
