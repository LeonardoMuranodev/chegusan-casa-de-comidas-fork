import { useOrderStats } from "../../services/orders";
import Card from "../ui/Card";
import { StatsSkeleton } from "../ui/Skeleton";
import { formatCurrency } from "../../utils/format";

export default function StatsGrid() {
  const { data: stats, isLoading } = useOrderStats();

  if (isLoading) {
    return <StatsSkeleton />;
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <Card className="rounded-20 px-5 py-4" padding="px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">
          TOTAL PEDIDOS
        </div>
        <div className="font-body font-extrabold text-2xl mt-1 text-white tabular-nums">
          {stats?.totalOrders ?? 0}
        </div>
      </Card>
      <Card className="rounded-20 px-5 py-4" padding="px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">
          GASTO TOTAL
        </div>
        <div className="font-body font-extrabold text-2xl mt-1 text-white tabular-nums">
          {formatCurrency(stats?.totalSpent ?? 0)}
        </div>
      </Card>
      <Card className="rounded-20 px-5 py-4" padding="px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">
          TICKET PROMEDIO
        </div>
        <div className="font-body font-extrabold text-2xl mt-1 text-white tabular-nums">
          {formatCurrency(stats?.averageTicket ?? 0)}
        </div>
      </Card>
      <Card className="rounded-20 px-5 py-4" padding="px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">
          MÁS PEDIDO
        </div>
        <div
          className="font-body font-bold mt-1 text-white text-sm leading-snug wrap-break-word"
          title={stats?.favoriteProduct ?? undefined}
        >
          {stats?.favoriteProduct ?? "—"}
        </div>
      </Card>
    </div>
  );
}
