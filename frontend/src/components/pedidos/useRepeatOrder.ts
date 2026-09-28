import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../services/api";
import type { OrderDto } from "../../services/orders";
import type { Product } from "../../types/product";
import { useCart } from "../../context/CartContext";
import { useModal } from "../../context/ModalContext";

/**
 * Repite un pedido: suma sus ítems al carrito actual y navega a /carrito.
 * Si algún producto falta o ya no está disponible, no toca el carrito
 * y avisa con los nombres faltantes.
 */
export function useRepeatOrder() {
  const { addItem } = useCart();
  const { alert } = useModal();
  const navigate = useNavigate();

  return useCallback(
    async (order: OrderDto) => {
      const details = order.orderDetails ?? [];
      if (details.length === 0) {
        await alert({
          title: "Repetir pedido",
          message: "Este pedido no tiene ítems para repetir.",
        });
        return;
      }

      const results = await Promise.all(
        details.map(async (detail) => {
          const id = detail.product?.id;
          const fallbackName = detail.product?.name ?? "Producto";
          if (!id) return { ok: false as const, name: fallbackName };
          try {
            const { data } = await api.get<{ data: Product }>(
              `/products/${id}`,
            );
            const product = data.data;
            if (!product || !product.isAvailable) {
              return {
                ok: false as const,
                name: product?.name ?? fallbackName,
              };
            }
            return { ok: true as const, product, quantity: detail.quantity };
          } catch {
            return { ok: false as const, name: fallbackName };
          }
        }),
      );

      const missing = results
        .filter((result) => !result.ok)
        .map((result) => (result as { name: string }).name);
      if (missing.length > 0) {
        await alert({
          title: "No se puede repetir el pedido",
          message: `Algunos productos ya no están disponibles: ${missing.join(", ")}.`,
        });
        return;
      }

      results.forEach((result) => {
        if (result.ok) addItem(result.product, result.quantity);
      });
      navigate("/carrito");
    },
    [addItem, alert, navigate],
  );
}
