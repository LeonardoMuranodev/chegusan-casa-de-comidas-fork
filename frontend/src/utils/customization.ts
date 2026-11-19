import type { Product, ProductOption, ProductOptionType } from "../types/product";

const TYPE_PRIORITY: Record<ProductOptionType, number> = {
  size: 1,
  flavor: 2,
  extra: 3,
  remove: 4,
};

/** Orden de presentación compartido con el backend/ticket: tamaño, sabor, extras, quitar. */
export function sortCustomizations<T extends { type: ProductOptionType }>(
  items: T[],
): T[] {
  return [...items].sort(
    (a, b) => TYPE_PRIORITY[a.type] - TYPE_PRIORITY[b.type],
  );
}

export function customizationLabel(
  option: Pick<ProductOption, "type" | "name">,
): string {
  if (option.type === "size") return `Tamaño: ${option.name}`;
  if (option.type === "flavor") return `Sabor: ${option.name}`;
  if (option.type === "remove") {
    return option.name.toLowerCase().startsWith("sin ")
      ? option.name
      : `Sin ${option.name}`;
  }
  return `+ ${option.name}`;
}

/** Identidad de una línea del carrito: mismo producto con distinta configuración son líneas distintas. */
export function cartLineId(
  productId: string,
  options: Pick<ProductOption, "id">[],
): string {
  const ids = options
    .map((option) => option.id)
    .sort()
    .join(",");
  return `${productId}::${ids}`;
}

/** Precio unitario final: base del producto + recargo de las personalizaciones elegidas. */
export function lineUnitPrice(
  product: Pick<Product, "price">,
  options: Pick<ProductOption, "priceDelta">[] | undefined,
): number {
  return (
    product.price +
    (options ?? []).reduce((sum, option) => sum + Number(option.priceDelta), 0)
  );
}
