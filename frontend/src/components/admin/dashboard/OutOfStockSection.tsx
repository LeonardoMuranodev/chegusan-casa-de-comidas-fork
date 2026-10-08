import { Link } from "react-router-dom";
import { PackageX, Pencil } from "lucide-react";
import Badge from "../../ui/Badge";
import { useAdminProducts } from "../../../services/adminProducts";

export default function OutOfStockSection() {
  const { data, isLoading } = useAdminProducts({
    page: 1,
    limit: 50,
    outOfStock: true,
    sort: "name",
    order: "asc",
  });

  const products = data?.data ?? [];

  if (isLoading) {
    return (
      <div className="h-40 rounded-xl bg-white/5 border-1.5 border-cream/10 animate-pulse" />
    );
  }

  if (products.length === 0) {
    return (
      <div className="grid place-items-center rounded-xl bg-white/5 border-1.5 border-cream/10 py-10 px-4">
        <p className="text-sm text-cream/50 text-center">
          No hay productos agotados.
        </p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-white/10 rounded-xl overflow-hidden border-1.5 border-cream/10 bg-white/5">
      {products.map((product) => (
        <li
          key={product.id}
          className="flex items-center justify-between gap-3 px-4 py-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-white/10 grid place-items-center shrink-0">
              <PackageX
                className="w-4 h-4 text-cream/50"
                aria-hidden="true"
              />
            </div>
            <div className="min-w-0">
              <div
                className="text-sm font-bold text-white truncate"
                title={product.name}
              >
                {product.name}
              </div>
              <div className="text-xs text-cream/50">
                {product.category?.name ?? "—"}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Badge variant="rose">Sin stock</Badge>
            <Link
              to={`/admin/productos/${product.id}/editar`}
              className="p-2 rounded-lg text-cream/60 hover:text-white hover:bg-white/10 transition-colors"
              aria-label={`Editar ${product.name}`}
            >
              <Pencil className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </li>
      ))}
    </ul>
  );
}