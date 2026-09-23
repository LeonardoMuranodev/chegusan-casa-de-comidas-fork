import { Link } from "react-router-dom";
import { Eye } from "lucide-react";
import type { AdminOrderDto } from "../../services/orders";
import OrderBadge from "../pedidos/OrderBadge";
import { formatPrice } from "../../utils/format";

export default function AdminOrdersTable({
  orders,
}: {
  orders: AdminOrderDto[];
}) {
  if (orders.length === 0) {
    return (
      <div className="p-8 text-center text-cream/40 text-sm font-bold">
        No hay pedidos para mostrar.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-cream/10 text-cream/50 text-xs tracking-wider uppercase">
            <th className="text-left px-4 py-3 font-bold">Pedido</th>
            <th className="text-left px-4 py-3 font-bold">Cliente</th>
            <th className="text-left px-4 py-3 font-bold hidden sm:table-cell">
              Sucursal
            </th>
            <th className="text-left px-4 py-3 font-bold hidden md:table-cell">
              Fecha
            </th>
            <th className="text-left px-4 py-3 font-bold hidden lg:table-cell">
              Ítems
            </th>
            <th className="text-left px-4 py-3 font-bold">Total</th>
            <th className="text-left px-4 py-3 font-bold">Estado</th>
            <th className="text-right px-4 py-3 font-bold">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => {
            const shortId = String(o.id).slice(0, 8).toUpperCase();
            const fecha = new Date(o.creationDate).toLocaleDateString("es-AR", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            });
            const items =
              o.orderDetails
                ?.map((d) => `${d.product?.name ?? "Prod"} x${d.quantity}`)
                .join(", ") ?? "—";
            const cliente = o.user
              ? `${o.user.first_name} ${o.user.last_name}`
              : "—";
            const sucursal = o.branch?.name ?? "—";

            return (
              <tr
                key={o.id}
                className="border-b border-cream/5 hover:bg-cream/5 transition-colors"
              >
                <td className="px-4 py-3">
                  <span className="font-body font-bold text-cream">
                    #{shortId}
                  </span>
                </td>
                <td className="px-4 py-3 text-cream/70">
                  <div className="font-bold">{cliente}</div>
                  <div className="text-xs text-cream/40 hidden sm:block">
                    {o.user?.email ?? ""}
                  </div>
                </td>
                <td className="px-4 py-3 text-cream/70 hidden sm:table-cell">
                  {sucursal}
                </td>
                <td className="px-4 py-3 text-cream/50 text-xs hidden md:table-cell whitespace-nowrap">
                  {fecha}
                </td>
                <td className="px-4 py-3 text-cream/50 text-xs hidden lg:table-cell max-w-[200px] truncate">
                  {items}
                </td>
                <td className="px-4 py-3 font-body font-bold text-cream">
                  AR$ {formatPrice(Number(o.total))}
                </td>
                <td className="px-4 py-3">
                  <OrderBadge
                    estado={
                      o.currentStatus as
                        | "Pendiente"
                        | "Confirmado"
                        | "En camino"
                        | "Entregado"
                    }
                  />
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    to={`/admin/pedidos/${o.id}`}
                    className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-cream/50 hover:text-brand hover:bg-brand/10 transition"
                    title="Ver detalle"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
