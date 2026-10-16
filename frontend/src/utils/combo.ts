import type { Product } from "../types/product";
import type { PublicPromotion, PublicPromotionProduct } from "../types/promotion";

/** Un combo válido es una promo de tipo combo con al menos 2 productos distintos. */
export function isComboPromotion(promotion: PublicPromotion): boolean {
  return promotion.type === "combo" && (promotion.products?.length ?? 0) >= 2;
}

/** Combos a los que pertenece un producto (según las promos que trae el producto). */
export function combosForProduct(
  promotions: PublicPromotion[] | undefined,
): PublicPromotion[] {
  return (promotions ?? []).filter(isComboPromotion);
}

/**
 * Los combos llegan como productos "livianos" dentro de la promo. Para poder
 * cargarlos al carrito (que espera un Product) los completamos y les adjuntamos
 * la propia promo, así el carrito detecta el combo y calcula su descuento.
 */
export function comboProductToCartProduct(
  promotion: PublicPromotion,
  product: PublicPromotionProduct,
): Product {
  return {
    id: product.id,
    categoryId: "",
    name: product.name,
    description: null,
    price: product.price,
    imageUrl: product.imageUrl ?? "",
    stock: product.stock,
    isAvailable: product.isAvailable,
    isFeatured: false,
    createdAt: "",
    updatedAt: "",
    hasOptions: product.hasOptions,
    promotions: [promotion],
  };
}
