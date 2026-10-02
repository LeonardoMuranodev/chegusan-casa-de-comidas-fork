import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import type { Paginated } from "../types/user";
import type { ProductUnitsDto } from "../types/report";

/**
 * Reportes de productos ordenados por UNIDADES vendidas, no por facturación.
 * La pestaña "Mayor facturación" sigue usando /orders/stats/top-products, que
 * responde otra pregunta: qué producto deja más plata.
 *
 * No se filtran los pedidos cancelados del lado del cliente: el backend los
 * excluye con la misma regla de venta válida que aplica el resto del sistema.
 */
const BASE_PATH = "/admin/reports/products-by-units";

function useProductsByUnits(
  variant: "best-selling" | "least-selling",
  page: number,
  limit: number,
) {
  return useQuery({
    queryKey: ["reports", "products-by-units", variant, page, limit],
    queryFn: () =>
      api
        .get<Paginated<ProductUnitsDto>>(`${BASE_PATH}/${variant}`, {
          params: { page, limit },
        })
        .then((response) => response.data.data),
  });
}

export function useBestSellingProducts(page = 1, limit = 8) {
  return useProductsByUnits("best-selling", page, limit);
}

export function useLeastSellingProducts(page = 1, limit = 8) {
  return useProductsByUnits("least-selling", page, limit);
}
