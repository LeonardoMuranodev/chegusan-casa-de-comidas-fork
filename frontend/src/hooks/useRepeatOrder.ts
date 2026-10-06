import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";
import type { OrderDto } from "../services/orders";
import type { Product, ProductOption } from "../types/product";
import { useCart } from "../context/CartContext";
import { useModal } from "../context/ModalContext";

/**
 * Reconstruye las personalizaciones de una línea de pedido a partir del
 * snapshot histórico: cada optionId se re-vincula con las opciones que sigan
 * existiendo, disponibles y pertenecientes al producto (las que no, se
 * descartan). Si el producto ofrece un tamaño/sabor obligatorio y el snapshot
 * no aporta uno válido, se preselecciona la primera opción disponible del
 * grupo para que el carrito pueda confirmarse.
 */
const relinkOptions = (
  product: Product,
  detail: NonNullable<OrderDto["orderDetails"]>[number],
): ProductOption[] => {
  const available = (product.options ?? []).filter(
    (option) => option.isAvailable,
  );
  const byId = new Map(available.map((option) => [option.id, option]));
  const linked: ProductOption[] = [];
  for (const customization of detail.customizations ?? []) {
    const option = customization.optionId
      ? byId.get(customization.optionId)
      : undefined;
    if (option && !linked.some((current) => current.id === option.id)) {
      linked.push(option);
    }
  }
  for (const type of ["size", "flavor"] as const) {
    if (linked.some((option) => option.type === type)) continue;
    const first = available.find((option) => option.type === type);
    if (first) linked.push(first);
  }
  return linked;
};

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
            return {
              ok: true as const,
              product,
              quantity: detail.quantity,
              options: relinkOptions(product, detail),
            };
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
        if (result.ok)
          addItem(result.product, result.quantity, result.options);
      });
      navigate("/carrito");
    },
    [addItem, alert, navigate],
  );
}
