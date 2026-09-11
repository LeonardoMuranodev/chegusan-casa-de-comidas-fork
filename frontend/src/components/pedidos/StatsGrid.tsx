import { useOrderStats } from "../../services/orders";

function formatPrice(n: number) {
  return n.toLocaleString("es-AR");
}

export default function StatsGrid() {
  const { data: stats, isLoading } = useOrderStats();

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-cream/10 backdrop-blur-xl text-cream rounded-20 border-1.5 border-cream/15 px-5 py-4 animate-pulse">
            <div className="h-3 w-24 bg-cream/20 rounded" />
            <div className="h-6 w-16 bg-cream/20 rounded mt-2" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
      <div className="bg-cream/10 backdrop-blur-xl text-cream rounded-20 border-1.5 border-cream/15 px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">
          TOTAL PEDIDOS
        </div>
        <div className="font-body font-extrabold text-2xl mt-1 text-white">
          {stats?.totalOrders ?? 0}
        </div>
      </div>
      <div className="bg-cream/10 backdrop-blur-xl text-cream rounded-20 border-1.5 border-cream/15 px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">
          GASTO TOTAL
        </div>
        <div className="font-body font-extrabold text-2xl mt-1 text-white">
          AR$ {formatPrice(stats?.totalSpent ?? 0)}
        </div>
      </div>
      <div className="bg-cream/10 backdrop-blur-xl text-cream rounded-20 border-1.5 border-cream/15 px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">
          TICKET PROMEDIO
        </div>
        <div className="font-body font-extrabold text-2xl mt-1 text-white">
          AR$ {formatPrice(stats?.averageTicket ?? 0)}
        </div>
      </div>
      <div className="bg-cream/10 backdrop-blur-xl text-cream rounded-20 border-1.5 border-cream/15 px-5 py-4">
        <div className="text-xs font-bold tracking-widest text-cream">
          FAVORITO
        </div>
        <div className="font-body font-bold mt-1 text-white">{stats?.favoriteProduct ?? "—"}</div>
      </div>
    </div>
  );
}
